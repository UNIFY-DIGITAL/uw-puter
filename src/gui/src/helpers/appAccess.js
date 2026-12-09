/**
 * The suite apps an administrator keeps from the signed-in person (the
 * `unavailable` list of /unify/apps, from the useradmin extension): the
 * launcher hides their tiles and refuses to open them, and Desktop View's
 * absence keeps the person off /desktop. Without the extension, or when the
 * list can't be read, nothing is kept from anyone.
 */

/** The app that stands for the desktop (/desktop). */
export const DESKTOP_VIEW_APP = 'desktop-view';

/**
 * The names in a /unify/apps answer's `unavailable` list, lower-case.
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
    if ( fresh || ! pending ) {
        pending = Promise.resolve()
            .then(() => fetch(`${window.api_origin}/unify/apps`, {
                headers: { Authorization: `Bearer ${window.auth_token}` },
            }))
            .then(res => (res.ok ? res.json() : null))
            .then(unavailableFrom)
            .catch(() => new Set());
    }
    return pending;
}
