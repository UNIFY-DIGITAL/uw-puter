import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { unavailableApps, unavailableFrom } from './appAccess.js';

describe('unavailableFrom', () => {
    it('reads the names an administrator keeps from this person', () => {
        expect(unavailableFrom({ apps: [], unavailable: ['desktop-view', 'Notes'] })).toEqual(new Set(['desktop-view', 'notes']));
    });

    it('keeps nothing from anyone when the answer has no list', () => {
        expect(unavailableFrom(null)).toEqual(new Set());
        expect(unavailableFrom({ apps: [] })).toEqual(new Set());
        expect(unavailableFrom({ unavailable: 'notes' })).toEqual(new Set());
        expect(unavailableFrom({ unavailable: [3, '', null] })).toEqual(new Set());
    });
});

describe('unavailableApps', () => {
    beforeEach(() => vi.stubGlobal('window', { api_origin: 'https://api.w.example', auth_token: 't' }));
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
        expect(fetchMock.mock.calls[0][0]).toBe('https://api.w.example/unify/apps');
        await unavailableApps({ fresh: true });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
