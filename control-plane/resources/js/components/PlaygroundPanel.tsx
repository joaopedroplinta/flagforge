import { Check, Copy, Eye, EyeSlash, Lightning, Play, Repeat } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type { FeatureFlag } from '@/types/flagforge';

interface Props {
    flags: FeatureFlag[];
    initialApiKey: string;
    evalEngineUrl: string;
}

interface EvalTrace {
    id: number;
    status: number;
    latencyMs: number;
    variation: string;
    reason: string;
    rpmRemaining: string;
    quotaUsed: string;
    snapshotVersion: string;
    cacheLayer: string;
    rawBody: unknown;
}

function readCsrfCookie(): string {
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1]) : '';
}

export function PlaygroundPanel({ flags, initialApiKey, evalEngineUrl }: Props) {
    const { t, ts } = useLocale();
    const [apiKey, setApiKey] = useState(initialApiKey);
    const [flagKey, setFlagKey] = useState(flags[0]?.key ?? 'ai-checkout');
    const [userId, setUserId] = useState('user-42');
    const [tenantId, setTenantId] = useState('tenant-acme');
    const [plan, setPlan] = useState('free');
    const [attrKey, setAttrKey] = useState('region');
    const [attrValue, setAttrValue] = useState('br');

    const [running, setRunning] = useState(false);
    const [showApiKey, setShowApiKey] = useState(false);
    const [snippetTab, setSnippetTab] = useState<'curl' | 'sdk'>('curl');
    const [traces, setTraces] = useState<EvalTrace[]>([]);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [copiedCurl, setCopiedCurl] = useState(false);

    useEffect(() => {
        if (initialApiKey) {
            setApiKey(initialApiKey);
        }
    }, [initialApiKey]);

    useEffect(() => {
        if (flags.length > 0 && !flags.some((f) => f.key === flagKey)) {
            setFlagKey(flags[0].key);
        }
    }, [flags, flagKey]);

    const runSingle = async (seqId: number): Promise<EvalTrace | null> => {
        const attributes: Record<string, string> = {};
        if (attrKey.trim() && attrValue.trim()) {
            attributes[attrKey.trim()] = attrValue.trim();
        }

        const resp = await fetch('/playground/evaluate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-XSRF-TOKEN': readCsrfCookie(),
            },
            body: JSON.stringify({
                api_key: apiKey.trim(),
                flag_key: flagKey,
                user_id: userId,
                tenant_id: tenantId,
                plan,
                attributes,
            }),
        });

        const data = await resp.json();
        if (!data.reachable && data.error) {
            setErrorMessage(data.error);
            return null;
        }
        if (resp.status >= 400 && data.message) {
            setErrorMessage(data.message);
            return null;
        }

        const body = data.body ?? {};
        return {
            id: seqId,
            status: data.status,
            latencyMs: data.latency_ms ?? 0,
            variation: String(body.variation ?? body.error ?? '-'),
            reason: String(body.reason ?? body.error ?? '-'),
            rpmRemaining: data.headers?.['x-ratelimit-remaining'] || '-',
            quotaUsed: data.headers?.['x-quota-used'] || '-',
            snapshotVersion: data.headers?.['x-snapshot-version'] || '-',
            cacheLayer: data.headers?.['x-cache-layer'] || body.cache_layer || '-',
            rawBody: body,
        };
    };

    const handleEvaluate = async (count: number) => {
        if (!apiKey.trim()) {
            setErrorMessage(t.dashboard.playground.missingKeyError);
            return;
        }

        setErrorMessage(null);
        setRunning(true);
        try {
            const batch: EvalTrace[] = [];
            const baseId = Date.now();
            for (let i = 0; i < count; i += 1) {
                const trace = await runSingle(baseId + i);
                if (!trace) break;
                batch.push(trace);
            }
            if (batch.length > 0) {
                setTraces((prev) => [...batch.reverse(), ...prev].slice(0, 25));
            }
        } catch {
            setErrorMessage(t.dashboard.playground.proxyError);
        } finally {
            setRunning(false);
        }
    };

    const curlSnippet = `curl -sS -X POST "${evalEngineUrl}/api/v1/evaluate" \\
  -H "Authorization: Bearer $FLAGFORGE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({
      flag_key: flagKey,
      user_id: userId,
      tenant_id: tenantId,
      plan,
      attributes: attrKey.trim() && attrValue.trim() ? { [attrKey.trim()]: attrValue.trim() } : {},
  })}'`;

    const sdkSnippet = `import { FlagForgeClient } from '@flagforge/sdk';

const client = new FlagForgeClient({
  baseUrl: '${evalEngineUrl}',
  apiKey: process.env.FLAGFORGE_API_KEY!,
});

const decision = await client.evaluate('${flagKey}', {
  userId: '${userId}',
  tenantId: '${tenantId}',
  plan: '${plan}',
  attributes: ${JSON.stringify(attrKey.trim() && attrValue.trim() ? { [attrKey.trim()]: attrValue.trim() } : {})},
});`;

    const activeSnippet = snippetTab === 'curl' ? curlSnippet : sdkSnippet;

    const handleCopyCurl = async () => {
        await navigator.clipboard.writeText(activeSnippet);
        setCopiedCurl(true);
        setTimeout(() => setCopiedCurl(false), 1800);
    };

    const latest = traces[0];
    const maxLatency = Math.max(5, ...traces.map((tr) => tr.latencyMs));

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Cockpit Controls */}
            <div className="lg:col-span-5 space-y-5">
                <section
                    data-tour="playground-form"
                    className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 space-y-4"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="flex items-center gap-2">
                                <Lightning
                                    size={16}
                                    weight="bold"
                                    className="text-[var(--ad-accent)]"
                                    aria-hidden="true"
                                />
                                <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                    {t.dashboard.playground.heading}
                                </h3>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.playground.subtitle}
                            </p>
                        </div>
                        <span className="shrink-0 rounded-[5px] bg-[var(--ad-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--ad-ink-muted)]">
                            {evalEngineUrl.replace(/^https?:\/\//, '')}
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="pg-apikey"
                            className="block text-xs font-semibold text-[var(--ad-ink)]"
                        >
                            {t.dashboard.playground.apiKeyLabel}
                        </label>
                        <div className="relative">
                            <input
                                id="pg-apikey"
                                type={showApiKey ? 'text' : 'password'}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder="ff_prod_..."
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] py-1.5 pl-3 pr-10 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                            <button
                                type="button"
                                onClick={() => setShowApiKey((v) => !v)}
                                aria-label={
                                    showApiKey ? t.common.hideApiKey : t.common.showApiKey
                                }
                                aria-pressed={showApiKey}
                                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--ad-ink-muted)] hover:bg-[var(--ad-surface)] hover:text-[var(--ad-ink)] cursor-pointer"
                            >
                                {showApiKey ? (
                                    <EyeSlash size={15} aria-hidden="true" />
                                ) : (
                                    <Eye size={15} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-flag"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.flagLabel}
                            </label>
                            <select
                                id="pg-flag"
                                value={flagKey}
                                onChange={(e) => setFlagKey(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            >
                                {flags.map((f) => (
                                    <option key={f.id} value={f.key}>
                                        {f.key}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-plan"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.planLabel}
                            </label>
                            <select
                                id="pg-plan"
                                value={plan}
                                onChange={(e) => setPlan(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            >
                                <option value="free">free</option>
                                <option value="pro">pro</option>
                                <option value="enterprise">enterprise</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-user"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.userIdLabel}
                            </label>
                            <input
                                id="pg-user"
                                type="text"
                                value={userId}
                                onChange={(e) => setUserId(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-tenant"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.tenantIdLabel}
                            </label>
                            <input
                                id="pg-tenant"
                                type="text"
                                value={tenantId}
                                onChange={(e) => setTenantId(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-attr-key"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.attrKeyLabel}
                            </label>
                            <input
                                id="pg-attr-key"
                                type="text"
                                value={attrKey}
                                onChange={(e) => setAttrKey(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                htmlFor="pg-attr-val"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.playground.attrValueLabel}
                            </label>
                            <input
                                id="pg-attr-val"
                                type="text"
                                value={attrValue}
                                onChange={(e) => setAttrValue(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                    </div>

                    {errorMessage && (
                        <div className="rounded-[8px] border-l-4 border-[var(--ad-danger)] bg-[var(--ad-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--ad-danger)]">
                            {ts(errorMessage)}
                        </div>
                    )}

                    <div data-tour="playground-actions" className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                            type="button"
                            disabled={running}
                            onClick={() => void handleEvaluate(1)}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                        >
                            <Play size={14} weight="fill" aria-hidden="true" />
                            {running
                                ? t.dashboard.playground.running
                                : t.dashboard.playground.evaluateOnce}
                        </button>
                        <button
                            type="button"
                            disabled={running}
                            onClick={() => void handleEvaluate(25)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[var(--ad-border-strong)] bg-[#121110] px-3.5 text-xs font-semibold text-white hover:bg-[#24201D] disabled:opacity-50 cursor-pointer"
                        >
                            <Repeat size={14} aria-hidden="true" />
                            {t.dashboard.playground.burst}
                        </button>
                    </div>
                </section>

                {/* Live cURL / TypeScript SDK Equivalent */}
                <section
                    data-tour="playground-curl"
                    className="overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[#121110] text-[#F3EFEA]"
                >
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                        <div className="inline-flex items-center gap-1 rounded-[6px] bg-white/[0.06] p-0.5 font-mono text-[11px]">
                            <button
                                type="button"
                                onClick={() => setSnippetTab('curl')}
                                className={`rounded-[5px] px-2.5 py-0.5 cursor-pointer ${
                                    snippetTab === 'curl'
                                        ? 'bg-white text-[#121110] font-semibold'
                                        : 'text-[#9DA8C2] hover:text-white'
                                }`}
                            >
                                cURL
                            </button>
                            <button
                                type="button"
                                onClick={() => setSnippetTab('sdk')}
                                className={`rounded-[5px] px-2.5 py-0.5 cursor-pointer ${
                                    snippetTab === 'sdk'
                                        ? 'bg-white text-[#121110] font-semibold'
                                        : 'text-[#9DA8C2] hover:text-white'
                                }`}
                            >
                                TypeScript SDK
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleCopyCurl()}
                            className="inline-flex min-h-[28px] items-center gap-1 rounded-[6px] border border-white/15 px-2.5 font-mono text-[11px] text-white hover:bg-white/10 cursor-pointer"
                        >
                            {copiedCurl ? (
                                <Check size={12} weight="bold" aria-hidden="true" />
                            ) : (
                                <Copy size={12} aria-hidden="true" />
                            )}
                            {copiedCurl ? t.common.copied : t.dashboard.playground.copyCurl}
                        </button>
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-[#CBD4E8]">
                        <code>{activeSnippet}</code>
                    </pre>
                </section>
            </div>

            {/* Right Response & Burst Visualizer */}
            <div className="lg:col-span-7 space-y-5">
                <section
                    data-tour="playground-response"
                    className="overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)]"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ad-border)] px-5 py-4">
                        <h4 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                            {t.dashboard.playground.latestResponse}
                        </h4>
                        {latest && (
                            <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                                <span
                                    className={`rounded-[5px] px-2 py-0.5 font-semibold ${
                                        latest.status === 200
                                            ? 'bg-[var(--ad-ok-soft)] text-[var(--ad-ok)]'
                                            : latest.status === 429
                                              ? 'bg-[var(--ad-warn-soft)] text-[var(--ad-warn)]'
                                              : 'bg-[var(--ad-danger-soft)] text-[var(--ad-danger)]'
                                    }`}
                                >
                                    HTTP {latest.status}
                                </span>
                                <span className="font-semibold text-[var(--ad-ink)]">
                                    {latest.latencyMs.toFixed(2)} ms
                                </span>
                                <span className="text-[var(--ad-ink-muted)]">
                                    v{latest.snapshotVersion}
                                </span>
                                {latest.cacheLayer !== '-' && (
                                    <span className="rounded-[5px] bg-[var(--ad-accent-soft)] px-2 py-0.5 font-semibold uppercase text-[var(--ad-accent)]">
                                        {latest.cacheLayer}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {latest ? (
                        <pre className="max-h-64 overflow-auto bg-[#121110] p-4 font-mono text-xs leading-relaxed text-[#F3EFEA]">
                            {JSON.stringify(latest.rawBody, null, 2)}
                        </pre>
                    ) : (
                        <p className="px-5 py-12 text-center text-xs text-[var(--ad-ink-muted)]">
                            {t.dashboard.playground.emptyResponse}
                        </p>
                    )}
                </section>

                {traces.length > 0 && (
                    <section
                    data-tour="playground-form"
                    className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 space-y-4"
                >
                        <div className="flex items-center justify-between">
                            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ad-ink-muted)]">
                                {t.dashboard.playground.burstVisualizer} ({traces.length})
                            </h4>
                            <span className="font-mono text-[11px] text-[var(--ad-ink-muted)] tabular-nums">
                                max {maxLatency.toFixed(1)} ms
                            </span>
                        </div>

                        {/* Mini latency & HTTP status column chart */}
                        <div
                            className="flex h-16 items-end gap-1 border-b border-[var(--ad-border)] pb-2"
                            aria-hidden="true"
                        >
                            {[...traces].reverse().map((tr) => {
                                const heightPct = Math.max(
                                    16,
                                    Math.round((tr.latencyMs / maxLatency) * 100),
                                );
                                const barColor =
                                    tr.status === 200
                                        ? 'bg-[var(--ad-accent)]'
                                        : tr.status === 429
                                          ? 'bg-[#D97706]'
                                          : 'bg-[var(--ad-danger)]';
                                return (
                                    <div
                                        key={tr.id}
                                        title={`HTTP ${tr.status} · ${tr.latencyMs.toFixed(2)} ms`}
                                        className={`flex-1 rounded-t-[3px] ${barColor}`}
                                        style={{ height: `${heightPct}%` }}
                                    />
                                );
                            })}
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-[var(--ad-border)] font-mono text-xs">
                            {traces.map((tr) => (
                                <div
                                    key={tr.id}
                                    className="flex flex-wrap items-center justify-between gap-2 py-2 tabular-nums"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className={`font-semibold ${
                                                tr.status === 200
                                                    ? 'text-[var(--ad-ok)]'
                                                    : tr.status === 429
                                                      ? 'text-[var(--ad-warn)]'
                                                      : 'text-[var(--ad-danger)]'
                                            }`}
                                        >
                                            {tr.status}
                                        </span>
                                        <span className="font-medium text-[var(--ad-ink)]">
                                            {tr.variation}
                                        </span>
                                        <span className="text-[var(--ad-ink-muted)]">
                                            {tr.reason}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 text-[var(--ad-ink-muted)]">
                                        <span>
                                            {t.dashboard.playground.remainingPrefix}{' '}
                                            {tr.rpmRemaining}
                                        </span>
                                        <span className="font-medium text-[var(--ad-ink)]">
                                            {tr.latencyMs.toFixed(2)}ms
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
