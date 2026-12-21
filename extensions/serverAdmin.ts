/*
 * Unify Works modification (see MODIFICATIONS.md): an admin interface for a
 * server's own services.
 *
 * Off unless config `server_admin.secret` is set. With it, a service of the
 * operator's (on the server's private network) can manage people and apps
 * through `/admin-api/...` (header `x-admin-secret`), and, with
 * `server_admin.hooks_url`, decide some of Puter's questions: who may publish,
 * which apps the app grid offers, which addresses may sign up; it also hears
 * of new sign-ups. Keep `/admin-api/` off the public internet at the proxy.
 */

import { Context, makeActor } from '@heyputer/backend/src/core';
import { extension } from '@heyputer/backend/src/extensions';
import { cleanEmail } from '@heyputer/backend/src/util/email.js';
import { generateDefaultFsentries } from '@heyputer/backend/src/util/userProvisioning.js';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import {
    createHmac,
    randomBytes,
    randomInt,
    randomUUID,
    timingSafeEqual,
} from 'node:crypto';

interface ServerAdminConfig {
    secret?: string;
    hooks_url?: string;
    hooks_timeout_ms?: number;
}

/** A person, as the admin interface reports them. */
interface UserRow {
    id: number;
    uuid: string;
    username: string;
    email: string | null;
    email_confirmed: number | boolean | null;
    suspended: number | boolean | null;
    timestamp: string | null;
    last_activity_ts: string | null;
    metadata: unknown;
    requires_password_change: number | boolean | null;
    has_password: number | boolean;
    taskbar_items: unknown;
}

type AnyRecord = Record<string, unknown>;

const config = (extension.config as AnyRecord).server_admin as
    ServerAdminConfig | undefined;
const SECRET = typeof config?.secret === 'string' ? config.secret : '';
const HOOKS_URL =
    typeof config?.hooks_url === 'string'
        ? config.hooks_url.replace(/\/+$/, '')
        : '';
const HOOKS_TIMEOUT = Number(config?.hooks_timeout_ms) || 3000;
const storageCapacity =
    (extension.config as AnyRecord).storage_capacity ?? null;
const defaultGroup = (extension.config as AnyRecord).default_user_group as
    string | undefined;

/* eslint-disable @typescript-eslint/no-explicit-any -- Puter's stores and services, as extensions receive them. */
const stores = () => extension.import('store') as any;
const services = () => extension.import('service') as any;
const db = () => (extension.import('client') as any).db;
/* eslint-enable @typescript-eslint/no-explicit-any */

const COMPARE_KEY = randomBytes(32);
const sameSecret = (given: unknown): boolean =>
    !!SECRET &&
    typeof given === 'string' &&
    timingSafeEqual(
        createHmac('sha256', COMPARE_KEY).update(given).digest(),
        createHmac('sha256', COMPARE_KEY).update(SECRET).digest(),
    );

const fail = (res: Response, status: number, code: string, message: string) => {
    res.status(status).json({ code, message });
};

type Handler = (req: Request, res: Response) => Promise<void>;

/** Only callers that present the secret; failures answer 500 with the reason. */
const guarded =
    (fn: Handler): Handler =>
    async (req, res) => {
        if (!sameSecret(req.headers['x-admin-secret'])) {
            fail(res, 403, 'forbidden', 'Admin interface only.');
            return;
        }
        try {
            await fn(req, res);
        } catch (e) {
            console.error('[server-admin]', req.method, req.path, e);
            if (!res.headersSent)
                fail(res, 500, 'internal', (e as Error).message);
        }
    };

const USER_COLUMNS =
    '`id`, `uuid`, `username`, `email`, `email_confirmed`, `suspended`, `timestamp`, `last_activity_ts`, `metadata`, ' +
    '`requires_password_change`, `password` IS NOT NULL AS `has_password`, `taskbar_items`';
const APP_COLUMNS =
    '`id`, `uid`, `name`, `title`, `description`, `index_url`, `approved_for_listing`, `approved_for_opening_items`, ' +
    '`maximize_on_start`, `metadata`, `owner_user_id`';

async function userRow(username: string): Promise<UserRow | null> {
    const [row] = await db().read(
        `SELECT ${USER_COLUMNS} FROM \`user\` WHERE \`username\` = ?`,
        [username],
    );
    return (row as UserRow) ?? null;
}

async function appRow(name: string): Promise<AnyRecord | null> {
    const [row] = await db().read(
        `SELECT ${APP_COLUMNS} FROM \`apps\` WHERE \`name\` = ?`,
        [name],
    );
    return (row as AnyRecord) ?? null;
}

/** The person named in the path, or a 404 sent. */
interface Person {
    id: number;
    uuid: string;
    username: string;
}

async function target(req: Request, res: Response): Promise<Person | null> {
    const user = await stores().user.getByUsername(
        String(req.params.username ?? '').toLowerCase(),
    );
    if (!user)
        fail(res, 404, 'not_found', `No account named ${req.params.username}.`);
    return user ?? null;
}

async function endSessions(userId: number): Promise<void> {
    const sessions = await stores().session.getByUserId(userId);
    const uuids = (sessions || [])
        .map((s: { uuid?: string }) => s.uuid)
        .filter(Boolean);
    if (uuids.length) await stores().session.revokeCascades(uuids);
}

/**
 * What `username` may do with the item `uid` through what was shared with them
 * directly, on the item or on a folder above it: 'write', 'read' or null. Unify
 * Works modification (see MODIFICATIONS.md).
 */
export async function sharedAccessOf(
    username: string,
    uid: string,
): Promise<'write' | 'read' | null> {
    const [holder] = await db().read(
        'SELECT `id` FROM `user` WHERE `username` = ?',
        [username],
    );
    if (!holder) return null;
    const uids: string[] = [];
    let at: string | null = uid;
    // A share on any folder above the item covers it too; 64 levels is deeper than any real tree.
    for (let i = 0; at && i < 64; i++) {
        uids.push(at);
        const rows: AnyRecord[] = await db().read(
            'SELECT `parent_uid` FROM `fsentries` WHERE `uuid` = ?',
            [at],
        );
        at = (rows[0]?.parent_uid as string | null | undefined) ?? null;
    }
    const permissions = uids.flatMap((u) => [`fs:${u}:read`, `fs:${u}:write`]);
    const rows = (await db().read(
        'SELECT `permission` FROM `user_to_user_permissions` WHERE `holder_user_id` = ? AND `permission` IN (' +
            permissions.map(() => '?').join(', ') +
            ')',
        [(holder as AnyRecord).id, ...permissions],
    )) as AnyRecord[];
    if (rows.some((r) => String(r.permission).endsWith(':write')))
        return 'write';
    return rows.length ? 'read' : null;
}

/**
 * Who owns a file or folder, by uid: { file: { uid, name, isDir }, owner: {
 * uuid, username, email } }. Lets the operator's service pass a request for
 * access on to the owner without anyone learning the owner's folders. With
 * `?holder=<username>` it adds `holder: { username, access }`, what that person
 * may do with it (see sharedAccessOf), so a request to edit can be checked
 * against a share to view (Unify Works, see MODIFICATIONS.md).
 */
export async function fileOwner(req: Request, res: Response): Promise<void> {
    const uid = String(req.params.uid ?? '').toLowerCase();
    const [row] =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
            uid,
        )
            ? await db().read(
                  'SELECT f.`uuid`, f.`name`, f.`is_dir`, u.`uuid` AS `owner_uuid`, u.`username`, u.`email` ' +
                      'FROM `fsentries` f JOIN `user` u ON u.`id` = f.`user_id` WHERE f.`uuid` = ?',
                  [uid],
              )
            : [];
    if (!row) {
        fail(res, 404, 'not_found', 'No such file.');
        return;
    }
    const r = row as AnyRecord;
    const holder =
        typeof req.query?.holder === 'string' ? req.query.holder : '';
    res.json({
        file: { uid: r.uuid, name: r.name, isDir: !!r.is_dir },
        owner: {
            uuid: r.owner_uuid,
            username: r.username,
            email: r.email ?? null,
        },
        ...(holder
            ? {
                  holder: {
                      username: holder,
                      access: await sharedAccessOf(holder, String(r.uuid)),
                  },
              }
            : {}),
    });
}

/**
 * Change an account: { suspended?, suspended_reason?, password?,
 * requires_password_change?, resetTwoFactor?, metadata? (merged), email?,
 * taskbar_items? }. Suspending, a new password or resetting two-factor signs it
 * out everywhere. Resetting two-factor lets a person who lost their
 * authenticator sign in with a password and turn it on again.
 */
export async function patchAccount(req: Request, res: Response): Promise<void> {
    const user = await target(req, res);
    if (!user) return;
    const body = (req.body ?? {}) as AnyRecord;
    const patch: AnyRecord = {};
    let signOut = false;
    if (typeof body.suspended === 'boolean') {
        Object.assign(
            patch,
            body.suspended
                ? {
                      suspended: 1,
                      suspended_at: Math.floor(Date.now() / 1000),
                      suspended_reason: String(body.suspended_reason ?? ''),
                  }
                : {
                      suspended: 0,
                      suspended_at: null,
                      suspended_reason: null,
                  },
        );
        signOut ||= body.suspended;
    }
    if (typeof body.password === 'string') {
        if (body.password.length < 8)
            return fail(
                res,
                400,
                'weak_password',
                'Password: at least 8 characters.',
            );
        patch.password = await bcrypt.hash(body.password, 8);
        signOut = true;
    }
    if (typeof body.requires_password_change === 'boolean')
        patch.requires_password_change = body.requires_password_change ? 1 : 0;
    if (body.resetTwoFactor === true) {
        Object.assign(patch, {
            otp_enabled: false,
            otp_secret: null,
            otp_recovery_codes: null,
        });
        signOut = true;
    }
    if (typeof body.email === 'string') {
        const email = body.email.trim().toLowerCase();
        const owner = await stores().user.findEmailOwner(email);
        if (owner && owner.id !== user.id)
            return fail(
                res,
                409,
                'email_taken',
                `The address ${email} already belongs to an account.`,
            );
        Object.assign(patch, { email, clean_email: cleanEmail(email) });
    }
    if (Array.isArray(body.taskbar_items))
        patch.taskbar_items = JSON.stringify(body.taskbar_items);
    if (Object.keys(patch).length) await stores().user.update(user.id, patch);
    if (body.metadata && typeof body.metadata === 'object')
        await stores().user.updateMetadata(user.id, body.metadata);
    if (signOut) await endSessions(user.id);
    res.json({ user: await userRow(user.username) });
}

if (SECRET) {
    const route = { subdomain: 'api' };

    // -- People -------------------------------------------------------

    extension.get(
        '/admin-api/users',
        route,
        guarded(async (_req, res) => {
            res.json({
                users: await db().read(
                    `SELECT ${USER_COLUMNS} FROM \`user\` ORDER BY \`username\``,
                ),
            });
        }),
    );

    extension.get(
        '/admin-api/users/:username',
        route,
        guarded(async (req, res) => {
            const row = await userRow(
                String(req.params.username).toLowerCase(),
            );
            if (!row)
                return fail(
                    res,
                    404,
                    'not_found',
                    `No account named ${req.params.username}.`,
                );
            res.json({ user: row });
        }),
    );

    /**
     * A confirmed account with its home folders: { username, email, password,
     * metadata?, requires_password_change? }.
     */
    extension.post(
        '/admin-api/users',
        route,
        guarded(async (req, res) => {
            const body = (req.body ?? {}) as AnyRecord;
            const username = String(body.username ?? '')
                .trim()
                .toLowerCase();
            const email = String(body.email ?? '')
                .trim()
                .toLowerCase();
            const password = String(body.password ?? '');
            if (!username || !email || password.length < 8) {
                return fail(
                    res,
                    400,
                    'bad_request',
                    'username, email and a password of at least 8 characters are required.',
                );
            }
            if (await stores().user.getByUsername(username))
                return fail(
                    res,
                    409,
                    'username_taken',
                    `The username "${username}" is already in use.`,
                );
            if (await stores().user.findEmailOwner(email))
                return fail(
                    res,
                    409,
                    'email_taken',
                    `The address ${email} already belongs to an account.`,
                );
            const user = await stores().user.create({
                username,
                uuid: randomUUID(),
                password: await bcrypt.hash(password, 8),
                email,
                clean_email: cleanEmail(email),
                free_storage: storageCapacity,
                requires_email_confirmation: false,
                email_confirmed: true,
                email_confirm_code: String(randomInt(100000, 1000000)),
                email_confirm_token: randomUUID(),
                audit_metadata: { created_by: 'admin-api' },
            });
            if (defaultGroup)
                await stores()
                    .group.addUsers(defaultGroup, [username])
                    .catch(() => {});
            await generateDefaultFsentries(db(), stores().user, user);
            if (body.metadata && typeof body.metadata === 'object')
                await stores().user.updateMetadata(user.id, body.metadata);
            if (body.requires_password_change)
                await stores().user.update(user.id, {
                    requires_password_change: 1,
                });
            res.status(201).json({ user: await userRow(username) });
        }),
    );

    extension.patch('/admin-api/users/:username', route, guarded(patchAccount));

    // -- Files --------------------------------------------------------

    extension.get('/admin-api/files/:uid', route, guarded(fileOwner));

    extension.post(
        '/admin-api/users/:username/end-sessions',
        route,
        guarded(async (req, res) => {
            const user = await target(req, res);
            if (!user) return;
            await endSessions(user.id);
            res.json({ ok: true });
        }),
    );

    /** The account and everything it owns (irreversible). */
    extension.delete(
        '/admin-api/users/:username',
        route,
        guarded(async (req, res) => {
            const user = await target(req, res);
            if (!user) return;
            await endSessions(user.id);
            await services().userAccount.cascadeDelete(user.id);
            res.json({ ok: true });
        }),
    );

    /**
     * A folder of the account's, made if missing: { path } (absolute, under its
     * home).
     */
    extension.post(
        '/admin-api/users/:username/folders',
        route,
        guarded(async (req, res) => {
            const user = await target(req, res);
            if (!user) return;
            const path = String((req.body as AnyRecord)?.path ?? '');
            if (!path.startsWith(`/${user.username}/`))
                return fail(
                    res,
                    400,
                    'bad_path',
                    `The folder must be under /${user.username}/.`,
                );
            if (!(await stores().fsEntry.getEntryByPath(path))) {
                await services().fs.mkdir(user.id, {
                    path,
                    createMissingParents: true,
                });
            }
            res.json({ ok: true, path });
        }),
    );

    /**
     * Let an app do something for the account without asking: { app, permission
     * }.
     */
    extension.post(
        '/admin-api/users/:username/app-permissions',
        route,
        guarded(async (req, res) => {
            const user = await target(req, res);
            if (!user) return;
            const { app, permission } = (req.body ?? {}) as {
                app?: string;
                permission?: string;
            };
            if (!app || !permission)
                return fail(
                    res,
                    400,
                    'bad_request',
                    'app and permission are required.',
                );
            if (!(await stores().app.getByName(app)))
                return fail(res, 404, 'not_found', `No app named ${app}.`);
            await services().permission.grantUserAppPermission(
                makeActor({ user: user as never }),
                app,
                permission,
            );
            res.json({ ok: true });
        }),
    );

    // -- Apps ---------------------------------------------------------

    extension.get(
        '/admin-api/apps',
        route,
        guarded(async (_req, res) => {
            res.json({
                apps: await db().read(
                    `SELECT ${APP_COLUMNS} FROM \`apps\` ORDER BY \`name\``,
                ),
            });
        }),
    );

    /**
     * A new app: { name, title, index_url, description?, icon?,
     * maximize_on_start?, owner }.
     */
    extension.post(
        '/admin-api/apps',
        route,
        guarded(async (req, res) => {
            const body = (req.body ?? {}) as AnyRecord;
            const owner = await stores().user.getByUsername(
                String(body.owner ?? '').toLowerCase(),
            );
            if (!owner)
                return fail(
                    res,
                    400,
                    'bad_owner',
                    'owner: an existing account is required.',
                );
            if (await stores().app.getByName(String(body.name)))
                return fail(
                    res,
                    409,
                    'name_taken',
                    `There is already an app named ${body.name}.`,
                );
            const fields: AnyRecord = {
                name: String(body.name),
                title: String(body.title ?? body.name),
                index_url: String(body.index_url),
                description: String(body.description ?? ''),
                maximize_on_start: body.maximize_on_start ? 1 : 0,
            };
            if (typeof body.icon === 'string') fields.icon = body.icon;
            await stores().app.create(fields, { ownerUserId: owner.id });
            res.status(201).json({ app: await appRow(fields.name as string) });
        }),
    );

    /**
     * Change an app: { title?, index_url?, description?, icon?, metadata?
     * (replaced), approved_for_listing?, approved_for_opening_items?,
     * filetype_associations? }.
     */
    extension.patch(
        '/admin-api/apps/:name',
        route,
        guarded(async (req, res) => {
            const app = await stores().app.getByName(String(req.params.name));
            if (!app)
                return fail(
                    res,
                    404,
                    'not_found',
                    `No app named ${req.params.name}.`,
                );
            const body = (req.body ?? {}) as AnyRecord;
            const patch: AnyRecord = {};
            for (const key of ['title', 'index_url', 'description', 'icon']) {
                if (typeof body[key] === 'string') patch[key] = body[key];
            }
            if (body.metadata && typeof body.metadata === 'object')
                patch.metadata = JSON.stringify(body.metadata);
            if (Object.keys(patch).length)
                await stores().app.update(app.id, patch);
            const flags: Array<[string, unknown]> = [
                ['approved_for_listing', body.approved_for_listing],
                ['approved_for_opening_items', body.approved_for_opening_items],
            ];
            for (const [column, value] of flags) {
                if (typeof value === 'boolean')
                    await db().write(
                        `UPDATE \`apps\` SET \`${column}\` = ? WHERE \`id\` = ?`,
                        [value ? 1 : 0, app.id],
                    );
            }
            if (Array.isArray(body.filetype_associations)) {
                await stores().app.setFiletypeAssociations(
                    app.id,
                    body.filetype_associations.map(String).slice(0, 50),
                );
            }
            await stores().app.invalidateByUid(app.uid);
            res.json({ app: await appRow(app.name) });
        }),
    );

    extension.delete(
        '/admin-api/apps/:name',
        route,
        guarded(async (req, res) => {
            const app = await stores().app.getByName(String(req.params.name));
            if (!app)
                return fail(
                    res,
                    404,
                    'not_found',
                    `No app named ${req.params.name}.`,
                );
            await stores().app.delete(app.id);
            res.json({ ok: true });
        }),
    );

    console.log(
        `[server-admin] admin interface on /admin-api/${HOOKS_URL ? `; questions go to ${HOOKS_URL}` : ''}`,
    );
}

// -- Questions and notices to the operator's service ------------------

/** Who is asking, for the operator's service: the person, and the app they use. */
function caller(): { username: string | null; app_uid: string | null } {
    try {
        const actor = Context.get('actor');
        return {
            username: actor?.user?.username ?? null,
            app_uid: actor?.effectiveApp?.uid ?? null,
        };
    } catch {
        return { username: null, app_uid: null };
    }
}

/**
 * POST a question (or notice) to `<hooks_url>/<name>`; its JSON answer, or null
 * when there is none.
 */
async function ask(
    name: string,
    payload: AnyRecord,
): Promise<AnyRecord | null> {
    try {
        const res = await fetch(`${HOOKS_URL}/${name}`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-admin-secret': SECRET,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(HOOKS_TIMEOUT),
        });
        return res.ok ? ((await res.json()) as AnyRecord) : null;
    } catch (e) {
        console.warn(
            `[server-admin] ${name}: no answer (${(e as Error).message})`,
        );
        return null;
    }
}

if (SECRET && HOOKS_URL) {
    // Who may publish a website or app. No answer: refused, as this server
    // has said it decides (fail closed).
    extension.on('publish.validate', async (_key, ev) => {
        const answer = await ask('publish.validate', {
            kind: ev.kind,
            action: ev.action,
            username: ev.actor?.user?.username ?? null,
            app_uid: ev.actor?.effectiveApp?.uid ?? null,
        });
        if (answer?.allow === true) return;
        ev.allow = false;
        ev.message =
            typeof answer?.message === 'string'
                ? answer.message
                : 'Publishing is not available right now.';
    });

    // The apps the app grid offers this person. No answer: Puter's list.
    extension.on('app.recommended', async (_key, ev: AnyRecord) => {
        if (!Array.isArray(ev.appNames)) return;
        const answer = await ask('app.recommended', {
            ...caller(),
            appNames: ev.appNames,
        });
        if (Array.isArray(answer?.appNames))
            ev.appNames = answer.appNames.map(String);
    });

    // Whether an address may sign up or be given. No answer: allowed, as in Puter.
    extension.on('email.validate', async (_key, ev: AnyRecord) => {
        let path = '';
        try {
            const req = Context.get('req') as Request | undefined;
            path = String(req?.originalUrl || req?.path || '');
        } catch {
            // no request (a background task): nothing to add
        }
        const answer = await ask('email.validate', { email: ev.email, path });
        if (answer?.allow === false) {
            ev.allow = false;
            if (typeof answer.message === 'string') ev.message = answer.message;
        }
    });

    // Notices: a new account, or a guest keeping theirs.
    extension.on('puter.signup.success', (_key, ev: AnyRecord) => {
        void ask('signup', {
            user_uuid: ev.user_uuid,
            username: ev.username,
            is_temp: !!ev.is_temp,
        });
    });
    extension.on('user.save_account', async (_key, ev: AnyRecord) => {
        const user: Person | null = await stores()
            .user.getById(Number(ev.user_id))
            .catch((): null => null);
        if (user)
            void ask('save-account', {
                user_uuid: user.uuid,
                username: user.username,
            });
    });
}
