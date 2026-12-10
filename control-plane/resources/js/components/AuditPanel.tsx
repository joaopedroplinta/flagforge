import { router } from '@inertiajs/react';
import { ArrowCounterClockwise, ClockCounterClockwise } from '@phosphor-icons/react';
import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type { AuditLog } from '@/types/flagforge';

interface Props {
    auditLogs: AuditLog[];
}

export function AuditPanel({ auditLogs }: Props) {
    const { t, formatDateTime, ts } = useLocale();
    const [rollingBackId, setRollingBackId] = useState<number | null>(null);
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const handleRollback = (auditId: number) => {
        if (!window.confirm(t.common.confirmRollback(auditId))) return;
        setRollingBackId(auditId);
        router.post(
            `/audit-logs/${auditId}/rollback`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setRollingBackId(null),
            },
        );
    };

    return (
        <section
            data-tour="audit-list"
            className="overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)]"
        >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ad-border)] px-5 py-4">
                <div className="flex items-center gap-2">
                    <ClockCounterClockwise
                        size={17}
                        weight="bold"
                        className="text-[var(--ad-accent)]"
                        aria-hidden="true"
                    />
                    <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                        {t.dashboard.audit.heading}
                    </h3>
                </div>
                <span className="rounded-[5px] bg-[var(--ad-bg)] px-2.5 py-0.5 font-mono text-xs text-[var(--ad-ink-muted)] tabular-nums">
                    {t.dashboard.audit.eventsCount.replace(
                        '{count}',
                        String(auditLogs.length),
                    )}
                </span>
            </div>

            {auditLogs.length === 0 ? (
                <p className="p-10 text-center text-xs text-[var(--ad-ink-muted)]">
                    {t.dashboard.audit.empty}
                </p>
            ) : (
                <div className="divide-y divide-[var(--ad-border)]">
                    {auditLogs.map((log) => {
                        const canRollback =
                            log.target_type === 'feature_flag' &&
                            (log.before_json !== null || log.after_json !== null) &&
                            log.action !== 'flag.deleted';
                        const isOpen = expandedId === log.id;

                        return (
                            <div key={log.id} className="px-5 py-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-[5px] bg-[var(--ad-accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ad-accent)]">
                                                {log.action}
                                            </span>
                                            <span className="text-xs font-semibold text-[var(--ad-ink)]">
                                                {ts(log.summary)}
                                            </span>
                                        </div>
                                        <p className="font-mono text-xs text-[var(--ad-ink-muted)] tabular-nums">
                                            #{log.id} · {formatDateTime(log.created_at)}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {(log.before_json || log.after_json) && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedId(isOpen ? null : log.id)
                                                }
                                                aria-expanded={isOpen}
                                                className="min-h-[34px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 text-xs font-medium text-[var(--ad-ink)] hover:bg-[var(--ad-bg)] cursor-pointer"
                                            >
                                                {isOpen
                                                    ? t.dashboard.audit.hideDiff
                                                    : t.dashboard.audit.viewDiff}
                                            </button>
                                        )}

                                        {canRollback && (
                                            <button
                                                type="button"
                                                disabled={rollingBackId === log.id}
                                                onClick={() => handleRollback(log.id)}
                                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] bg-[#121110] px-3 text-xs font-semibold text-white hover:bg-[#24201D] disabled:opacity-50 cursor-pointer"
                                            >
                                                <ArrowCounterClockwise
                                                    size={13}
                                                    weight="bold"
                                                    aria-hidden="true"
                                                />
                                                {rollingBackId === log.id
                                                    ? t.dashboard.audit.restoring
                                                    : t.dashboard.audit.rollback}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {isOpen && (
                                    <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[var(--ad-border)] pt-3.5 sm:grid-cols-2">
                                        <div className="overflow-hidden rounded-[8px] bg-[#121110] p-3.5">
                                            <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#98A4BD]">
                                                {t.dashboard.audit.before}
                                            </p>
                                            <pre className="max-h-48 overflow-auto font-mono text-[11px] leading-relaxed text-[#BAC4D9]">
                                                {JSON.stringify(log.before_json, null, 2)}
                                            </pre>
                                        </div>
                                        <div className="overflow-hidden rounded-[8px] bg-[#121110] p-3.5">
                                            <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#FB923C]">
                                                {t.dashboard.audit.after}
                                            </p>
                                            <pre className="max-h-48 overflow-auto font-mono text-[11px] leading-relaxed text-[#F0F4FC]">
                                                {JSON.stringify(log.after_json, null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
