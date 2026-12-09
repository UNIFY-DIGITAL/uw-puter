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
import { signupOffered } from './signupOffered.js';

describe('signupOffered', () => {
    it("offers sign-up as Puter does when the server hasn't turned it off", () => {
        expect(signupOffered({})).toBe(true);
        expect(signupOffered(undefined)).toBe(true);
        expect(signupOffered({ disable_user_signup: false })).toBe(true);
    });

    it('never offers it when the server turned sign-up off', () => {
        expect(signupOffered({ disable_user_signup: true })).toBe(false);
    });
});
