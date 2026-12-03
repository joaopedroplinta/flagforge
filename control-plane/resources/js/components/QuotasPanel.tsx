import { router } from '@inertiajs/react';
import { ArrowsClockwise, Key, ShieldWarning } from '@phosphor-icons/react';
import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type {
    Environment,
    FlagMetricRow,
    HourlyMetricPoint,
    MetricsSummary,
    PlanQuota,
    TenantUsageRow,
} from '@/types/flagforge';

interface Props {
    env: Environment;
    quotas: PlanQuota[];
    metricsSummary: MetricsSummary;
    flagMetrics: FlagMetricRow[];
    tenantUsage: TenantUsageRow[];
    hourlyMetrics?: HourlyMetricPoint[];
}

type RingSegmentKey = 'allowed' | 'blocked' | 'errors';

export function QuotasPanel({
    env,
    quotas,
    metricsSummary,
    flagMetrics,
    tenantUsage,
    hourlyMetrics = [],
}: Props) {
    const { locale, t, formatNumber } = useLocale();
    const pt = locale === 'pt-BR';
    const [hoveredHour, setHoveredHour] = useState<HourlyMetricPoint | null>(null);
    const [rotating, setRotating] = useState(false);
    const [savingPlan, setSavingPlan] = useState<string | null>(null);
    const [activeSegment, setActiveSegment] = useState<RingSegmentKey | null>(null);
    const [drafts, setDrafts] = useState<
        Record<string, { rpm: number; monthly: number }>
    >(() =>
        Object.fromEntries(
            quotas.map((q) => [
                q.plan_key,
                { rpm: q.requests_per_minute, monthly: q.monthly_quota },
            ]),
        ),
    );

    const handleRotateKey = () => {
        setRotating(true);
        router.post(
            `/environments/${env.id}/api-keys`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setRotating(false),
            },
        );
    };

    const handleSaveQuota = (planKey: string) => {
        const draft = drafts[planKey];
        if (!draft) return;

        setSavingPlan(planKey);
        router.put(
            `/environments/${env.id}/quotas`,
            {
                plan_key: planKey,
                requests_per_minute: draft.rpm,
                monthly_quota: draft.monthly,
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingPlan(null),
            },
        );
    };

    // Interactive SVG Ring Chart (Preset 11 — Volta)
    const totalEvents =
        metricsSummary.total_hits +
        metricsSummary.total_blocked +
        metricsSummary.total_errors;

    const ringSegments: {
        key: RingSegmentKey;
        label: string;
        value: number;
        color: string;
    }[] = [
        {
            key: 'allowed',
            label: t.dashboard.quotas.ringAllowed,
            value: metricsSummary.total_hits,
            color: '#D9480F',
        },
        {
            key: 'blocked',
            label: t.dashboard.quotas.ringBlocked,
            value: metricsSummary.total_blocked,
            color: '#D97706',
        },
        {
            key: 'errors',
            label: t.dashboard.quotas.ringErrors,
            value: metricsSummary.total_errors,
            color: '#DC2626',
        },
    ];

    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulativeRatio = 0;

    const focusedSegment = activeSegment
        ? ringSegments.find((s) => s.key === activeSegment) ?? null
        : null;

    const maxFlagHits = Math.max(1, ...flagMetrics.map((m) => m.hit_count));
    const maxTenantHits = Math.max(
        1,
        ...tenantUsage.map((u) => u.hit_count + u.blocked_count),
    );

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* API Key Card */}
                <section
                    data-tour="quotas-apikey"
                    className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 lg:col-span-5"
                >
                    <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Key
                                    size={17}
                                    weight="bold"
                                    className="text-[var(--ad-accent)]"
                                    aria-hidden="true"
                                />
                                <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                    {t.dashboard.quotas.apiKeyHeading.replace('{env}', env.key)}
                                </h3>
                            </div>
                            <span className="rounded-[5px] bg-[var(--ad-bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ad-ink-muted)] tabular-nums">
                                {t.dashboard.quotas.snapshotPrefix}
                                {env.snapshot_version}
                            </span>
                        </div>

                        <div className="rounded-[8px] border border-[var(--ad-border)] bg-[#121110] px-3.5 py-2.5 font-mono text-xs text-[#F3EFEA]">
                            {env.api_key_prefix}••••••••••••••••••••••••
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--ad-ink-muted)]">
                            {t.dashboard.quotas.apiKeyDesc}
                        </p>
                    </div>

                    <div>
                        <button
                            type="button"
                            onClick={handleRotateKey}
                            disabled={rotating}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[var(--ad-warn)]/40 bg-[var(--ad-warn-soft)] px-3.5 text-xs font-semibold text-[var(--ad-warn)] hover:bg-[var(--ad-warn)]/15 disabled:opacity-50 cursor-pointer"
                        >
                            <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
                            {rotating
                                ? t.dashboard.quotas.rotating
                                : t.dashboard.quotas.rotateKey}
                        </button>
                    </div>
                </section>

                {/* Interactive SVG Ring Chart (24h Traffic Breakdown) */}
                <section
                    data-tour="quotas-ring"
                    className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 lg:col-span-7"
                >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                {t.dashboard.quotas.ringTitle}
                            </h3>
                            <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.quotas.ringSub}
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                        <div className="flex justify-center sm:col-span-5">
                            <div className="relative h-36 w-36">
                                <svg
                                    viewBox="0 0 132 132"
                                    className="h-full w-full -rotate-90"
                                    role="img"
                                    aria-label={t.dashboard.quotas.ringTitle}
                                >
                                    <circle
                                        cx="66"
                                        cy="66"
                                        r={radius}
                                        fill="none"
                                        stroke="#E8EBF2"
                                        strokeWidth="12"
                                    />
                                    {totalEvents > 0 &&
                                        ringSegments.map((seg) => {
                                            if (seg.value === 0) return null;
                                            const ratio = seg.value / totalEvents;
                                            const dash = ratio * circumference;
                                            const offset = -cumulativeRatio * circumference;
                                            cumulativeRatio += ratio;
                                            const dimmed =
                                                activeSegment !== null &&
                                                activeSegment !== seg.key;
                                            return (
                                                <circle
                                                    key={seg.key}
                                                    cx="66"
                                                    cy="66"
                                                    r={radius}
                                                    fill="none"
                                                    stroke={seg.color}
                                                    strokeWidth={
                                                        activeSegment === seg.key ? 15 : 12
                                                    }
                                                    strokeDasharray={`${dash} ${circumference}`}
                                                    strokeDashoffset={offset}
                                                    opacity={dimmed ? 0.3 : 1}
                                                    className="transition-all duration-200"
                                                />
                                            );
                                        })}
                                </svg>
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                                    <span className="font-mono text-xl font-bold text-[var(--ad-ink)] tabular-nums">
                                        {formatNumber(
                                            focusedSegment ? focusedSegment.value : totalEvents,
                                        )}
                                    </span>
                                    <span className="mt-0.5 max-w-[82px] truncate text-[10px] font-medium text-[var(--ad-ink-muted)]">
                                        {focusedSegment
                                            ? focusedSegment.label
                                            : t.dashboard.quotas.ringTotalLabel}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2 sm:col-span-7">
                            {ringSegments.map((seg) => {
                                const pct =
                                    totalEvents > 0
                                        ? Math.round((seg.value / totalEvents) * 100)
                                        : 0;
                                const active = activeSegment === seg.key;
                                return (
                                    <button
                                        key={seg.key}
                                        type="button"
                                        onMouseEnter={() => setActiveSegment(seg.key)}
                                        onMouseLeave={() => setActiveSegment(null)}
                                        onFocus={() => setActiveSegment(seg.key)}
                                        onBlur={() => setActiveSegment(null)}
                                        className={`flex w-full items-center justify-between rounded-[8px] border px-3 py-2 text-left text-xs cursor-pointer ${
                                            active
                                                ? 'border-[var(--ad-border-strong)] bg-[var(--ad-bg)]'
                                                : 'border-transparent hover:bg-[var(--ad-bg)]'
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-2 font-medium text-[var(--ad-ink)]">
                                            <span
                                                className="h-2.5 w-2.5 rounded-[3px]"
                                                style={{ backgroundColor: seg.color }}
                                                aria-hidden="true"
                                            />
                                            {seg.label}
                                        </span>
                                        <span className="font-mono tabular-nums text-[var(--ad-ink)]">
                                            <strong>{formatNumber(seg.value)}</strong>{' '}
                                            <span className="text-[var(--ad-ink-muted)]">
                                                ({pct}%)
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                            {totalEvents === 0 && (
                                <p className="pt-1 text-xs text-[var(--ad-ink-muted)]">
                                    {t.dashboard.quotas.ringEmpty}
                                </p>
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* 24h Hourly Time-Series Stacked Bar Chart */}
            {hourlyMetrics.length > 0 && (
                <section
                    data-tour="quotas-hourly"
                    className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 space-y-4"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                {pt
                                    ? 'Série Temporal por Hora (Últimas 24h)'
                                    : 'Hourly Evaluation Timeline (Last 24h)'}
                            </h3>
                            <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                                {pt
                                    ? 'Passe o mouse em uma barra para inspecionar liberações (200), bloqueios (429) e erros naquela hora UTC.'
                                    : 'Hover any hourly bar to inspect allowed (200), throttled (429), and error counts in that UTC hour.'}
                            </p>
                        </div>
                        {hoveredHour && (
                            <div className="flex items-center gap-3 rounded-[8px] border border-[var(--ad-border)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs tabular-nums">
                                <span className="font-semibold text-[var(--ad-ink)]">
                                    {hoveredHour.label} UTC
                                </span>
                                <span className="text-[var(--ad-accent)]">
                                    {formatNumber(hoveredHour.hit_count)} ok
                                </span>
                                <span className="text-[var(--ad-warn)]">
                                    {formatNumber(hoveredHour.blocked_count)} 429
                                </span>
                                <span className="text-[var(--ad-danger)]">
                                    {formatNumber(hoveredHour.error_count)} err
                                </span>
                            </div>
                        )}
                    </div>

                    {(() => {
                        const maxHourTotal = Math.max(
                            1,
                            ...hourlyMetrics.map(
                                (p) => p.hit_count + p.blocked_count + p.error_count,
                            ),
                        );
                        return (
                            <div className="space-y-2">
                                <div className="flex h-28 items-end gap-1.5 border-b border-[var(--ad-border)] pb-2">
                                    {hourlyMetrics.map((point) => {
                                        const total =
                                            point.hit_count +
                                            point.blocked_count +
                                            point.error_count;
                                        const heightPct =
                                            total === 0
                                                ? 4
                                                : Math.max(
                                                      10,
                                                      Math.round((total / maxHourTotal) * 100),
                                                  );
                                        const blockedShare =
                                            total > 0
                                                ? Math.round((point.blocked_count / total) * 100)
                                                : 0;
                                        return (
                                            <button
                                                key={point.hour}
                                                type="button"
                                                onMouseEnter={() => setHoveredHour(point)}
                                                onFocus={() => setHoveredHour(point)}
                                                onMouseLeave={() => setHoveredHour(null)}
                                                aria-label={`${point.label} UTC: ${total} total`}
                                                className="group flex h-full flex-1 flex-col justify-end cursor-pointer"
                                            >
                                                <span
                                                    className={`flex w-full flex-col justify-end overflow-hidden rounded-t-[3px] ${
                                                        total === 0
                                                            ? 'bg-[var(--ad-surface-subtle)]'
                                                            : 'bg-[var(--ad-accent)] group-hover:bg-[var(--ad-accent-hover)]'
                                                    }`}
                                                    style={{ height: `${heightPct}%` }}
                                                >
                                                    {blockedShare > 0 && (
                                                        <span
                                                            className="w-full bg-[#D97706]"
                                                            style={{ height: `${blockedShare}%` }}
                                                        />
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex items-center justify-between font-mono text-[11px] text-[var(--ad-ink-muted)] tabular-nums">
                                    <span>{hourlyMetrics[0]?.label} UTC</span>
                                    <span>
                                        {hourlyMetrics[Math.floor(hourlyMetrics.length / 2)]?.label}{' '}
                                        UTC
                                    </span>
                                    <span>
                                        {hourlyMetrics[hourlyMetrics.length - 1]?.label} UTC
                                    </span>
                                </div>
                            </div>
                        );
                    })()}
                </section>
            )}

            {/* Plan Rate Limits & Monthly Quotas Table */}
            <section
                data-tour="quotas-plans"
                className="overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)]"
            >
                <div className="border-b border-[var(--ad-border)] px-5 py-4">
                    <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                        {t.dashboard.quotas.planLimitsTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                        {t.dashboard.quotas.planLimitsSub}
                    </p>
                </div>

                <div className="divide-y divide-[var(--ad-border)]">
                    {quotas.map((q) => {
                        const draft = drafts[q.plan_key] ?? {
                            rpm: q.requests_per_minute,
                            monthly: q.monthly_quota,
                        };
                        return (
                            <div
                                key={q.id}
                                className="grid grid-cols-1 items-end gap-4 px-5 py-4 sm:grid-cols-12"
                            >
                                <div className="sm:col-span-3">
                                    <span className="inline-flex items-center rounded-[6px] bg-[#121110] px-2.5 py-1 font-mono text-xs font-semibold uppercase text-white">
                                        {q.plan_key}
                                    </span>
                                </div>

                                <div className="sm:col-span-3 space-y-1">
                                    <label
                                        htmlFor={`quota-rpm-${q.plan_key}`}
                                        className="block text-[11px] font-semibold text-[var(--ad-ink-muted)]"
                                    >
                                        {t.dashboard.quotas.rpmLabel}
                                    </label>
                                    <input
                                        id={`quota-rpm-${q.plan_key}`}
                                        type="number"
                                        min={1}
                                        value={draft.rpm}
                                        onChange={(e) =>
                                            setDrafts((prev) => ({
                                                ...prev,
                                                [q.plan_key]: {
                                                    ...draft,
                                                    rpm: Number(e.target.value),
                                                },
                                            }))
                                        }
                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] tabular-nums focus:border-[var(--ad-accent)]"
                                    />
                                </div>

                                <div className="sm:col-span-4 space-y-1">
                                    <label
                                        htmlFor={`quota-monthly-${q.plan_key}`}
                                        className="block text-[11px] font-semibold text-[var(--ad-ink-muted)]"
                                    >
                                        {t.dashboard.quotas.monthlyLabel}
                                    </label>
                                    <input
                                        id={`quota-monthly-${q.plan_key}`}
                                        type="number"
                                        min={1}
                                        value={draft.monthly}
                                        onChange={(e) =>
                                            setDrafts((prev) => ({
                                                ...prev,
                                                [q.plan_key]: {
                                                    ...draft,
                                                    monthly: Number(e.target.value),
                                                },
                                            }))
                                        }
                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] tabular-nums focus:border-[var(--ad-accent)]"
                                    />
                                </div>

                                <div className="sm:col-span-2 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => handleSaveQuota(q.plan_key)}
                                        disabled={savingPlan === q.plan_key}
                                        className="min-h-[38px] rounded-[8px] bg-[#121110] px-4 text-xs font-semibold text-white hover:bg-[#24201D] disabled:opacity-50 cursor-pointer"
                                    >
                                        {savingPlan === q.plan_key
                                            ? t.common.saving
                                            : t.dashboard.quotas.updateBtn}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Exposure & Tenant Usage Tables */}
            {(flagMetrics.length > 0 || tenantUsage.length > 0) && (
                <div data-tour="quotas-telemetry" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <section className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5">
                        <h4 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                            {t.dashboard.quotas.variationExposure}
                        </h4>
                        {flagMetrics.length === 0 ? (
                            <p className="mt-4 text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.quotas.noMetricsYet}
                            </p>
                        ) : (
                            <div className="mt-4 divide-y divide-[var(--ad-border)] text-xs">
                                {flagMetrics.map((m) => {
                                    const barWidth = Math.max(
                                        6,
                                        Math.round((m.hit_count / maxFlagHits) * 100),
                                    );
                                    return (
                                        <div
                                            key={`${m.flag_key}-${m.variation}`}
                                            className="py-3 space-y-1.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 font-mono">
                                                    <span className="font-medium text-[var(--ad-ink)]">
                                                        {m.flag_key}
                                                    </span>
                                                    <span className="rounded-[5px] bg-[var(--ad-accent-soft)] px-1.5 py-0.5 font-semibold text-[var(--ad-accent)]">
                                                        {m.variation}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 font-mono tabular-nums text-[var(--ad-ink-muted)]">
                                                    <span className="text-[var(--ad-ink)] font-medium">
                                                        {formatNumber(m.hit_count)}{' '}
                                                        {t.dashboard.quotas.hitsSuffix}
                                                    </span>
                                                    {m.blocked_count > 0 && (
                                                        <span className="text-[var(--ad-warn)]">
                                                            {formatNumber(m.blocked_count)}{' '}
                                                            {t.dashboard.quotas.blockedSuffix}
                                                        </span>
                                                    )}
                                                    {m.error_count > 0 && (
                                                        <span className="text-[var(--ad-danger)]">
                                                            {formatNumber(m.error_count)}{' '}
                                                            {t.dashboard.quotas.errSuffix}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div
                                                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ad-surface-subtle)]"
                                                aria-hidden="true"
                                            >
                                                <div
                                                    className="h-full rounded-full bg-[var(--ad-accent)]"
                                                    style={{ width: `${barWidth}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <section className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5">
                        <h4 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                            {t.dashboard.quotas.tenantConsumption}
                        </h4>
                        {tenantUsage.length === 0 ? (
                            <p className="mt-4 text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.quotas.noMetricsYet}
                            </p>
                        ) : (
                            <div className="mt-4 divide-y divide-[var(--ad-border)] text-xs">
                                {tenantUsage.map((tu) => {
                                    const totalT = tu.hit_count + tu.blocked_count;
                                    const barWidth = Math.max(
                                        6,
                                        Math.round((totalT / maxTenantHits) * 100),
                                    );
                                    return (
                                        <div
                                            key={`${tu.tenant_id}-${tu.plan_key}`}
                                            className="py-3 space-y-1.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 font-mono">
                                                    <span className="font-medium text-[var(--ad-ink)]">
                                                        {tu.tenant_id}
                                                    </span>
                                                    <span className="rounded-[5px] border border-[var(--ad-border)] bg-[var(--ad-bg)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--ad-ink-muted)]">
                                                        {tu.plan_key}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 font-mono tabular-nums">
                                                    <span className="font-medium text-[var(--ad-ink)]">
                                                        {formatNumber(tu.hit_count)}{' '}
                                                        {t.dashboard.quotas.okSuffix}
                                                    </span>
                                                    {tu.blocked_count > 0 && (
                                                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--ad-warn)]">
                                                            <ShieldWarning
                                                                size={13}
                                                                aria-hidden="true"
                                                            />
                                                            {formatNumber(tu.blocked_count)} 429s
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div
                                                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ad-surface-subtle)]"
                                                aria-hidden="true"
                                            >
                                                <div
                                                    className="h-full rounded-full bg-[#121110]"
                                                    style={{ width: `${barWidth}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
