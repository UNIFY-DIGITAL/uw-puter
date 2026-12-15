// @vitest-environment jsdom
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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const attach = vi.hoisted(() => vi.fn());
vi.mock('./UIWindow.js', () => ({ attach_dashboard_app_drawer: attach }));

import { isDesktopViewPage, markDesktopView } from './desktopView.js';

describe('isDesktopViewPage', () => {
    it('is the desktop at /desktop', () => {
        expect(isDesktopViewPage('/desktop')).toBe(true);
        expect(isDesktopViewPage('/desktop/')).toBe(true);
        expect(isDesktopViewPage('/Desktop')).toBe(true);
    });

    it('is not the desktop booted at "/" or elsewhere', () => {
        expect(isDesktopViewPage('/')).toBe(false);
        expect(isDesktopViewPage('/desktops')).toBe(false);
        expect(isDesktopViewPage('/app/desktop-app')).toBe(false);
    });
});

describe('markDesktopView', () => {
    let drawer;
    beforeEach(() => {
        drawer = document.createElement('div');
        drawer.innerHTML = '<span class="dashboard-app-drawer-title"></span><img class="dashboard-app-drawer-icon">';
        attach.mockReset().mockReturnValue(drawer);
        globalThis.i18n = () => 'Desktop View';
        window.icons = { 'app.svg': 'generic.svg' };
        globalThis.puter = { apps: { get: vi.fn().mockResolvedValue({ title: 'My Desktop', icon: 'desk.png' }) } };
    });
    afterEach(() => {
        document.body.classList.remove('desktop-view');
        vi.unstubAllGlobals();
    });

    it('wears the apps\' drawer on the page, its minimize and close back to the launcher', () => {
        const assign = vi.fn();
        vi.stubGlobal('location', { ...window.location, assign });
        markDesktopView('desktop-view');

        expect(document.body.classList.contains('desktop-view')).toBe(true);
        const [el_window, options] = attach.mock.calls[0];
        expect(el_window).toBeNull();
        expect(options).toMatchObject({ app: 'desktop-view', host: document.body, class_name: 'page-drawer' });
        options.on_minimize();
        options.on_close();
        expect(assign.mock.calls).toEqual([['/launcher'], ['/launcher']]);
    });

    it('names the drawer after the app once it is known', async () => {
        markDesktopView('desktop-view');
        await vi.waitFor(() => expect(drawer.querySelector('.dashboard-app-drawer-title').textContent).toBe('My Desktop'));
        expect(drawer.querySelector('.dashboard-app-drawer-icon').getAttribute('src')).toBe('desk.png');
    });
});
