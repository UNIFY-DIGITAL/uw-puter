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
import { brandLogoFor } from './brandLogo.js';

const params = { brand_logo_url: 'https://brand.w.example/logo.svg', brand_logo_dark_url: 'https://brand.w.example/logo-white.svg' };
const builtin = { light: 'data:image/svg+xml;base64,LIGHT', dark: 'data:image/svg+xml;base64,DARK' };

describe('brandLogoFor', () => {
    it("swaps Puter's built-in logos, inline ones included, for the organisation's", () => {
        expect(brandLogoFor(builtin.light, builtin, params)).toBe(params.brand_logo_url);
        expect(brandLogoFor(builtin.dark, builtin, params)).toBe(params.brand_logo_dark_url);
        expect(brandLogoFor('/dist/icons/logo.svg', builtin, params)).toBe(params.brand_logo_url);
        expect(brandLogoFor('/dist/icons/logo-white.svg', builtin, params)).toBe(params.brand_logo_dark_url);
    });

    it('uses the light logo on dark backgrounds too when there is no dark one', () => {
        expect(brandLogoFor(builtin.dark, builtin, { brand_logo_url: params.brand_logo_url })).toBe(params.brand_logo_url);
    });

    it('leaves any other image, and everything without a brand logo, alone', () => {
        expect(brandLogoFor('/dist/icons/app.svg', builtin, params)).toBe(null);
        expect(brandLogoFor(builtin.light, builtin, {})).toBe(null);
        expect(brandLogoFor('', {}, params)).toBe(null);
    });
});
