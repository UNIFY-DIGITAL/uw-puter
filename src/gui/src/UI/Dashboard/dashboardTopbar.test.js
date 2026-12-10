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
import { appsButtonInTopbar, barShown, notificationsPanelPosition, topbarEnabled, topbarTabsShown, userMenuPosition } from './dashboardTopbar.js';

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

describe('topbarEnabled', () => {
    it('is on only when gui_params.dashboard_topbar is true', () => {
        expect(topbarEnabled({ dashboard_topbar: true })).toBe(true);
    });

    it("keeps Puter's sidebar otherwise", () => {
        expect(topbarEnabled(undefined)).toBe(false);
        expect(topbarEnabled({})).toBe(false);
        expect(topbarEnabled({ dashboard_topbar: false })).toBe(false);
        expect(topbarEnabled({ dashboard_topbar: 'true' })).toBe(false);
        expect(topbarEnabled({ dashboard_topbar: 1 })).toBe(false);
    });
});

describe('userMenuPosition', () => {
    const btn = rect(1100, 10, 160, 36);

    it("sidebar: opens upward from the button's left edge, as Puter does", () => {
        expect(userMenuPosition(btn, null)).toEqual({ top: 2, left: 1100 });
    });

    it('topbar: drops down below the bar, right edges aligned with the button', () => {
        expect(userMenuPosition(btn, 56)).toEqual({ top: 62, right: 1260 });
    });
});

describe('notificationsPanelPosition', () => {
    const viewport = { width: 1280, height: 800 };
    const limits = { minHeight: 240, maxHeight: 600 };

    describe("sidebar (Puter's)", () => {
        it('opens to the right of the bell, bottom-aligned with it', () => {
            const bell = rect(12, 700, 226, 40);
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport, ...limits, topbarBottom: null }))
                .toEqual({ left: '248px', top: '', bottom: '60px', right: '', maxHeight: '600px' });
        });

        it('stays inside the window when there is no room on the right', () => {
            const bell = rect(1000, 700, 226, 40);
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport, ...limits, topbarBottom: null }).left)
                .toBe('890px');
        });

        it('is no taller than the room above the bell', () => {
            const bell = rect(12, 300, 226, 40);
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport, ...limits, topbarBottom: null }).maxHeight)
                .toBe('330px');
        });
    });

    describe('topbar', () => {
        it('drops down below the bar, right edges aligned with the bell', () => {
            const bell = rect(1050, 10, 36, 36);
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport, ...limits, topbarBottom: 56 }))
                .toEqual({ left: '', top: '62px', bottom: '', right: '194px', maxHeight: '600px' });
        });

        it('keeps a gap from the right edge of the window', () => {
            const bell = rect(1250, 10, 36, 36);
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport, ...limits, topbarBottom: 56 }).right)
                .toBe('10px');
        });

        it('is no taller than the room below the bell, and never under the minimum', () => {
            const bell = rect(1050, 10, 36, 36);
            const short = { width: 1280, height: 400 };
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport: short, ...limits, topbarBottom: 56 }).maxHeight)
                .toBe('328px');
            const tiny = { width: 1280, height: 200 };
            expect(notificationsPanelPosition({ rect: bell, panelWidth: 380, viewport: tiny, ...limits, topbarBottom: 56 }).maxHeight)
                .toBe('240px');
        });
    });
});

describe('appsButtonInTopbar', () => {
    it('sits in the topbar when there is one and no app window covers it', () => {
        expect(appsButtonInTopbar({ topbar: true, appWindowShown: false })).toBe(true);
    });

    it('floats over an app window, which covers the topbar', () => {
        expect(appsButtonInTopbar({ topbar: true, appWindowShown: true })).toBe(false);
    });

    it('floats without a topbar', () => {
        expect(appsButtonInTopbar({ topbar: false, appWindowShown: false })).toBe(false);
    });
});

describe('topbarTabsShown', () => {
    it("shows the dashboard's tabs in the bar, but not with the launcher apps, which have their own menus", () => {
        expect(topbarTabsShown({ dashboard_topbar: true })).toBe(true);
        expect(topbarTabsShown({ dashboard_topbar: true, launcher_apps: true })).toBe(false);
        expect(topbarTabsShown(undefined)).toBe(true);
    });
});

describe('barShown', () => {
    it('shows the bar on wide screens, and on phones too when it has no tabs', () => {
        expect(barShown({ topbar: true, bare: false, wide: true })).toBe(true);
        expect(barShown({ topbar: true, bare: false, wide: false })).toBe(false);
        expect(barShown({ topbar: true, bare: true, wide: false })).toBe(true);
    });

    it('never without the top bar', () => {
        expect(barShown({ topbar: false, bare: true, wide: true })).toBe(false);
    });
});
