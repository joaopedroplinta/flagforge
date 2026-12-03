#!/usr/bin/env node
/**
 * Zero-dependency benchmark and concurrency verifier for FlagForge Evaluation Engine (Laravel Rust).
 *
 * Usage:
 *   API_KEY=ff_prod_... node benchmarks/run.mjs
 *
 * Optional env vars:
 *   EVAL_ENGINE_URL (default: http://127.0.0.1:8001)
 *   FLAG_KEY        (default: ai-checkout)
 *   TOTAL_REQUESTS  (default: 1000)
 *   CONCURRENCY     (default: 32)
 *   FREE_RPM        (default: 20)
 */

const baseUrl = (process.env.EVAL_ENGINE_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');
const apiKey = (process.env.API_KEY || '').trim();
const flagKey = process.env.FLAG_KEY || 'ai-checkout';
const totalRequests = Number.parseInt(process.env.TOTAL_REQUESTS || '1000', 10);
const concurrency = Number.parseInt(process.env.CONCURRENCY || '32', 10);
const freeRpm = Number.parseInt(process.env.FREE_RPM || '20', 10);

if (!apiKey) {
    console.error('Error: set API_KEY environment variable (e.g. API_KEY=ff_prod_...)');
    process.exit(1);
}

function percentile(sorted, p) {
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
    return sorted[idx];
}

async function evaluate(body) {
    const start = performance.now();
    const res = await fetch(`${baseUrl}/api/v1/evaluate`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-API-Key': apiKey,
        },
        body: JSON.stringify(body),
    });
    const elapsedMs = performance.now() - start;
    const json = await res.json().catch(() => ({}));
    return {
        status: res.status,
        elapsedMs,
        snapshotVersion: res.headers.get('x-snapshot-version'),
        rpmRemaining: res.headers.get('x-ratelimit-remaining'),
        json,
    };
}

async function runThroughputBenchmark() {
    console.log(`\n[1/2] Throughput Benchmark (${totalRequests} reqs, concurrency=${concurrency}, plan=enterprise)`);

    // Warm up Redis connection pool and snapshot cache
    await evaluate({
        flag_key: flagKey,
        user_id: 'warmup-user',
        tenant_id: 'bench-warmup',
        plan: 'enterprise',
        attributes: { region: 'br' },
    });

    const latencies = [];
    const statusCounts = new Map();
    const variationCounts = new Map();
    let nextIndex = 0;

    const wallStart = performance.now();

    async function worker() {
        while (true) {
            const idx = nextIndex;
            nextIndex += 1;
            if (idx >= totalRequests) return;

            const result = await evaluate({
                flag_key: flagKey,
                user_id: `bench-user-${idx % 100}`,
                tenant_id: `bench-ent-${idx % 10}`,
                plan: 'enterprise',
                attributes: { region: 'br' },
            });

            latencies.push(result.elapsedMs);
            statusCounts.set(result.status, (statusCounts.get(result.status) || 0) + 1);
            if (result.json && typeof result.json.variation === 'string') {
                variationCounts.set(
                    result.json.variation,
                    (variationCounts.get(result.json.variation) || 0) + 1,
                );
            }
        }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    const wallSeconds = (performance.now() - wallStart) / 1000;

    latencies.sort((a, b) => a - b);
    const rps = totalRequests / wallSeconds;

    console.log(`  Wall time:    ${wallSeconds.toFixed(2)} s`);
    console.log(`  Throughput:   ${rps.toFixed(0)} req/s`);
    console.log(`  Latency p50:  ${percentile(latencies, 50).toFixed(2)} ms`);
    console.log(`  Latency p95:  ${percentile(latencies, 95).toFixed(2)} ms`);
    console.log(`  Latency p99:  ${percentile(latencies, 99).toFixed(2)} ms`);
    console.log(`  Status codes: ${JSON.stringify(Object.fromEntries(statusCounts))}`);
    console.log(`  Variations:   ${JSON.stringify(Object.fromEntries(variationCounts))}`);
}

async function runAtomicQuotaBurstTest() {
    const burstSize = freeRpm + 15;
    const tenantId = `burst-free-${Date.now()}`;

    console.log(`\n[2/2] Atomic Redis Lua Quota Burst (${burstSize} parallel reqs for fresh free tenant, limit=${freeRpm} RPM)`);

    const results = await Promise.all(
        Array.from({ length: burstSize }, (_, i) =>
            evaluate({
                flag_key: flagKey,
                user_id: `burst-user-${i}`,
                tenant_id: tenantId,
                plan: 'free',
                attributes: {},
            }),
        ),
    );

    const allowed = results.filter((r) => r.status === 200).length;
    const throttled = results.filter((r) => r.status === 429).length;
    const others = results.length - allowed - throttled;

    console.log(`  Allowed (200):   ${allowed} (expected ${freeRpm})`);
    console.log(`  Throttled (429): ${throttled} (expected ${burstSize - freeRpm})`);
    if (others > 0) {
        console.log(`  Other statuses:  ${others}`);
    }

    if (allowed !== freeRpm || throttled !== burstSize - freeRpm) {
        console.error('  FAIL: atomic quota enforcement mismatch!');
        process.exitCode = 1;
    } else {
        console.log('  PASS: zero race conditions under parallel burst.');
    }
}

async function main() {
    const health = await fetch(`${baseUrl}/api/v1/health`).then((r) => r.json());
    console.log(`Target: ${baseUrl} (${health.framework} / ${health.runtime})`);

    await runThroughputBenchmark();
    await runAtomicQuotaBurstTest();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
