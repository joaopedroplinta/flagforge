import assert from 'node:assert/strict';
import test from 'node:test';

import { FlagForgeClient } from '../src/index.mjs';

test('evaluate returns live decision and cache layer on HTTP 200', async () => {
    const client = new FlagForgeClient({
        baseUrl: 'http://127.0.0.1:8001',
        apiKey: 'ff_prod_testkey',
        fetchImpl: async () =>
            new Response(
                JSON.stringify({
                    flag_key: 'ai-checkout',
                    variation: 'true',
                    enabled: true,
                    reason: 'rollout_match',
                    bucket: 12,
                    snapshot_version: 54,
                    cache_layer: 'l1',
                    quota: { allowed: true, rpm_remaining: 299 },
                }),
                {
                    status: 200,
                    headers: {
                        'content-type': 'application/json',
                        'x-cache-layer': 'l1',
                        'x-snapshot-version': '54',
                    },
                },
            ),
    });

    const res = await client.evaluate('ai-checkout', {
        userId: 'u-1',
        tenantId: 't-1',
        plan: 'pro',
    });

    assert.equal(res.enabled, true);
    assert.equal(res.variation, 'true');
    assert.equal(res.cacheLayer, 'l1');
    assert.equal(res.snapshotVersion, 54);
    assert.equal(res.fallbackUsed, false);
    assert.equal(res.throttled, false);
});

test('evaluate returns safe fallback on HTTP 429 throttle', async () => {
    const client = new FlagForgeClient({
        baseUrl: 'http://127.0.0.1:8001',
        apiKey: 'ff_prod_testkey',
        fetchImpl: async () =>
            new Response(JSON.stringify({ error: 'rate_limit_exceeded' }), {
                status: 429,
                headers: {
                    'content-type': 'application/json',
                    'retry-after': '42',
                    'x-snapshot-version': '54',
                },
            }),
    });

    const res = await client.evaluate(
        'ai-checkout',
        { userId: 'u-1', tenantId: 't-1', plan: 'free' },
        { variation: 'control', enabled: false },
    );

    assert.equal(res.throttled, true);
    assert.equal(res.fallbackUsed, true);
    assert.equal(res.variation, 'control');
    assert.equal(res.retryAfterSeconds, 42);
});

test('evaluate never throws when engine is unreachable', async () => {
    const client = new FlagForgeClient({
        baseUrl: 'http://127.0.0.1:8001',
        apiKey: 'ff_prod_testkey',
        fetchImpl: async () => {
            throw new TypeError('fetch failed');
        },
    });

    const res = await client.evaluate(
        'ai-checkout',
        { userId: 'u-1', tenantId: 't-1' },
        { variation: 'safe-default', enabled: false },
    );

    assert.equal(res.fallbackUsed, true);
    assert.equal(res.reason, 'engine_unreachable');
    assert.equal(res.variation, 'safe-default');
});

test('evaluateBatch and reportError work cleanly', async () => {
    let calls = 0;
    const client = new FlagForgeClient({
        baseUrl: 'http://127.0.0.1:8001',
        apiKey: 'ff_prod_testkey',
        fetchImpl: async (url) => {
            calls += 1;
            if (String(url).endsWith('/evaluate/batch')) {
                return new Response(
                    JSON.stringify({
                        snapshot_version: 55,
                        cache_layer: 'l1',
                        results: { 'ai-checkout': { enabled: true, variation: 'true' } },
                    }),
                    { status: 200, headers: { 'content-type': 'application/json' } },
                );
            }
            return new Response(JSON.stringify({ accepted: true }), { status: 202 });
        },
    });

    const batch = await client.evaluateBatch(['ai-checkout'], {
        userId: 'u-1',
        tenantId: 't-1',
    });
    assert.equal(batch.fallbackUsed, false);
    assert.equal(batch.snapshotVersion, 55);

    const reported = await client.reportError('ai-checkout', 'true', {
        tenantId: 't-1',
        plan: 'pro',
    });
    assert.equal(reported, true);
    assert.equal(calls, 2);
});
