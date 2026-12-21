/* Unify Works modification (see MODIFICATIONS.md): tests of where local workers answer (workerHost.ts). */

import { describe, expect, it } from 'vitest';
import type { IConfig } from '../../types';
import {
    localWorkerDomain,
    localWorkerNameFromHost,
    localWorkerUrl,
    workerPublicUrl,
} from './workerHost';

const config = (over: Record<string, unknown>) => over as unknown as IConfig;

describe('local worker host', () => {
    it('keeps the development zone and address without workers.domain', () => {
        const c = config({ workers: { localServer: true }, port: 4100 });
        expect(localWorkerDomain(c)).toBe('workers.puter.localhost');
        expect(localWorkerUrl(c, 'demo')).toBe(
            'http://demo.workers.puter.localhost:4100',
        );
        expect(localWorkerNameFromHost(c, 'demo.workers.puter.localhost')).toBe(
            'demo',
        );
    });

    it('answers on workers.domain the way browsers reach the server', () => {
        const http = config({
            workers: { localServer: true, domain: ' Workers.Example.localhost. ' },
            protocol: 'http',
            pub_port: 80,
            port: 4100,
        });
        expect(localWorkerDomain(http)).toBe('workers.example.localhost');
        expect(workerPublicUrl(http, 'room')).toBe(
            'http://room.workers.example.localhost',
        );
        const https = config({
            workers: { localServer: true, domain: 'workers.example.com' },
            protocol: 'https',
            pub_port: 8443,
        });
        expect(workerPublicUrl(https, 'room')).toBe(
            'https://room.workers.example.com:8443',
        );
    });

    it('finds the worker name only inside the zone', () => {
        const c = config({ workers: { localServer: true, domain: 'workers.example.com' } });
        expect(localWorkerNameFromHost(c, 'room.workers.example.com')).toBe('room');
        expect(localWorkerNameFromHost(c, 'workers.example.com')).toBeNull();
        expect(localWorkerNameFromHost(c, 'evil-workers.example.com')).toBeNull();
        expect(localWorkerNameFromHost(c, 'room.workers.puter.localhost')).toBeNull();
    });

    it('falls back to the default zone for a malformed domain', () => {
        const c = config({ workers: { localServer: true, domain: 'bad/zone' } });
        expect(localWorkerDomain(c)).toBe('workers.puter.localhost');
    });

    it('points to Cloudflare when workers are not run here', () => {
        expect(workerPublicUrl(config({ workers: {} }), 'room')).toBe(
            'https://room.puter.work',
        );
    });
});
