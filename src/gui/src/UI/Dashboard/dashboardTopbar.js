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
 * The dashboard's navigation as a bar across the top instead of Puter's
 * sidebar (gui_params.dashboard_topbar). The bar is the sidebar's own markup,
 * laid out by `.dashboard-topbar` in dashboard.css; below the drawer
 * breakpoint it is the sidebar's drawer as before. These place what opens
 * from it.
 */

/** @typedef {{ left: number, top: number, right: number, bottom: number }} Rect */

/**
 * @param {Record<string, unknown> | undefined} guiParams
 * @returns {boolean}
 */
export const topbarEnabled = (guiParams) => guiParams?.dashboard_topbar === true;

/**
 * Whether the bar carries the dashboard's tabs: not with the launcher apps
 * (gui_params.launcher_apps), where the logo leads to the Apps grid and
 * Account and Files have their own menus.
 * @param {Record<string, unknown> | undefined} guiParams
 * @returns {boolean}
 */
export const topbarTabsShown = (guiParams) => guiParams?.launcher_apps !== true;

/**
 * Where the user menu opens: up from the sidebar's foot, or down from the bar.
 * @param {Rect} rect the user button's
 * @param {number | null} topbarBottom the bar's bottom edge; null for the sidebar
 * @returns {{ top: number, left?: number, right?: number }} a UIContextMenu position
 */
export const userMenuPosition = (rect, topbarBottom) => (topbarBottom === null
    ? { top: rect.top - 8, left: rect.left }
    : { top: topbarBottom + 6, right: rect.right });

const GAP = 10;

/**
 * The notifications panel's place beside the sidebar's bell (bottom-aligned,
 * growing upward) or under the bar (right edges aligned with the bell),
 * never taller than the room it grows into.
 * @param {{ rect: Rect, panelWidth: number, viewport: { width: number, height: number },
 *   minHeight: number, maxHeight: number, topbarBottom: number | null }} options
 * @returns {{ left: string, top: string, bottom: string, right: string, maxHeight: string }} css
 */
export function notificationsPanelPosition ({ rect, panelWidth, viewport, minHeight, maxHeight, topbarBottom }) {
    const fit = (room) => `${Math.max(minHeight, Math.min(maxHeight, room))}px`;
    if ( topbarBottom !== null ) {
        const top = topbarBottom + 6;
        return {
            left: '',
            top: `${top}px`,
            bottom: '',
            right: `${Math.max(GAP, viewport.width - rect.right)}px`,
            maxHeight: fit(viewport.height - top - GAP),
        };
    }
    let left = rect.right + GAP;
    if ( left + panelWidth > viewport.width - GAP ) left = Math.max(GAP, viewport.width - panelWidth - GAP);
    const bottom = Math.max(GAP, viewport.height - rect.bottom);
    return { left: `${left}px`, top: '', bottom: `${bottom}px`, right: '', maxHeight: fit(viewport.height - bottom - GAP) };
}

/**
 * Whether the apps button (extensions/unify-apps.js) sits in the bar rather
 * than floating at the top of the screen: an app's window covers the bar.
 * @param {{ topbar: boolean, appWindowShown: boolean }} state
 * @returns {boolean}
 */
export const appsButtonInTopbar = ({ topbar, appWindowShown }) => topbar && ! appWindowShown;

/**
 * Whether the bar shows: on wide screens, and on phones too when it carries
 * no tabs (topbarTabsShown), shrunk to the logo, apps, bell and avatar; a
 * phone otherwise keeps the drawer.
 * @param {{ topbar: boolean, bare: boolean, wide: boolean }} state
 * @returns {boolean}
 */
export const barShown = ({ topbar, bare, wide }) => topbar && (wide || bare);

/**
 * The bar's bottom edge while the dashboard shows it, else null (the sidebar,
 * or the drawer below its breakpoint, where the bar's CSS doesn't apply).
 * @param {JQuery} $el_window the dashboard's window
 * @returns {number | null}
 */
export function topbarBottom ($el_window) {
    const bar = $el_window.find('.dashboard-topbar .dashboard-sidebar')[0];
    const shown = !! bar && barShown({
        topbar: true,
        bare: !! bar.closest('.dashboard-topbar-bare'),
        wide: window.matchMedia('(min-width: 769px)').matches,
    });
    return shown ? bar.getBoundingClientRect().bottom : null;
}
