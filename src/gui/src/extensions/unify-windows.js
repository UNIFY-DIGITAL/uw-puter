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
 * Every window closes.
 *
 * One of the desktop's extensions (src/gui/src/extensions).
 *
 * Closing the window of an app that uses Puter's SDK first asks the app
 * ("windowWillClose") and waits for its answer, with no time limit
 * (window.sendWindowWillCloseMsg, src/gui/src/helpers.js). The SDK answers at
 * once: "close" by default, "not yet" when the app wants to ask about unsaved
 * work first. An app whose SDK never answers keeps its window open for good:
 * Puter's own apps (Camera, Recorder, Editor, ...) load from puter.com, and
 * on this server their SDK does not reply. After CLOSE_WAIT_MS of silence the
 * window closes anyway; an app that answers is never overruled.
 */

const CLOSE_WAIT_MS = 2000;

function patch () {
    const ask = window.sendWindowWillCloseMsg;
    if ( typeof ask !== 'function' ) return false;
    if ( ask.unifyPatched ) return true;
    const askOrClose = (iframe) => new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ msg: true }), CLOSE_WAIT_MS);
        ask(iframe).then((answer) => { clearTimeout(timer); resolve(answer); });
    });
    askOrClose.unifyPatched = true;
    window.sendWindowWillCloseMsg = askOrClose;
    return true;
}

// helpers.js may define it after this runs.
if ( ! patch() ) {
    const timer = setInterval(() => { if ( patch() ) clearInterval(timer); }, 250);
    setTimeout(() => clearInterval(timer), 60000);
}
