import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { extension } from '../src/backend/extensions.ts';
import { handleWorkerSandboxPage } from './workerSandbox.ts';

interface CapturedResponse {
    contentType: string | undefined;
    body: string | undefined;
}

const makeRes = () => {
    const captured: CapturedResponse = {
        contentType: undefined,
        body: undefined,
    };
    const res = {
        type: vi.fn((mime: string) => {
            captured.contentType = mime;
            return res;
        }),
        send: vi.fn((value: string) => {
            captured.body = value;
            return res;
        }),
    };
    return { res: res as unknown as Response, captured };
};

describe('workerSandbox extension — handleWorkerSandboxPage', () => {
    it('sends the playground HTML page with text/html content type', () => {
        const { res, captured } = makeRes();

        handleWorkerSandboxPage({} as Request, res);

        expect(captured.contentType).toBe('html');
        expect(typeof captured.body).toBe('string');
        expect(captured.body).toContain('<!doctype html>');
        expect(captured.body).toContain('Puter Worker Sandbox Playground');
        // The page is meant to load the public puter SDK
        expect(captured.body).toContain('https://js.puter.com/v2/');
    });

    it("loads the SDK from this server's own address when it has one", () => {
        const previous = extension.config.gui_puterjs_bundle;
        extension.config.gui_puterjs_bundle = 'https://js.example.org/v2/';
        try {
            const { res, captured } = makeRes();
            handleWorkerSandboxPage({} as Request, res);
            expect(captured.body).toContain(
                '<script src="https://js.example.org/v2/"></script>',
            );
            expect(captured.body).not.toContain('js.puter.com');
        } finally {
            extension.config.gui_puterjs_bundle = previous;
        }
    });
});
