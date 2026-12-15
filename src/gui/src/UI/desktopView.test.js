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
const setTabIdentity = vi.hoisted(() => vi.fn());
vi.mock('../helpers/tabIdentity.js', () => ({ setTabIdentity }));

import { desktopViewLogoUrl, isDesktopViewPage, markDesktopView } from './desktopView.js';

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
    beforeEach(() => {
        attach.mockReset();
        setTabIdentity.mockReset();
        globalThis.i18n = () => 'Desktop View';
        globalThis.puter = { apps: { get: vi.fn().mockResolvedValue({ title: 'My Desktop', icon: 'desk.png' }) } };
    });
    afterEach(() => {
        document.body.classList.remove('desktop-view');
    });

    it('marks the page and keeps the desktop\'s own toolbar: no apps\' drawer', () => {
        markDesktopView('desktop-view');
        expect(document.body.classList.contains('desktop-view')).toBe(true);
        expect(attach).not.toHaveBeenCalled();
    });

    it('names the browser tab after the app once it is known', async () => {
        markDesktopView('desktop-view');
        expect(setTabIdentity).toHaveBeenCalledWith('Desktop View', null);
        await vi.waitFor(() => expect(setTabIdentity).toHaveBeenLastCalledWith('My Desktop', 'desk.png'));
    });
});

describe('desktopViewLogoUrl', () => {
    it('is the launcher\'s Apps (the fallback) unless set', () => {
        expect(desktopViewLogoUrl(undefined, '/launcher')).toBe('/launcher');
        expect(desktopViewLogoUrl({}, '/launcher')).toBe('/launcher');
        expect(desktopViewLogoUrl({ desktop_view_logo_url: '' }, '/launcher')).toBe('/launcher');
    });

    it('is the page set: on this site or an http(s) address', () => {
        expect(desktopViewLogoUrl({ desktop_view_logo_url: '/apps/files' }, '/launcher')).toBe('/apps/files');
        expect(desktopViewLogoUrl({ desktop_view_logo_url: ' https://intranet.example/home ' }, '/launcher')).toBe('https://intranet.example/home');
    });

    it('ignores anything else', () => {
        for ( const url of ['javascript:alert(1)', '//evil.example', '/\\evil.example', 'launcher', 'data:text/html,x', 42] ) {
            expect(desktopViewLogoUrl({ desktop_view_logo_url: url }, '/launcher')).toBe('/launcher');
        }
    });
});
