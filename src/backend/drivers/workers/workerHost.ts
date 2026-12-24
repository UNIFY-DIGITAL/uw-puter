/* Unify Works modification (see MODIFICATIONS.md): where workers answer when this server runs them itself (config.workers.localServer), on a domain of its own (config.workers.domain) instead of the fixed workers.puter.localhost. */

import type { IConfig } from '../../types';

/** The zone local workers answer on when `workers.domain` is not set. */
export const DEFAULT_LOCAL_WORKER_DOMAIN = 'workers.puter.localhost';

type WorkerHostConfig = Pick<
    IConfig,
    'workers' | 'protocol' | 'pub_port' | 'port'
>;

/**
 * The zone local workers answer on: `<name>.<zone>`. `workers.domain` (e.g.
 * `workers.example.com`), else `workers.puter.localhost`.
 */
export function localWorkerDomain(config: Pick<IConfig, 'workers'>): string {
    const domain = config.workers?.domain;
    const cleaned =
        typeof domain === 'string'
            ? domain
                  .trim()
                  .toLowerCase()
                  .replace(/^\.+|\.+$/g, '')
            : '';
    return /^[a-z0-9.-]+$/.test(cleaned)
        ? cleaned
        : DEFAULT_LOCAL_WORKER_DOMAIN;
}

/** `<name>.<zone>` → `name`; null for the bare zone or a host outside it. */
export function localWorkerNameFromHost(
    config: Pick<IConfig, 'workers'>,
    host: string,
): string | null {
    const zone = localWorkerDomain(config);
    if (host === zone || !host.endsWith(`.${zone}`)) return null;
    return host.slice(0, host.length - zone.length - 1).split('.')[0] || null;
}

/**
 * A local worker's address. With `workers.domain` it is reached the way
 * browsers reach this server (`protocol`, `pub_port`, through its proxy);
 * without, Puter's own development address on its listening port.
 */
export function localWorkerUrl(
    config: WorkerHostConfig,
    workerName: string,
): string {
    if (
        typeof config.workers?.domain !== 'string' ||
        !config.workers.domain.trim()
    ) {
        const port = config.port ? `:${config.port}` : '';
        return `http://${workerName}.${DEFAULT_LOCAL_WORKER_DOMAIN}${port}`;
    }
    const protocol = config.protocol === 'http' ? 'http' : 'https';
    const standard = protocol === 'http' ? 80 : 443;
    const pubPort = Number(config.pub_port);
    const port = pubPort && pubPort !== standard ? `:${pubPort}` : '';
    return `${protocol}://${workerName}.${localWorkerDomain(config)}${port}`;
}

/**
 * Where a worker answers: on this server when it runs workers itself, else
 * Cloudflare's `puter.work`.
 */
export function workerPublicUrl(
    config: WorkerHostConfig,
    workerName: string,
): string {
    return config.workers?.localServer
        ? localWorkerUrl(config, workerName)
        : `https://${workerName}.puter.work`;
}
