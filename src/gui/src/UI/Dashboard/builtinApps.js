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
 * The launcher's built-in apps: tiles in the Apps grid (and the apps panel)
 * for parts of the launcher itself, each opening its own address in a new tab
 * like any other app. They can't be uninstalled.
 */

import { ACCOUNT_SECTIONS, launcherUrl } from '../../helpers/launcherRoutes.js';

/** An app-tile icon: a white glyph on the rounded gradient the suite's icons use. */
const tileIcon = (from, to, glyph) => `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>`
    + '<rect width="64" height="64" rx="14" fill="url(#g)"/>'
    + `<g fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>`
    + '</svg>',
)}`;

const BUILTIN_APPS = [
    {
        name: 'account',
        titleKey: 'builtin_app_account',
        url: launcherUrl('home'),
        // A person in a circle.
        icon: tileIcon('#4f8df9', '#1d5fe0', '<circle cx="32" cy="32" r="19"/><circle cx="32" cy="27" r="7"/><path d="M19.5 45.5c3-5.5 7.5-8 12.5-8s9.5 2.5 12.5 8"/>'),
    },
    {
        name: 'files',
        titleKey: 'builtin_app_files',
        url: launcherUrl('files'),
        // A folder.
        icon: tileIcon('#ffc94d', '#f59e0b', '<path d="M13 22.5a3.5 3.5 0 0 1 3.5-3.5h9l4 4.5h18a3.5 3.5 0 0 1 3.5 3.5v16.5a3.5 3.5 0 0 1-3.5 3.5h-31a3.5 3.5 0 0 1-3.5-3.5z"/>'),
    },
];

/** Names of the built-in apps, which the grid never offers to uninstall. */
export const BUILTIN_APP_NAMES = Object.freeze(BUILTIN_APPS.map(app => app.name));

/** A built-in app's name and tile icon, for the browser tab; null for anything else. */
export function builtinAppIdentity (name) {
    const app = BUILTIN_APPS.find(a => a.name === name);
    return app ? { title: i18n(app.titleKey, [], false), icon: app.icon } : null;
}

/**
 * The built-in apps as the grid's tile entries (the shape installedApps
 * entries are normalized to), plus `builtinUrl`: the absolute address the
 * tile opens.
 * @param {string} origin
 * @returns {Array<{ name: string, title: string, uid: null, index_url: null, external: false, iconUrl: string, builtinUrl: string }>}
 */
export function builtinAppTiles (origin) {
    return BUILTIN_APPS.map(app => ({
        name: app.name,
        title: i18n(app.titleKey),
        uid: null,
        index_url: null,
        external: false,
        iconUrl: app.icon,
        builtinUrl: `${origin}${app.url}`,
    }));
}

/** Account's menu labels, by section. */
const ACCOUNT_MENU_LABELS = { home: 'account_overview', usage: 'usage', account: 'profile', security: 'security' };

/**
 * Account's menu: its pages, in order, among the tabs there are.
 * @param {string[]} tabIds
 * @returns {Array<{ section: string, label: string }>}
 */
export function accountMenu (tabIds) {
    return ACCOUNT_SECTIONS.filter(s => tabIds.includes(s)).map(section => ({ section, label: i18n(ACCOUNT_MENU_LABELS[section], [], false) }));
}
