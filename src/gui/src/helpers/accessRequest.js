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
 * Asking for access to an item a share link did not open, and the owner's
 * side of it. Modified by Unify Works (see MODIFICATIONS.md).
 *
 * The request goes to the server's operator (gui_params.access_request_url, a
 * path on the API's origin), which tells the owner. Unset, a share link that
 * does not open says so and offers nothing. The owner answers through a link
 * that opens the item's Share dialog with the person who asked filled in:
 * `?share-request=<uid>&share-with=<username>`, with `&share-mode=write` when
 * someone who may view it asked to edit it.
 */

export const SHARE_REQUEST_PARAM = 'share-request';
export const SHARE_WITH_PARAM = 'share-with';
export const SHARE_MODE_PARAM = 'share-mode';

const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;

/**
 * Where requests go, or null when this server takes none.
 * @param {object} [guiParams]
 * @param {string} [apiOrigin]
 * @returns {string|null}
 */
export function access_request_url (guiParams = window.gui_params, apiOrigin = window.api_origin) {
    const url = guiParams?.access_request_url;
    if ( typeof url !== 'string' || ! url ) return null;
    return url.startsWith('/') ? `${apiOrigin}${url}` : url;
}

/**
 * Ask for access. Resolves when the request is taken; rejects with a message
 * fit to show.
 * @param {{ uid: string, note?: string }} request
 * @param {{ url?: string|null, token?: string, fetchFn?: typeof fetch }} [deps]
 */
export async function request_access ({ uid, note = '' }, deps = {}) {
    const url = deps.url === undefined ? access_request_url() : deps.url;
    const token = deps.token ?? window.auth_token;
    const fetchFn = deps.fetchFn ?? ((...args) => fetch(...args));
    if ( ! url ) throw new Error(i18n('request_access_failed', [], false));
    let res;
    try {
        res = await fetchFn(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ uid, note }),
        });
    } catch {
        throw new Error(i18n('request_access_failed', [], false));
    }
    if ( res.ok ) return;
    const body = await res.json().catch(() => null);
    throw new Error(typeof body?.message === 'string' && body.message ? body.message : i18n('request_access_failed', [], false));
}

/**
 * The owner's answer a link carries, or null.
 * @param {URLSearchParams} params
 * @returns {{ uid: string, username: string, mode?: 'write' }|null}
 */
export function share_request_from (params) {
    const uid = params.get(SHARE_REQUEST_PARAM) ?? '';
    const username = params.get(SHARE_WITH_PARAM) ?? '';
    if ( ! UID.test(uid) || ! USERNAME.test(username) ) return null;
    // Only edit is ever asked for beyond plain access; anything else is ignored.
    const mode = params.get(SHARE_MODE_PARAM) === 'write' ? { mode: 'write' } : {};
    return { uid: uid.toLowerCase(), username, ...mode };
}

/** Take the answer off the address bar so a reload doesn't act on it again. */
export function clear_share_request_params () {
    const url = new URL(window.location.href);
    const params = [SHARE_REQUEST_PARAM, SHARE_WITH_PARAM, SHARE_MODE_PARAM];
    if ( ! params.some((p) => url.searchParams.has(p)) ) return;
    for ( const p of params ) url.searchParams.delete(p);
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
}
