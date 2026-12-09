# Modifications

This software is a modified version of Puter software and is not endorsed by
Puter Technologies Inc.

This file lists how this repository (UNIFY-DIGITAL/uw-puter, branch
`unify/main`) differs from Puter (HeyPuter/puter, release `26.11`), as the
AGPL-3.0 (section 5a) asks. Comparing `26.11...unify/main` shows the exact
changes. Puter's files we changed say "Modified by Unify Works" under their
copyright line; files we added carry a "Unify Works modification" note.

Every change keeps Puter's behaviour unless its setting is given, except the
fixes marked *fix*, which apply to everyone.

| Date | Change | Where | Setting |
| --- | --- | --- | --- |
| 2026-11-27 | Homepage: a brand logo as the tab icon; the server's own domain in link previews; the default wallpaper is preloaded from Puter's CDN only when it is the wallpaper in use | `src/backend/services/homepage/PuterHomepageService.ts` | `gui_params.brand_logo_url`, `gui_params.brand_wallpaper_url` |
| 2026-11-27 | Homepage: the page's author is the server's company | `src/backend/controllers/homepage/HomepageController.ts` | `gui_params.company`, `gui_params.brand_name` |
| 2026-11-27 | *fix* Sign-up asks for the confirmation code the window that follows expects, not a link | `src/gui/src/UI/UIWindowSignup.js`, `UIWindowSaveAccount.js`, `initgui.js` | – |
| 2026-11-27 | Sign-ups through Google, Microsoft or Apple are named after their email address (jane.doe@ -> jane_doe), not a random name | `src/backend/util/username.ts`, `src/backend/services/auth/OIDCService.ts` | – |
| 2026-11-27 | Email confirmation codes expire | `src/backend/util/emailCodes.ts`, `src/backend/clients/email/EmailClient.ts`, `src/backend/controllers/auth/AuthController.ts` | `email_code_minutes` (unset or 0: never, as Puter) |
| 2026-11-27 | The server's emails carry its brand, support address and links, and its own wording per template | `src/backend/clients/email/branding.ts`, `EmailClient.ts` | `gui_params.brand_name`, `support_email`, `email_templates` |
| 2026-11-27 | An app marked as the preferred opener opens its file types first; listed built-in apps are never offered | `src/backend/services/apps/SuggestedAppsService.ts` | app `metadata.preferred_opener`, `hidden_builtin_apps` |
| 2026-11-27 | *fix* Gemini gets a turn's tool calls back in the order it made them (its thought signature rides on the first) | `src/backend/drivers/ai-chat/providers/gemini/GeminiChatProvider.ts` | – |
| 2026-11-27 | *fix* Tool-call arguments an app sends back are read as an object, not encoded twice (Gemini refuses that) | `src/backend/drivers/ai-chat/utils/Messages.js` | – |
| 2026-11-27 | A server can decide who may create or change websites and apps: the `publish.validate` event, which an extension may refuse | `src/backend/util/publishGate.ts`, `src/backend/drivers/subdomain/SubdomainDriver.ts`, `src/backend/drivers/apps/AppDriver.js` | – (no listener: everyone may, as in Puter) |
| 2026-11-27 | Puter's logos replaced by Unify Works' (desktop logo, favicons and app icons, the SDK's sign-in dialog), as Puter's trademark policy asks of modified versions; the README describes Unify Works | `src/gui/src/icons/logo*.svg`, `src/gui/src/images/logo.png`, `src/gui/src/favicons/`, `src/gui/src/favicon.ico`, `src/puter-js/src/modules/PuterDialog.js`, `README.md` | – |
| 2026-11-27 | An admin interface for the operator's own services: manage people and apps (`/admin-api/...`, a secret header), and answer some of Puter's questions through a configured address (who may publish, which apps the app grid offers, which addresses may sign up; notices of new sign-ups). Off unless its secret is set | `extensions/serverAdmin.ts`, `src/backend/clients/event/types.ts` | `server_admin.secret`, `server_admin.hooks_url` |
| 2026-11-27 | *fix* The desktop page tells its SDK this server's addresses before the SDK loads, so it never contacts puter.com | `src/backend/services/homepage/PuterHomepageService.ts` | – |
| 2026-11-27 | "Deploy as app" opens the server's developer app (Puter's Dev Center unless named otherwise) | `src/gui/src/helpers/developerApp.js`, `generateFileContextMenu.js`, `UIItem.js`, `UIWindow.js`, `UI/Dashboard/TabApps.js` | `gui_params.developer_app` |
| 2026-11-27 | Desktop branding: Unify Works by default (name, logo, links, support address), never in copyright or licence notices; About and licences in the user menu (licence, the modified-version notice, source link); "Open source on GitHub" | `src/gui/src/extensions/unify-branding.js`, `src/gui/src/i18n/translations/en.js` | `gui_params.brand_name` ("" turns branding off), `source_url`, `website_url`, `support_email`, `terms_url`, `privacy_url`, logos |
| 2026-11-27 | An apps button at the top of every screen, and desktop tiles opening in a new tab (both off unless set; the button reads `<api>/unify/apps`) | `src/gui/src/extensions/unify-apps.js` | `gui_params.unify_app_switcher`, `gui_params.unify_apps_new_tab` |
| 2026-11-27 | *fix* A window whose app never answers "may I close?" closes after 2 seconds | `src/gui/src/extensions/unify-windows.js` | – |
| 2026-11-27 | The settings above, in the configuration's type | `src/backend/types.ts` | – |
| 2026-12-04 | App icons are served by the `/app-icon` endpoint itself, on the API's own origin, instead of redirecting to the icons hosting subdomain; app listings no longer carry a direct icons-subdomain URL (`iconCdnUrl` is always empty). Icons then need no host name, certificate or DNS record of their own | `src/backend/controllers/apps/AppController.js`, `src/backend/services/appIcon/AppIconService.ts`, `src/backend/util/appView.ts`, `extensions/installedApps.ts` | – |
| 2026-12-04 | The private-app sign-in page and the worker sandbox load the SDK from this server, and the sign-in page's wording is product-neutral; the out-of-credits messages carry no billing link | `src/backend/core/http/middleware/privateAppGate.ts`, `puterSite.ts`, `extensions/workerSandbox.ts`, `src/backend/services/metering/enforcement.ts`, `src/backend/drivers/ai-chat/ChatCompletionDriver.ts` | `gui_puterjs_bundle` (unset: Puter's SDK, as before) |
| 2026-12-08 | The dashboard's navigation as a bar across the top instead of the sidebar on wide screens (phones keep the drawer); the user menu and notifications drop down from it, the apps button sits in it, and the logo leads to the launcher's Apps | `src/gui/src/UI/Dashboard/dashboardTopbar.js`, `UIDashboard.js`, `UIDashboardNotifications.js`, `src/gui/src/css/dashboard.css`, `src/gui/src/extensions/unify-apps.js` | `gui_params.dashboard_topbar` |
| 2026-12-08 | The dashboard at `/launcher` (Apps) and `/launcher/<tab>`, the login page at `/login`; a plain `/` leads to one or the other, Puter's addresses (`/`, `/dashboard`, `#tab`) still read | `src/backend/controllers/homepage/HomepageController.ts`, `src/gui/src/helpers/launcherRoutes.js`, `authRedirect.js`, `src/gui/src/initgui.js`, `UI/Dashboard/UIDashboard.js` | `gui_params.launcher_routes` |
| 2026-12-08 | *fix* The desktop never offers a sign-up the server refuses (`disable_user_signup`): no "Create Free Account", and sign-up links open the login form | `src/backend/services/homepage/PuterHomepageService.ts`, `src/gui/src/helpers/signupOffered.js`, `UI/UIWindowLogin.js`, `UIWindowSignup.js`, `UIWindowSessionList.js` | – |
