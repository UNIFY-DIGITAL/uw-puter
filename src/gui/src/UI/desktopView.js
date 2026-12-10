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
 * browser tab named after it, with its icon, as the other apps' tabs are.
 */

import { setTabIdentity } from '../helpers/tabIdentity.js';

/** Whether a path is the desktop at /desktop, not the one booted at "/" for sign-in popups and app links. */
export const isDesktopViewPage = (pathname) => /^\/desktop\/?$/i.test(pathname);

/** @param {string} appName the app standing for the desktop */
export function markDesktopView (appName) {
    setTabIdentity(i18n('desktop_view', [], false), null);
    puter.apps.get(appName, { icon_size: 64 }).then((app) => {
        setTabIdentity(app?.title, app?.icon);
    }).catch(() => {});
}
