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
 * browser tab named after it, with its icon, and the apps' drawer in place of
 * the desktop's own toolbar, as the other apps have. Minimize and close both
 * go back to the launcher in this tab.
 */

import { attach_dashboard_app_drawer } from './UIWindow.js';
import { setTabIdentity } from '../helpers/tabIdentity.js';

/** Whether a path is the desktop at /desktop, not the one booted at "/" for sign-in popups and app links. */
export const isDesktopViewPage = (pathname) => /^\/desktop\/?$/i.test(pathname);

/** @param {string} appName the app standing for the desktop */
export function markDesktopView (appName) {
    document.body.classList.add('desktop-view');
    const toLauncher = () => window.location.assign('/launcher');
    const drawer = attach_dashboard_app_drawer(null, {
        app: appName,
        title: i18n('desktop_view', [], false),
        icon: window.icons['app.svg'],
        host: document.body,
        class_name: 'page-drawer',
        on_minimize: toLauncher,
        on_close: toLauncher,
    });
    setTabIdentity(i18n('desktop_view', [], false), null);
    puter.apps.get(appName, { icon_size: 64 }).then((app) => {
        if ( app?.title ) drawer.querySelector('.dashboard-app-drawer-title').textContent = app.title;
        if ( app?.icon ) drawer.querySelector('.dashboard-app-drawer-icon').src = app.icon;
        setTabIdentity(app?.title, app?.icon);
    }).catch(() => {});
}
