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

import { describe, expect, it } from 'vitest';
import { welcomeOffered } from './desktopWelcome.js';

describe('welcomeOffered', () => {
    it("offers Puter's welcome window unless gui_params.desktop_welcome is false", () => {
        expect(welcomeOffered(undefined)).toBe(true);
        expect(welcomeOffered({})).toBe(true);
        expect(welcomeOffered({ desktop_welcome: true })).toBe(true);
        expect(welcomeOffered({ desktop_welcome: false })).toBe(false);
    });
});
