/*
 * Copyright (C) 2024-present Puter Technologies Inc.
 * Modified by Unify Works, 2026-11 (see MODIFICATIONS.md).
 *
 * This file is part of Puter.
 *
 * Puter is free software: you can redistribute it and/or modify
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
 * The app that publishes apps ("Deploy as app" opens it): the server's
 * `gui_params.developer_app`, Puter's Dev Center by default.
 * @returns {string}
 */
export function developerAppName () {
    const name = window.gui_params?.developer_app;
    return typeof name === 'string' && name ? name : 'dev-center';
}
