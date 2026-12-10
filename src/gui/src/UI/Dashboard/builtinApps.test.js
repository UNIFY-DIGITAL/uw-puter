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

import { beforeAll, describe, expect, it } from 'vitest';
import { BUILTIN_APP_NAMES, accountMenu, builtinAppIdentity, builtinAppTiles } from './builtinApps.js';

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

describe('builtinAppIdentity', () => {
    it("is a built-in app's title and icon, for the browser tab", () => {
        expect(builtinAppIdentity('files')).toEqual({ title: 't:builtin_app_files', icon: expect.stringMatching(/^data:image\/svg\+xml,/) });
    });

    it('is null for anything else', () => {
        expect(builtinAppIdentity(null)).toBe(null);
        expect(builtinAppIdentity('calendar')).toBe(null);
    });
});

describe('accountMenu', () => {
    it("is Account's pages in order, labelled, among the tabs there are", () => {
        expect(accountMenu(['apps', 'files', 'security', 'account', 'usage', 'home'])).toEqual([
            { section: 'home', label: 't:account_overview' },
            { section: 'usage', label: 't:usage' },
            { section: 'account', label: 't:profile' },
            { section: 'security', label: 't:security' },
        ]);
    });

    it('leaves out a page there is no tab for', () => {
        expect(accountMenu(['home', 'security']).map(m => m.section)).toEqual(['home', 'security']);
    });
});
