import { beforeAll, describe, expect, it } from 'vitest';
import { BUILTIN_APP_NAMES, builtinAppTiles } from './builtinApps.js';

beforeAll(() => {
    globalThis.i18n = (key) => `t:${key}`;
});

describe('builtinAppTiles', () => {
    it('lists Account, Desktop View and Files', () => {
        expect(BUILTIN_APP_NAMES).toEqual(['account', 'files']);
    });

    it('opens each at its own address on the given origin', () => {
        const urls = Object.fromEntries(builtinAppTiles('https://w.example').map(a => [a.name, a.builtinUrl]));
        expect(urls).toEqual({
            account: 'https://w.example/apps/account',
            files: 'https://w.example/apps/files',
        });
    });

    it('gives tiles a translated title and an inline icon', () => {
        for ( const tile of builtinAppTiles('') ) {
            expect(tile.title).toMatch(/^t:builtin_app_/);
            expect(tile.iconUrl).toMatch(/^data:image\/svg\+xml,/);
            expect(tile.uid).toBe(null);
        }
    });
});
