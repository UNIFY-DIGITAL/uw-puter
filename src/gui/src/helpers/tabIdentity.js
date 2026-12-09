/**
 * The browser tab's name and icon for a part of the launcher that is an app
 * of its own (Account, Files, Desktop View), as Puter gives the apps it opens
 * at /app/<name>. restoreTabIdentity() puts the page's own back.
 */

let saved = null; // the page's own title and icon links, while an app holds the tab
let el_icon = null;

export function setTabIdentity (title, icon) {
    saved ??= { title: window.dashboard_base_title ?? document.title, links: Array.from(document.head.querySelectorAll('link[rel~="icon"]')) };
    if ( icon ) {
        if ( ! el_icon ) {
            // Detached rather than rewritten: they carry sizes and types that
            // would misdescribe the app's icon.
            for ( const link of saved.links ) link.remove();
            el_icon = document.createElement('link');
            el_icon.rel = 'icon';
            document.head.append(el_icon);
        }
        if ( el_icon.getAttribute('href') !== icon ) el_icon.setAttribute('href', icon);
    }
    if ( title ) document.title = title;
}

export function restoreTabIdentity () {
    if ( ! saved ) return;
    el_icon?.remove();
    el_icon = null;
    for ( const link of saved.links ) document.head.append(link);
    document.title = saved.title;
    saved = null;
}
