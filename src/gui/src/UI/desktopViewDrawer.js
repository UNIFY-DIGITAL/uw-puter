/**
 * The desktop at /desktop is the Desktop View app: it wears the apps' drawer
 * (the tongue at the top, opening into its name, minimize and close) in place
 * of the desktop's own toolbar. Minimize and close both go back to the
 * launcher in the same tab, as they do for the other apps.
 */

import { attach_dashboard_app_drawer } from './UIWindow.js';
import { DESKTOP_VIEW_APP } from '../helpers/appAccess.js';
import { setTabIdentity } from '../helpers/tabIdentity.js';

/** Whether a path is Desktop View's: the desktop at /desktop, not the one booted at "/" for sign-in popups and app links. */
export const isDesktopViewPage = (pathname) => /^\/desktop(\/|$)/i.test(pathname);

export function attachDesktopViewDrawer () {
    document.body.classList.add('desktop-view');
    const drawer = attach_dashboard_app_drawer(null, {
        app: DESKTOP_VIEW_APP,
        title: i18n('desktop_view', [], false),
        icon: window.icons['app.svg'],
        host: document.body,
        class_name: 'desktop-view-drawer',
        on_minimize: () => window.location.assign('/launcher'),
        // As in the other apps: the app closes and the launcher shows, in this tab.
        on_close: () => window.location.assign('/launcher'),
    });
    // The tab wears the app's name (and, once known, its icon) like any other app's.
    setTabIdentity(i18n('desktop_view', [], false), null);
    // The app's own name and icon, as its tile shows them.
    puter.apps.get(DESKTOP_VIEW_APP, { icon_size: 64 }).then((app) => {
        if ( app?.title ) drawer.querySelector('.dashboard-app-drawer-title').textContent = app.title;
        if ( app?.icon ) drawer.querySelector('.dashboard-app-drawer-icon').src = app.icon;
        setTabIdentity(app?.title, app?.icon);
    }).catch(() => {});
}
