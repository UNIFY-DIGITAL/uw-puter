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
import { desktopViewApp, unavailableApps, unavailableFrom } from './appAccess.js';

describe('unavailableFrom', () => {
    it('reads the names an administrator keeps from this person', () => {
        expect(unavailableFrom({ apps: [], unavailable: ['desktop-app', 'Notes'] })).toEqual(new Set(['desktop-app', 'notes']));
    });

    it('keeps nothing from anyone when the answer has no list', () => {
        expect(unavailableFrom(null)).toEqual(new Set());
        expect(unavailableFrom({ apps: [] })).toEqual(new Set());
        expect(unavailableFrom({ unavailable: 'notes' })).toEqual(new Set());
        expect(unavailableFrom({ unavailable: [3, '', null] })).toEqual(new Set());
    });
});

describe('unavailableApps', () => {
    beforeEach(() => vi.stubGlobal('window', { api_origin: 'https://api.w.example', auth_token: 't', gui_params: { app_access_url: '/app-access' } }));

    it('reads nothing, and keeps nothing from anyone, without gui_params.app_access_url', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        window.gui_params = {};
        expect(await unavailableApps({ fresh: true })).toEqual(new Set());
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('reads a full address as it is', async () => {
        const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ unavailable: [] }) }));
        vi.stubGlobal('fetch', fetchMock);
        window.gui_params = { app_access_url: 'https://admin.w.example/list' };
        await unavailableApps({ fresh: true });
        expect(fetchMock.mock.calls[0][0]).toBe('https://admin.w.example/list');
    });
    afterEach(() => vi.unstubAllGlobals());

    it('keeps nothing from anyone when the list cannot be read', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
        expect(await unavailableApps({ fresh: true })).toEqual(new Set());
        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
        expect(await unavailableApps({ fresh: true })).toEqual(new Set());
    });

    it('reads once per page unless asked for a fresh list', async () => {
        const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ unavailable: ['notes'] }) }));
        vi.stubGlobal('fetch', fetchMock);
        expect(await unavailableApps({ fresh: true })).toEqual(new Set(['notes']));
        await unavailableApps();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][0]).toBe('https://api.w.example/app-access');
        await unavailableApps({ fresh: true });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});

describe('desktopViewApp', () => {
    it('is the app gui_params.desktop_view_app names, or null', () => {
        expect(desktopViewApp({ desktop_view_app: 'desktop-app' })).toBe('desktop-app');
        expect(desktopViewApp({})).toBe(null);
        expect(desktopViewApp(undefined)).toBe(null);
        expect(desktopViewApp({ desktop_view_app: 7 })).toBe(null);
    });
});
