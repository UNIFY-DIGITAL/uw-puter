/*
 * Unify Works modification (see MODIFICATIONS.md): tests of the admin
 * interface's account changes (extensions/serverAdmin.ts).
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PuterServer } from '../src/backend/server.ts';
import { setupTestServer } from '../src/backend/testUtil.ts';
import { patchAccount } from './serverAdmin.ts';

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
