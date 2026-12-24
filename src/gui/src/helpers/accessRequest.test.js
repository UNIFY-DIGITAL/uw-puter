/*
 * Copyright (C) 2026 Unify Works.
 * Unify Works modification (see MODIFICATIONS.md).
 *
 * This file is part of Puter, as modified by Unify Works.
 *
 * It is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { access_request_url, request_access, share_request_from } from './accessRequest.js';

const UID = '838080d6-d656-4d9c-8a05-6d906721667d';

beforeEach(() => {
    vi.stubGlobal('i18n', (key) => key);
});
afterEach(() => vi.unstubAllGlobals());

describe('access_request_url', () => {
    it("is the server's path on the API origin, or none", () => {
        expect(access_request_url({ access_request_url: '/unify/access-requests' }, 'https://api.example'))
            .toBe('https://api.example/unify/access-requests');
        expect(access_request_url({}, 'https://api.example')).toBeNull();
        expect(access_request_url(null, 'https://api.example')).toBeNull();
    });
});

describe('request_access', () => {
    it('sends the uid and the note with the session', async () => {
        const fetchFn = vi.fn(async () => ({ ok: true }));
        await request_access({ uid: UID, note: 'For Q3' }, { url: 'https://api.example/r', token: 't0k', fetchFn });
        const [url, init] = fetchFn.mock.calls[0];
        expect(url).toBe('https://api.example/r');
        expect(init.headers.Authorization).toBe('Bearer t0k');
        expect(JSON.parse(init.body)).toEqual({ uid: UID, note: 'For Q3' });
    });

    it("passes on the server's own words, else a general failure", async () => {
        const refusing = async () => ({ ok: false, json: async () => ({ message: 'You asked a moment ago.' }) });
        await expect(request_access({ uid: UID }, { url: 'u', token: 't', fetchFn: refusing })).rejects.toThrow('You asked a moment ago.');
        const offline = async () => { throw new TypeError('network'); };
        await expect(request_access({ uid: UID }, { url: 'u', token: 't', fetchFn: offline })).rejects.toThrow('request_access_failed');
        await expect(request_access({ uid: UID }, { url: null, token: 't' })).rejects.toThrow('request_access_failed');
    });
});

describe('share_request_from', () => {
    it("reads the owner's answer: an item and a person", () => {
        const params = new URLSearchParams({ 'share-request': UID.toUpperCase(), 'share-with': 'erin' });
        expect(share_request_from(params)).toEqual({ uid: UID, username: 'erin' });
    });

    it('carries a request to edit, and nothing else, as the access to offer', () => {
        const edit = new URLSearchParams({ 'share-request': UID, 'share-with': 'erin', 'share-mode': 'write' });
        expect(share_request_from(edit)).toEqual({ uid: UID, username: 'erin', mode: 'write' });
        const other = new URLSearchParams({ 'share-request': UID, 'share-with': 'erin', 'share-mode': 'manage' });
        expect(share_request_from(other)).toEqual({ uid: UID, username: 'erin' });
    });

    it('ignores anything that is not one', () => {
        expect(share_request_from(new URLSearchParams({ 'share-request': 'x', 'share-with': 'erin' }))).toBeNull();
        expect(share_request_from(new URLSearchParams({ 'share-request': UID, 'share-with': 'a b' }))).toBeNull();
        expect(share_request_from(new URLSearchParams({ 'share-request': UID }))).toBeNull();
    });
});
