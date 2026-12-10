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

import { describe, expect, it } from 'vitest';
import {
    builtinAppOfSection,
    dashboardUrl,
    isLauncherPath,
    launcherAppsEnabled,
    launcherRoutesEnabled,
    launcherUrl,
    parseDashboardRoute,
} from './launcherRoutes.js';

describe('launcherRoutesEnabled', () => {
    it('is on only when gui_params.launcher_routes is true', () => {
        expect(launcherRoutesEnabled({ launcher_routes: true })).toBe(true);
        expect(launcherRoutesEnabled(undefined)).toBe(false);
        expect(launcherRoutesEnabled({})).toBe(false);
        expect(launcherRoutesEnabled({ launcher_routes: 'true' })).toBe(false);
    });
});

describe('launcherAppsEnabled', () => {
    it('is on only when gui_params.launcher_apps is true', () => {
        expect(launcherAppsEnabled({ launcher_apps: true })).toBe(true);
        expect(launcherAppsEnabled({ launcher_routes: true })).toBe(false);
        expect(launcherAppsEnabled(undefined)).toBe(false);
    });

    it('brings the launcher addresses with it', () => {
        expect(launcherRoutesEnabled({ launcher_apps: true })).toBe(true);
    });
});

describe('dashboardUrl', () => {
    const here = { pathname: '/dashboard', search: '?x=1' };

    describe('launcher apps', () => {
        const at = (tab, filePath) => dashboardUrl(tab, filePath, { launcher: true, apps: true, ...here });

        it('keeps Apps at /launcher', () => {
            expect(at('apps')).toBe('/launcher?x=1');
        });

        it("puts Files and Account's pages at their apps' addresses", () => {
            expect(at('files', '/alice/My Docs')).toBe('/apps/files/alice/My%20Docs?x=1');
            expect(at('home')).toBe('/apps/account?x=1');
            expect(at('account')).toBe('/apps/account/profile?x=1');
            expect(at('security')).toBe('/apps/account/security?x=1');
        });

        it('keeps any other tab at /launcher/<tab>', () => {
            expect(at('notifications')).toBe('/launcher/notifications?x=1');
        });
    });

    describe('launcher routes', () => {
        const at = (tab, filePath) => dashboardUrl(tab, filePath, { launcher: true, ...here });

        it('is /launcher for Apps, and for no tab', () => {
            expect(at('apps')).toBe('/launcher?x=1');
            expect(at(undefined)).toBe('/launcher?x=1');
        });

        it('is /launcher/<tab> for the others', () => {
            expect(at('home')).toBe('/launcher/home?x=1');
            expect(at('security')).toBe('/launcher/security?x=1');
        });

        it('carries a folder of Files in the path, each part encoded', () => {
            expect(at('files', '/alice/My Docs')).toBe('/launcher/files/alice/My%20Docs?x=1');
            expect(at('files', null)).toBe('/launcher/files?x=1');
        });
    });

    describe("Puter's hash routes", () => {
        it('keeps the page and names the tab in the hash', () => {
            expect(dashboardUrl('home', null, { launcher: false, ...here })).toBe('/dashboard?x=1#home');
            expect(dashboardUrl('apps', null, { launcher: false, ...here })).toBe('/dashboard?x=1#apps');
            expect(dashboardUrl('files', '/alice/Docs', { launcher: false, ...here })).toBe('/dashboard?x=1#files');
        });
    });
});

describe('parseDashboardRoute', () => {
    const route = (pathname, hash = '') => parseDashboardRoute({ pathname, hash });

    it('is Apps for the bare dashboard', () => {
        expect(route('/')).toEqual({ tab: 'apps', path: null });
        expect(route('/launcher')).toEqual({ tab: 'apps', path: null });
        expect(route('/launcher/')).toEqual({ tab: 'apps', path: null });
        expect(route('/dashboard')).toEqual({ tab: 'apps', path: null });
    });

    it('reads the tab from /launcher/<tab>', () => {
        expect(route('/launcher/home')).toEqual({ tab: 'home', path: null });
        expect(route('/launcher/files/alice/My%20Docs')).toEqual({ tab: 'files', path: '/alice/My Docs' });
    });

    it("still reads Puter's hash, on any of its pages", () => {
        expect(route('/', '#usage')).toEqual({ tab: 'usage', path: null });
        expect(route('/dashboard', '#files/alice/Docs')).toEqual({ tab: 'files', path: '/alice/Docs' });
        expect(route('/launcher', '#home')).toEqual({ tab: 'home', path: null });
    });

    it('keeps a malformed escape as it is instead of failing', () => {
        expect(route('/', '#100%')).toEqual({ tab: '100%', path: null });
        expect(route('/launcher/files/100%')).toEqual({ tab: 'files', path: '/100%' });
    });

    it('reads built-in app routes for Account and Files', () => {
        expect(route('/apps/account')).toEqual({ tab: 'home', path: null });
        expect(route('/apps/account/usage')).toEqual({ tab: 'usage', path: null });
        expect(route('/apps/account/profile')).toEqual({ tab: 'account', path: null });
        expect(route('/apps/account/security')).toEqual({ tab: 'security', path: null });
        expect(route('/apps/files')).toEqual({ tab: 'files', path: null });
        expect(route('/apps/files/alice/My%20Docs')).toEqual({ tab: 'files', path: '/alice/My Docs' });
    });
});

describe('launcherUrl & path helpers', () => {
    it('maps built-in apps to /apps/... and Apps to /launcher', () => {
        expect(launcherUrl('apps')).toBe('/launcher');
        expect(launcherUrl('home')).toBe('/apps/account');
        expect(launcherUrl('usage')).toBe('/apps/account/usage');
        expect(launcherUrl('account')).toBe('/apps/account/profile');
        expect(launcherUrl('security')).toBe('/apps/account/security');
        expect(launcherUrl('files')).toBe('/apps/files');
        expect(launcherUrl('files', '/alice/My Docs')).toBe('/apps/files/alice/My%20Docs');
    });

    it('identifies built-in app sections and launcher paths', () => {
        expect(builtinAppOfSection('home')).toBe('account');
        expect(builtinAppOfSection('files')).toBe('files');
        expect(builtinAppOfSection('apps')).toBeNull();
        expect(isLauncherPath('/launcher')).toBe(true);
        expect(isLauncherPath('/apps/account')).toBe(true);
    });
});
