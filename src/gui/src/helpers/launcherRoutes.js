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
 * Account and Files as apps of their own at /apps/<name> (gui_params.launcher_apps).
 * @param {Record<string, unknown> | undefined} guiParams
 * @returns {boolean}
 */
export const launcherAppsEnabled = (guiParams) => guiParams?.launcher_apps === true;

/**
 * @param {Record<string, unknown> | undefined} guiParams
 * @returns {boolean}
 */
export const launcherRoutesEnabled = (guiParams) => guiParams?.launcher_routes === true || launcherAppsEnabled(guiParams);

/**
 * The address of a tab, keeping the current query.
 * @param {string | undefined} tab
 * @param {string | null} filePath a folder of Files, carried only in launcher addresses
 * @param {{ launcher: boolean, pathname: string, search: string }} here
 * @returns {string}
 */
export function dashboardUrl (tab, filePath, { launcher, apps = false, pathname, search }) {
    if ( ! launcher ) return `${pathname}${search}#${tab}`;
    if ( apps ) return `${launcherUrl(tab, filePath)}${search}`;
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

export const ACCOUNT_PAGES = Object.freeze({
    '': 'home',
    usage: 'usage',
    profile: 'account',
    security: 'security',
});

/** The sections the Account app is made of, in its menu's order. */
export const ACCOUNT_SECTIONS = Object.freeze(Object.values(ACCOUNT_PAGES));


/** The built-in app that shows a launcher section, or null for the Apps grid. */
export function builtinAppOfSection (section) {
    if ( ACCOUNT_SECTIONS.includes(section) ) return 'account';
    if ( section === 'files' ) return 'files';
    return null;
}

/**
 * The address of a built-in app's own page: /launcher for Apps, /apps/... for
 * Account and Files, /launcher/<section> for any other.
 * @param {string} [section]
 * @param {string|null} [filePath] a folder, for Files
 * @returns {string}
 */
export function launcherUrl (section, filePath = null) {
    if ( ! section || section === 'apps' ) return '/launcher';
    if ( section === 'files' ) {
        const segments = (filePath || '').split('/').filter(Boolean).map(encodeURIComponent);
        return segments.length ? `/apps/files/${segments.join('/')}` : '/apps/files';
    }
    const page = Object.keys(ACCOUNT_PAGES).find(k => ACCOUNT_PAGES[k] === section);
    if ( page !== undefined ) return page ? `/apps/account/${page}` : '/apps/account';
    return `/launcher/${encodeURIComponent(section)}`;
}

/** Whether a path is one of the launcher's own: /launcher[/...] or /apps/<name>[/...]. */
export function isLauncherPath (pathname) {
    return /^\/launcher(\/|$)/i.test(pathname) || /^\/apps\/[^/]+/i.test(pathname);
}


/**
 * The tab (and Files' folder) an address names: /apps/account[/<page>],
 * /apps/files[/<folder>], /launcher/<tab>[/<folder>], or a hash
 * (#files/alice/Documents) on any dashboard page. Apps by default.
 * @param {{ pathname: string, hash: string }} location
 * @returns {{ tab: string, path: string | null }}
 */
export function parseDashboardRoute ({ pathname, hash }) {
    const pathParts = String(pathname || '').split('/').filter(Boolean).map(decode);
    const head = pathParts[0]?.toLowerCase();

    if ( head === 'apps' && pathParts.length > 1 ) {
        const app = pathParts[1].toLowerCase();
        if ( app === 'account' || app === 'accounts' ) {
            const page = (pathParts[2] || '').toLowerCase();
            const section = Object.hasOwn(ACCOUNT_PAGES, page) ? ACCOUNT_PAGES[page] : 'home';
            return { tab: section, path: null };
        }
        if ( app === 'files' ) {
            return { tab: 'files', path: pathParts.length > 2 ? `/${pathParts.slice(2).join('/')}` : null };
        }
        return { tab: 'apps', path: null };
    }

    let parts;
    if ( head === 'launcher' && pathParts.length > 1 ) {
        parts = pathParts.slice(1);
    } else {
        const tail = decode(String(hash || '').slice(1));
        if ( ! tail ) return { tab: 'apps', path: null };
        parts = tail.split('/').filter(Boolean);
    }
    const tab = parts[0];
    if ( tab === 'files' && parts.length > 1 ) {
        return { tab: 'files', path: `/${parts.slice(1).join('/')}` };
    }
    return { tab: tab || 'apps', path: null };
}

export function parseLauncherRoute (pathname, hash = '') {
    return parseDashboardRoute({ pathname, hash });
}
