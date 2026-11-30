import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { developerAppName } from './developerApp.js';

describe('developerAppName', () => {
    let hadWindow;
    beforeEach(() => {
        hadWindow = 'window' in globalThis;
        globalThis.window ??= {};
    });
    afterEach(() => {
        if ( hadWindow ) delete globalThis.window.gui_params;
        else delete globalThis.window;
    });

    it("is Puter's Dev Center unless the server names another", () => {
        globalThis.window.gui_params = {};
        expect(developerAppName()).toBe('dev-center');
        globalThis.window.gui_params = { developer_app: 'central' };
        expect(developerAppName()).toBe('central');
    });
});
