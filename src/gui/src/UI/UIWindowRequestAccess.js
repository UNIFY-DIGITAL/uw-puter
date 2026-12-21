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

import UIWindow from './UIWindow.js';
import UIAlert from './UIAlert.js';
import UIWindowShare from './UIWindowShare.js';
import { access_request_url, request_access } from '../helpers/accessRequest.js';
import { parse_shared_path } from '../helpers/sharePaths.js';

/**
 * "You need access": a share link named an item this account cannot open.
 * Where the server takes requests, it offers to ask the owner, with a note.
 * Modified by Unify Works (see MODIFICATIONS.md).
 *
 * @param {{ shared_path?: string, uid?: string }} options The link's
 * `/<owner>/<uid>/<name>`, or the bare uid an app's `?file=` link names: that
 * link carries no name, and the window gives none.
 */
export default async function UIWindowRequestAccess ({ shared_path, uid }) {
    const target = uid ? { uid, segments: [] } : parse_shared_path(shared_path);
    if ( ! target ) {
        await UIAlert({ message: i18n('error_user_or_path_not_found'), type: 'error' });
        return;
    }
    const name = target.segments[target.segments.length - 1];
    // Without a name the strings say "this file" instead of quoting one.
    const text = (key) => (name ? i18n(key, [name]) : i18n(`${key}_unnamed`));
    const can_ask = !! access_request_url() && ! window.user?.is_temp;

    let h = '<div class="request-access-dialog" style="padding: 20px 22px;">';
    h += `<h2 style="margin:0 0 8px;font-size:18px;">${i18n('request_access_title')}</h2>`;
    h += `<p class="request-access-text" style="margin:0 0 14px;line-height:1.45;">${
        text(can_ask ? 'request_access_text' : 'request_access_text_no_request')}</p>`;
    if ( can_ask ) {
        h += `<label for="request-access-note" style="display:block;margin-bottom:4px;">${i18n('request_access_note_label')}</label>`;
        h += `<textarea id="request-access-note" class="request-access-note" maxlength="1000" rows="3"
                  style="width:100%;box-sizing:border-box;resize:vertical;"
                  placeholder="${html_encode(i18n('request_access_note_placeholder', [], false))}"></textarea>`;
        h += '<div class="form-error-msg" style="margin-top:10px;"></div>';
        h += `<button class="request-access-btn button button-primary button-block button-normal" style="margin-top:14px;">${
            i18n('request_access_button')}</button>`;
    }
    h += `<p class="request-access-who" style="margin:14px 0 0;font-size:12px;color:#6b7280;">${
        i18n('request_access_signed_in_as', [window.user?.username ?? ''])}</p>`;
    h += '</div>';

    const el_window = await UIWindow({
        title: i18n('request_access_title', [], false),
        app: 'request-access',
        icon: window.icons['share-outline.svg'],
        uid: null,
        is_dir: false,
        body_content: h,
        has_head: true,
        selectable_body: false,
        draggable_body: false,
        allow_context_menu: false,
        is_resizable: false,
        is_droppable: false,
        init_center: true,
        allow_native_ctxmenu: false,
        allow_user_select: false,
        width: 420,
        height: 'auto',
        dominant: true,
        show_in_taskbar: false,
        onAppend: (this_window) => $(this_window).find('.request-access-note').get(0)?.focus({ preventScroll: true }),
        window_class: 'window-request-access',
        window_css: { height: 'initial' },
        body_css: { width: 'initial', padding: '0', 'background-color': 'rgb(245 247 249)' },
    });
    if ( ! can_ask ) return;

    const $btn = $(el_window).find('.request-access-btn');
    const $note = $(el_window).find('.request-access-note');
    const $error = $(el_window).find('.form-error-msg');
    $btn.on('click', async () => {
        $btn.prop('disabled', true);
        $error.hide();
        try {
            await request_access({ uid: target.uid, note: String($note.val() ?? '') });
            $(el_window).find('.request-access-dialog').html(
                `<h2 style="margin:0 0 8px;font-size:18px;">${i18n('request_access_sent_title')}</h2>` +
                `<p style="margin:0;line-height:1.45;">${text('request_access_sent_text')}</p>`,
            );
        } catch ( e ) {
            $error.html(html_encode(e.message)).show();
            $btn.prop('disabled', false);
        }
    });
}

/**
 * The owner's answer to a request: the item's Share dialog with the person
 * who asked filled in. Only the owner's own item opens; anything else says it
 * cannot be found, as an item one cannot see does.
 *
 * @param {{ uid: string, username: string, mode?: 'write' }} request
 */
export async function open_share_request ({ uid, username, mode }) {
    let stat = null;
    try {
        stat = await puter.fs.stat({ uid, consistency: 'eventual' });
    } catch {
        stat = null;
    }
    const mine = stat?.path && stat.path.split('/')[1] === window.user?.username;
    if ( ! mine ) {
        await UIAlert({ message: i18n('error_user_or_path_not_found'), type: 'error' });
        return;
    }
    await UIWindowShare({ path: stat.path, name: stat.name, uid: stat.uid, recipient: username, recipient_mode: mode });
}
