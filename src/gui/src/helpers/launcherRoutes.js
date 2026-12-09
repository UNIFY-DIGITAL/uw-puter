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
 * The dashboard's addresses. With gui_params.launcher_routes it lives at
 * /launcher (Apps) and /launcher/<tab>; otherwise Puter's hash names the tab
 * (#home, #files, ...). Either way the old hash forms still read.
 */

/**
 * @param {Record<string, unknown> | undefined} guiParams
 * @returns {boolean}
 */
export const launcherRoutesEnabled = (guiParams) => guiParams?.launcher_routes === true;

/**
 * The address of a tab, keeping the current query.
 * @param {string | undefined} tab
 * @param {string | null} filePath a folder of Files, carried only in launcher addresses
 * @param {{ launcher: boolean, pathname: string, search: string }} here
 * @returns {string}
 */
export function dashboardUrl (tab, filePath, { launcher, pathname, search }) {
    if ( ! launcher ) return `${pathname}${search}#${tab}`;
    if ( ! tab || tab === 'apps' ) return `/launcher${search}`;
    const folder = tab === 'files' && filePath
        ? filePath.split('/').filter(Boolean).map(encodeURIComponent).map((s) => `/${s}`).join('')
        : '';
    return `/launcher/${encodeURIComponent(tab)}${folder}${search}`;
}

const decode = (raw) => {
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
};

/**
 * The tab (and Files' folder) an address names: /launcher/<tab>[/<folder>],
 * or a hash (#files/alice/Documents) on any dashboard page. Apps by default.
 * @param {{ pathname: string, hash: string }} location
 * @returns {{ tab: string, path: string | null }}
 */
export function parseDashboardRoute ({ pathname, hash }) {
    const pathParts = pathname.split('/').filter(Boolean);
    let parts;
    if ( pathParts[0]?.toLowerCase() === 'launcher' && pathParts.length > 1 ) {
        parts = pathParts.slice(1).map(decode);
    } else {
        const tail = decode(hash.slice(1));
        if ( ! tail ) return { tab: 'apps', path: null };
        parts = tail.split('/').filter(Boolean);
    }
    const tab = parts[0];
    if ( tab === 'files' && parts.length > 1 ) {
        return { tab: 'files', path: `/${parts.slice(1).join('/')}` };
    }
    return { tab: tab || 'apps', path: null };
}
