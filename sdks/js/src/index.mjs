/**
 * Official zero-dependency client for the FlagForge Evaluation Engine (Laravel Rust).
 * Never throws on transient network failures or HTTP 429 throttling — always returns
 * a deterministic fallback result so caller request paths stay resilient.
 */
export class FlagForgeClient {
    constructor(options) {
        if (!options || !options.baseUrl || !options.apiKey) {
            throw new Error('FlagForgeClient requires both baseUrl and apiKey.');
        }

        this.baseUrl = String(options.baseUrl).replace(/\/+$/, '');
        this.apiKey = String(options.apiKey);
        this.timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 1500;
        this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    }

    async evaluate(flagKey, context, fallback = { variation: 'false', enabled: false }) {
        const payload = {
            flag_key: flagKey,
            user_id: context.userId,
            tenant_id: context.tenantId,
            plan: context.plan ?? 'free',
            attributes: context.attributes ?? {},
        };

        try {
            const resp = await this.#post('/api/v1/evaluate', payload);
            const data = await resp.json().catch(() => ({}));

            if (resp.status === 429) {
                return {
                    flagKey,
                    variation: fallback.variation,
                    enabled: fallback.enabled,
                    reason: data.error ?? 'quota_exceeded',
                    snapshotVersion: Number(resp.headers.get('x-snapshot-version') ?? 0),
                    cacheLayer: resp.headers.get('x-cache-layer') ?? 'unknown',
                    throttled: true,
                    fallbackUsed: true,
                    retryAfterSeconds: Number(resp.headers.get('retry-after') ?? 0),
                    quota: data.quota ?? null,
                };
            }

            if (!resp.ok) {
                return this.#fallbackResult(flagKey, fallback, `http_${resp.status}`);
            }

            return {
                flagKey: data.flag_key ?? flagKey,
                variation: String(data.variation ?? fallback.variation),
                enabled: Boolean(data.enabled),
                reason: String(data.reason ?? 'evaluated'),
                matchedRule: data.matched_rule ?? null,
                bucket: typeof data.bucket === 'number' ? data.bucket : null,
                snapshotVersion: Number(data.snapshot_version ?? 0),
                cacheLayer: data.cache_layer ?? resp.headers.get('x-cache-layer') ?? 'unknown',
                throttled: false,
                fallbackUsed: false,
                retryAfterSeconds: 0,
                quota: data.quota ?? null,
            };
        } catch {
            return this.#fallbackResult(flagKey, fallback, 'engine_unreachable');
        }
    }

    async evaluateBatch(flagKeys, context, fallbacks = {}) {
        const payload = {
            flag_keys: flagKeys,
            user_id: context.userId,
            tenant_id: context.tenantId,
            plan: context.plan ?? 'free',
            attributes: context.attributes ?? {},
        };

        try {
            const resp = await this.#post('/api/v1/evaluate/batch', payload);
            const data = await resp.json().catch(() => ({}));

            if (!resp.ok) {
                const results = {};
                for (const key of flagKeys) {
                    const fb = fallbacks[key] ?? { variation: 'false', enabled: false };
                    results[key] = this.#fallbackResult(
                        key,
                        fb,
                        resp.status === 429 ? 'quota_exceeded' : `http_${resp.status}`,
                        resp.status === 429,
                    );
                }
                return {
                    snapshotVersion: Number(resp.headers.get('x-snapshot-version') ?? 0),
                    cacheLayer: resp.headers.get('x-cache-layer') ?? 'unknown',
                    throttled: resp.status === 429,
                    fallbackUsed: true,
                    results,
                };
            }

            return {
                snapshotVersion: Number(data.snapshot_version ?? 0),
                cacheLayer: data.cache_layer ?? resp.headers.get('x-cache-layer') ?? 'unknown',
                throttled: false,
                fallbackUsed: false,
                results: data.results ?? {},
            };
        } catch {
            const results = {};
            for (const key of flagKeys) {
                const fb = fallbacks[key] ?? { variation: 'false', enabled: false };
                results[key] = this.#fallbackResult(key, fb, 'engine_unreachable');
            }
            return {
                snapshotVersion: 0,
                cacheLayer: 'none',
                throttled: false,
                fallbackUsed: true,
                results,
            };
        }
    }

    async reportError(flagKey, variation, context) {
        try {
            const resp = await this.#post('/api/v1/telemetry/error', {
                flag_key: flagKey,
                variation,
                tenant_id: context.tenantId,
                plan: context.plan ?? 'free',
            });
            return resp.ok;
        } catch {
            return false;
        }
    }

    async #post(path, body) {
        return this.fetchImpl(`${this.baseUrl}${path}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-API-Key': this.apiKey,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(this.timeoutMs),
        });
    }

    #fallbackResult(flagKey, fallback, reason, throttled = false) {
        return {
            flagKey,
            variation: fallback.variation,
            enabled: fallback.enabled,
            reason,
            matchedRule: null,
            bucket: null,
            snapshotVersion: 0,
            cacheLayer: 'none',
            throttled,
            fallbackUsed: true,
            retryAfterSeconds: 0,
            quota: null,
        };
    }
}
