/*
 * Unify Works modification (see MODIFICATIONS.md): tests of the admin
 * interface's account changes (extensions/serverAdmin.ts).
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PuterServer } from '../src/backend/server.ts';
import { Readable } from 'node:stream';
import { createTestUser, setupTestServer } from '../src/backend/testUtil.ts';
import { fileOwner, patchAccount } from './serverAdmin.ts';

interface CapturedResponse {
    statusCode: number;
    body: unknown;
}

const makeReq = (username: string, body: Record<string, unknown>): Request =>
    ({ params: { username }, body }) as unknown as Request;

const makeRes = () => {
    const captured: CapturedResponse = { statusCode: 200, body: undefined };
    const res = {
        json: vi.fn((value: unknown) => {
            captured.body = value;
            return res;
        }),
        status: vi.fn((code: number) => {
            captured.statusCode = code;
            return res;
        }),
    };
    return { res: res as unknown as Response, captured };
};

let server: PuterServer;

beforeAll(async () => {
    server = await setupTestServer();
});

afterAll(async () => {
    await server?.shutdown();
});

const seedTwoFactorUser = async () => {
    const slug = Math.random().toString(36).slice(2, 8);
    const user = await server.stores.user.create({
        username: `sauser_${slug}`,
        uuid: uuidv4(),
        password: 'hashedpw',
        email: `${slug}@example.com`,
    });
    await server.stores.user.update(user.id, {
        otp_enabled: true,
        otp_secret: 'JBSWY3DPEHPK3PXP',
        otp_recovery_codes: 'aaa,bbb',
    });
    return user;
};

const fresh = (id: number) => server.stores.user.getById(id, { force: true });

describe('serverAdmin extension — patchAccount', () => {
    it('turns two-factor off with resetTwoFactor and signs the account out', async () => {
        const user = await seedTwoFactorUser();
        const session = await server.stores.session.create(user.id, {});
        const { res, captured } = makeRes();

        await patchAccount(
            makeReq(user.username, {
                password: 'temporary-pass',
                requires_password_change: true,
                resetTwoFactor: true,
            }),
            res,
        );

        expect(captured.statusCode).toBe(200);
        const after = await fresh(user.id);
        expect(Boolean(after.otp_enabled)).toBe(false);
        expect(after.otp_secret).toBeNull();
        expect(after.otp_recovery_codes).toBeNull();
        expect(Boolean(after.requires_password_change)).toBe(true);
        expect(await server.stores.session.getByUuid(session.uuid)).toBeFalsy();
    });

    it('leaves two-factor alone without resetTwoFactor', async () => {
        const user = await seedTwoFactorUser();
        const { res, captured } = makeRes();

        await patchAccount(
            makeReq(user.username, { password: 'temporary-pass' }),
            res,
        );

        expect(captured.statusCode).toBe(200);
        const after = await fresh(user.id);
        expect(Boolean(after.otp_enabled)).toBe(true);
        expect(after.otp_secret).toBe('JBSWY3DPEHPK3PXP');
    });
});

describe('serverAdmin extension — fileOwner', () => {
    const byUid = (uid: string) => ({ params: { uid } }) as unknown as Request;

    it("names a file's owner by its uid", async () => {
        const { username } = await createTestUser(server, {
            username: `faowner_${Math.random().toString(36).slice(2, 8)}`,
            password: 'file-owner-password',
        });
        const row = await server.stores.user.getByUsername(username);
        const path = `/${username}/Budget.txt`;
        await server.services.fs.write(row!.id, {
            fileMetadata: { path, size: 2, contentType: 'text/plain', overwrite: true, createMissingParents: true },
            fileContent: Readable.from(Buffer.from('hi')),
        });
        const entry = await server.stores.fsEntry.getEntryByPath(path);
        const { res, captured } = makeRes();

        await fileOwner(byUid(String(entry!.uuid).toUpperCase()), res);

        expect(captured.statusCode).toBe(200);
        expect(captured.body).toMatchObject({
            file: { uid: entry!.uuid, name: 'Budget.txt', isDir: false },
            owner: { username, uuid: row!.uuid },
        });
    });

    // Unify Works (see MODIFICATIONS.md): a request to edit is checked against a share to view.
    it("says what a holder may do with the file, through a share on it or on a folder above it", async () => {
        const owner = await createTestUser(server, {
            username: `faown2_${Math.random().toString(36).slice(2, 8)}`,
            password: 'file-owner-password',
        });
        const viewer = await createTestUser(server, {
            username: `faview_${Math.random().toString(36).slice(2, 8)}`,
            password: 'file-viewer-password',
        });
        const ownerRow = await server.stores.user.getByUsername(owner.username);
        const viewerRow = await server.stores.user.getByUsername(viewer.username);
        const path = `/${owner.username}/Team/Plan.txt`;
        await server.services.fs.write(ownerRow!.id, {
            fileMetadata: { path, size: 2, contentType: 'text/plain', overwrite: true, createMissingParents: true },
            fileContent: Readable.from(Buffer.from('hi')),
        });
        const entry = await server.stores.fsEntry.getEntryByPath(path);
        const folder = await server.stores.fsEntry.getEntryByPath(`/${owner.username}/Team`);
        const ask = async () => {
            const { res, captured } = makeRes();
            await fileOwner({ params: { uid: entry!.uuid }, query: { holder: viewer.username } } as unknown as Request, res);
            return (captured.body as { holder: { access: string | null } }).holder.access;
        };
        expect(await ask()).toBeNull();
        await server.clients.db.write(
            'INSERT INTO `user_to_user_permissions` (`holder_user_id`, `issuer_user_id`, `permission`, `extra`) VALUES (?, ?, ?, ?)',
            [viewerRow!.id, ownerRow!.id, `fs:${folder!.uuid}:read`, '{}'],
        );
        expect(await ask()).toBe('read');
        await server.clients.db.write(
            'INSERT INTO `user_to_user_permissions` (`holder_user_id`, `issuer_user_id`, `permission`, `extra`) VALUES (?, ?, ?, ?)',
            [viewerRow!.id, ownerRow!.id, `fs:${entry!.uuid}:write`, '{}'],
        );
        expect(await ask()).toBe('write');
    });

    it('404s an unknown or malformed uid', async () => {
        for (const uid of [uuidv4(), 'not-a-uid']) {
            const { res, captured } = makeRes();
            await fileOwner(byUid(uid), res);
            expect(captured.statusCode).toBe(404);
        }
    });
});
