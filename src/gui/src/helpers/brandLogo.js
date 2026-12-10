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

/**
 * The organisation's logo (gui_params.brand_logo_url, brand_logo_dark_url)
 * an image should show in place of one of Puter's built-in logos, or null.
 * Built-in logos are file addresses (/logo.svg, /logo-white.svg) or the
 * inline icons the page was given (`builtin`).
 * @param {string} src the image's src
 * @param {{ light?: string, dark?: string }} builtin the built-in logos' own values
 * @param {Record<string, unknown>} params gui_params
 * @returns {string | null}
 */
export function brandLogoFor (src, builtin, params) {
    if ( ! src || ! params?.brand_logo_url ) return null;
    const dark = (builtin.dark && src === builtin.dark) || /\/logo-white\.(svg|png)/.test(src);
    const light = (builtin.light && src === builtin.light) || /\/logo\.(svg|png)/.test(src);
    if ( dark ) return params.brand_logo_dark_url || params.brand_logo_url;
    if ( light ) return params.brand_logo_url;
    return null;
}
