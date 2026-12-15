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
 * The desktop at /desktop as an app (gui_params.desktop_view_app): the
 * browser tab named after it, with its icon. It keeps the desktop's own
 * toolbar (logo, QR code, search, user menu): no apps' drawer and no apps
 * button (extensions/unify-apps.js), unlike the other apps. Its logo leads to
 * gui_params.desktop_view_logo_url, else the launcher's Apps, in the same tab.
 */

import { setTabIdentity } from '../helpers/tabIdentity.js';

/** Whether a path is the desktop at /desktop, not the one booted at "/" for sign-in popups and app links. */
export const isDesktopViewPage = (pathname) => /^\/desktop\/?$/i.test(pathname);

/**
 * Where Desktop View's logo leads: gui_params.desktop_view_logo_url when it is
 * an address on this site ("/launcher/files") or an http(s) one, else `fallback`.
 * @param {object} [guiParams]
 * @param {string} fallback
 * @returns {string}
 */
export function desktopViewLogoUrl (guiParams, fallback) {
    const url = typeof guiParams?.desktop_view_logo_url === 'string' ? guiParams.desktop_view_logo_url.trim() : '';
    if ( /^\/(?![\/\\])/.test(url) || /^https?:\/\//i.test(url) ) return url;
    return fallback;
}

/** @param {string} appName the app standing for the desktop */
export function markDesktopView (appName) {
    document.body.classList.add('desktop-view');
    setTabIdentity(i18n('desktop_view', [], false), null);
    puter.apps.get(appName, { icon_size: 64 }).then((app) => {
        setTabIdentity(app?.title, app?.icon);
    }).catch(() => {});
}
