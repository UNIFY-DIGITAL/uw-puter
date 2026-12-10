// @vitest-environment jsdom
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

import { beforeEach, describe, expect, it } from 'vitest';
import { restoreTabIdentity, setTabIdentity } from './tabIdentity.js';

const icons = () => Array.from(document.head.querySelectorAll('link[rel~="icon"]')).map(l => l.getAttribute('href'));

describe('tabIdentity', () => {
    beforeEach(() => {
        restoreTabIdentity();
        document.head.innerHTML = '<title>Unify Works</title><link rel="icon" href="/logo.svg">';
        window.dashboard_base_title = 'Unify Works';
    });

    it("names the tab after the app and wears its icon", () => {
        setTabIdentity('Files', 'data:files');
        expect(document.title).toBe('Files');
        expect(icons()).toEqual(['data:files']);
    });

    it("makes the app's name the title the page returns to after an app window closes", () => {
        setTabIdentity('Files', 'data:files');
        expect(window.dashboard_base_title).toBe('Files');
    });

    it('moves from one app to another, then gives the page its own back', () => {
        setTabIdentity('Files', 'data:files');
        setTabIdentity('Account', 'data:account');
        expect(document.title).toBe('Account');
        expect(icons()).toEqual(['data:account']);
        restoreTabIdentity();
        expect(document.title).toBe('Unify Works');
        expect(window.dashboard_base_title).toBe('Unify Works');
        expect(icons()).toEqual(['/logo.svg']);
    });
});
