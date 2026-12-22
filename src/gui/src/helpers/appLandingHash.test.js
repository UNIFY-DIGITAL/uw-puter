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
import { appLandingHash, MAX_LANDING_HASH } from './appLandingHash.js';

describe('appLandingHash', () => {
    it('passes on an app address', () => {
        const hash = '#/live/abc123?server=http%3A%2F%2Fss.workers.example&invite=Zx9-abcdefgh';
        expect(appLandingHash(hash)).toBe(hash);
    });

    it('passes on nothing for no fragment, a bare #, or something else', () => {
        expect(appLandingHash('')).toBe('');
        expect(appLandingHash('#')).toBe('');
        expect(appLandingHash(undefined)).toBe('');
        expect(appLandingHash('live/abc')).toBe('');
    });

    it('passes on nothing too long to be an address', () => {
        expect(appLandingHash(`#${'a'.repeat(MAX_LANDING_HASH)}`)).toBe('');
        expect(appLandingHash(`#${'a'.repeat(MAX_LANDING_HASH - 1)}`)).toHaveLength(MAX_LANDING_HASH);
    });
});
