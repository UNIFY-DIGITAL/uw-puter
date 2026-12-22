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
 * The fragment of an `/app/<name>#…` link, handed to the app it opens, so an
 * app's own address (the Spreadsheet's `#/live/<room>?…&invite=…`) opens
 * inside Puter, with its window and drawer. A fragment never reaches a
 * server, which is why apps keep such codes there. Modified by Unify Works
 * (see MODIFICATIONS.md).
 */

/** Longest fragment passed on: an app address, not a document. */
export const MAX_LANDING_HASH = 4096;

/** `hash` (`location.hash`) if it is one to pass on, otherwise ''. */
export function appLandingHash (hash) {
    if ( typeof hash !== 'string' || hash.length < 2 || hash[0] !== '#' ) return '';
    if ( hash.length > MAX_LANDING_HASH ) return '';
    return hash;
}
