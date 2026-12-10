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
 * The browser tab's name and icon for a part of the launcher that is an app
 * of its own (Account, Files, Desktop View), as Puter gives the apps it opens
 * at /app/<name>. restoreTabIdentity() puts the page's own back.
 */

let saved = null; // the page's own title and icon links, while an app holds the tab
let el_icon = null;

export function setTabIdentity (title, icon) {
    saved ??= { title: window.dashboard_base_title ?? document.title, base: window.dashboard_base_title, links: Array.from(document.head.querySelectorAll('link[rel~="icon"]')) };
    if ( icon ) {
        if ( ! el_icon ) {
            // Detached rather than rewritten: they carry sizes and types that
            // would misdescribe the app's icon.
            for ( const link of saved.links ) link.remove();
            el_icon = document.createElement('link');
            el_icon.rel = 'icon';
            document.head.append(el_icon);
        }
        if ( el_icon.getAttribute('href') !== icon ) el_icon.setAttribute('href', icon);
    }
    // Also the title Puter goes back to when a window over the page closes.
    if ( title ) document.title = window.dashboard_base_title = title;
}

export function restoreTabIdentity () {
    if ( ! saved ) return;
    el_icon?.remove();
    el_icon = null;
    for ( const link of saved.links ) document.head.append(link);
    document.title = saved.title;
    window.dashboard_base_title = saved.base;
    saved = null;
}
