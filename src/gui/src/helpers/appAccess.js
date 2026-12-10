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
 * The apps an administrator keeps from the signed-in person: the
 * `unavailable` list of the JSON gui_params.app_access_url names (a path is
 * on the API's origin), read with the session's token. The launcher hides
 * their tiles and refuses to open them. Unset, or when the list can't be
 * read, nothing is kept from anyone.
 */

/**
 * The app that stands for the desktop (gui_params.desktop_view_app): /desktop
 * wears its drawer, and is closed to whoever it is kept from.
 * @returns {string|null}
 */
export const desktopViewApp = (guiParams) =>
    (typeof guiParams?.desktop_view_app === 'string' && guiParams.desktop_view_app) || null;

/**
 * The names in the list's `unavailable` field, lower-case.
 * @param {unknown} body
 * @returns {Set<string>}
 */
export function unavailableFrom (body) {
    const list = Array.isArray(body?.unavailable) ? body.unavailable : [];
    return new Set(list.filter(n => typeof n === 'string' && n).map(n => n.toLowerCase()));
}

let pending = null;

/**
 * The list, read once per page; `fresh` reads it again (the Apps grid does on
 * every load, so a change shows without a reload).
 * @param {{ fresh?: boolean }} [options]
 * @returns {Promise<Set<string>>}
 */
export function unavailableApps ({ fresh = false } = {}) {
    const url = window.gui_params?.app_access_url;
    if ( typeof url !== 'string' || ! url ) return Promise.resolve(new Set());
    if ( fresh || ! pending ) {
        pending = Promise.resolve()
            .then(() => fetch(url.startsWith('/') ? `${window.api_origin}${url}` : url, {
                headers: { Authorization: `Bearer ${window.auth_token}` },
            }))
            .then(res => (res.ok ? res.json() : null))
            .then(unavailableFrom)
            .catch(() => new Set());
    }
    return pending;
}
