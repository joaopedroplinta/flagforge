import { router } from '@inertiajs/react';
import {
    ArrowsLeftRight,
    CaretDown,
    CaretUp,
    Flame,
    Plus,
    RocketLaunch,
    Trash,
    XCircle,
} from '@phosphor-icons/react';
import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type {
    Environment,
    FeatureFlag,
    RolloutSchedule,
    RuleOperator,
    TargetingRule,
    Variation,
} from '@/types/flagforge';

interface Props {
    flag: FeatureFlag;
    activeRollout?: RolloutSchedule;
    otherEnvironments?: Environment[];
}

export function FlagCard({ flag, activeRollout, otherEnvironments = [] }: Props) {
    const { locale, t } = useLocale();
    const pt = locale === 'pt-BR';
    const [expanded, setExpanded] = useState(false);
    const [showRolloutForm, setShowRolloutForm] = useState(false);
    const [showPromoteForm, setShowPromoteForm] = useState(false);
    const [targetEnvId, setTargetEnvId] = useState<number>(otherEnvironments[0]?.id ?? 0);
    const [promoting, setPromoting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [toggling, setToggling] = useState(false);

    const [name, setName] = useState(flag.name);
    const [description, setDescription] = useState(flag.description ?? '');
    const [rolloutPercent, setRolloutPercent] = useState(flag.rollout_percent);
    const [defaultVariation, setDefaultVariation] = useState(flag.default_variation);
    const [variations, setVariations] = useState<Variation[]>(
        flag.variations_json && flag.variations_json.length > 0
            ? flag.variations_json
            : [
                  { key: 'true', label: 'Enabled', weight: 100 },
                  { key: 'false', label: 'Disabled', weight: 0 },
              ],
    );
    const [rules, setRules] = useState<TargetingRule[]>(flag.rules_json ?? []);

    const [stepsText, setStepsText] = useState('10, 25, 50, 100');
    const [intervalSeconds, setIntervalSeconds] = useState(15);
    const [maxErrorRate, setMaxErrorRate] = useState(5);

    const handleToggle = () => {
        setToggling(true);
        router.post(
            `/flags/${flag.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setToggling(false),
            },
        );
    };

    const handleSave = () => {
        setSaving(true);
        router.put(
            `/flags/${flag.id}`,
            {
                name,
                description: description || null,
                kind: flag.kind,
                enabled: flag.enabled,
                default_variation: defaultVariation,
                rollout_percent: rolloutPercent,
                variations,
                rules,
            },
            {
                preserveScroll: true,
                onSuccess: () => setExpanded(false),
                onFinish: () => setSaving(false),
            },
        );
    };

    const handleDelete = () => {
        if (!window.confirm(t.common.confirmDeleteFlag(flag.key))) return;
        router.delete(`/flags/${flag.id}`, { preserveScroll: true });
    };

    const handleStartRollout = () => {
        const steps = stepsText
            .split(',')
            .map((s) => Number.parseInt(s.trim(), 10))
            .filter((n) => !Number.isNaN(n));

        router.post(
            `/flags/${flag.id}/rollouts`,
            {
                steps,
                interval_seconds: intervalSeconds,
                max_error_rate_percent: maxErrorRate,
            },
            {
                preserveScroll: true,
                onSuccess: () => setShowRolloutForm(false),
            },
        );
    };

    const handleCancelRollout = (rolloutId: number) => {
        router.delete(`/rollouts/${rolloutId}`, { preserveScroll: true });
    };

    const handlePromote = () => {
        const chosen = targetEnvId || otherEnvironments[0]?.id;
        if (!chosen) return;
        setPromoting(true);
        router.post(
            `/flags/${flag.id}/promote`,
            { target_environment_id: chosen },
            {
                preserveScroll: true,
                onSuccess: () => setShowPromoteForm(false),
                onFinish: () => setPromoting(false),
            },
        );
    };

    const addRule = () => {
        setRules((prev) => [
            ...prev,
            {
                id: `rule-${prev.length + 1}`,
                description: 'Target cohort rule',
                attribute: 'plan',
                operator: 'eq',
                values: ['pro'],
                variation: variations[0]?.key ?? 'true',
                rollout_percent: 100,
            },
        ]);
    };

    const updateRule = (idx: number, patch: Partial<TargetingRule>) => {
        setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    };

    const removeRule = (idx: number) => {
        setRules((prev) => prev.filter((_, i) => i !== idx));
    };

    const filledDots = Math.round(flag.rollout_percent / 10);

    return (
        <article className="overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)]">
            <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[var(--ad-ink)]">
                            {flag.key}
                        </span>
                        <span className="rounded-[5px] border border-[var(--ad-border)] bg-[var(--ad-bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ad-ink-muted)]">
                            {flag.kind}
                        </span>
                        <span className="rounded-[5px] border border-[var(--ad-border)] bg-[var(--ad-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--ad-ink-muted)] tabular-nums">
                            {(flag.rules_json ?? []).length} {t.dashboard.flags.rulesCount}
                        </span>
                        {activeRollout && activeRollout.status === 'running' && (
                            <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--ad-accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ad-accent)] tabular-nums">
                                <RocketLaunch size={12} weight="bold" aria-hidden="true" />
                                {t.dashboard.flags.canaryStep} {activeRollout.current_step_index + 1}/
                                {activeRollout.steps_json.length}
                            </span>
                        )}
                    </div>
                    <p className="text-sm font-medium text-[var(--ad-ink)]">{flag.name}</p>
                    {flag.description && (
                        <p className="text-xs text-[var(--ad-ink-muted)]">{flag.description}</p>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    {/* Dot-Matrix Rollout Meter */}
                    <div className="w-32">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="text-[var(--ad-ink-muted)]">
                                {t.dashboard.flags.rolloutShort}
                            </span>
                            <span className="font-semibold text-[var(--ad-ink)] tabular-nums">
                                {flag.rollout_percent}%
                            </span>
                        </div>
                        <div
                            className="mt-1.5 grid grid-cols-10 gap-1"
                            aria-hidden="true"
                        >
                            {Array.from({ length: 10 }).map((_, idx) => (
                                <span
                                    key={idx}
                                    className={`h-1.5 rounded-[2px] ${
                                        idx < filledDots
                                            ? flag.enabled
                                                ? 'bg-[var(--ad-accent)]'
                                                : 'bg-[var(--ad-ink-muted)]/40'
                                            : 'bg-[var(--ad-surface-subtle)]'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleToggle}
                        disabled={toggling}
                        aria-label={`${t.dashboard.flags.toggleAria} ${flag.key}`}
                        aria-pressed={flag.enabled}
                        className={`inline-flex min-h-[36px] min-w-[84px] items-center justify-center gap-2 rounded-[8px] border px-3 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                            flag.enabled
                                ? 'border-[var(--ad-ok)]/30 bg-[var(--ad-ok-soft)] text-[var(--ad-ok)] hover:bg-[var(--ad-ok)]/15'
                                : 'border-[var(--ad-border-strong)] bg-[var(--ad-bg)] text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)]'
                        }`}
                    >
                        <span
                            className={`h-2 w-2 rounded-full ${
                                flag.enabled
                                    ? 'bg-[var(--ad-ok)]'
                                    : 'bg-[var(--ad-ink-muted)]/60'
                            }`}
                        />
                        {flag.enabled ? t.dashboard.flags.on : t.dashboard.flags.off}
                    </button>

                    {otherEnvironments.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setShowPromoteForm((v) => !v);
                                if (!showPromoteForm) {
                                    setExpanded(false);
                                    setShowRolloutForm(false);
                                }
                            }}
                            aria-expanded={showPromoteForm}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border px-3 text-xs font-medium cursor-pointer ${
                                showPromoteForm
                                    ? 'border-[var(--ad-accent)] bg-[var(--ad-accent-soft)] text-[var(--ad-accent)]'
                                    : 'border-[var(--ad-border-strong)] bg-[var(--ad-surface)] text-[var(--ad-ink)] hover:bg-[var(--ad-bg)]'
                            }`}
                        >
                            <ArrowsLeftRight size={14} aria-hidden="true" />
                            {pt ? 'Promover' : 'Promote'}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            setShowRolloutForm((v) => !v);
                            if (!showRolloutForm) {
                                setExpanded(false);
                                setShowPromoteForm(false);
                            }
                        }}
                        aria-expanded={showRolloutForm}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border px-3 text-xs font-medium cursor-pointer ${
                            showRolloutForm
                                ? 'border-[var(--ad-accent)] bg-[var(--ad-accent-soft)] text-[var(--ad-accent)]'
                                : 'border-[var(--ad-border-strong)] bg-[var(--ad-surface)] text-[var(--ad-ink)] hover:bg-[var(--ad-bg)]'
                        }`}
                    >
                        <RocketLaunch size={14} aria-hidden="true" />
                        {t.dashboard.flags.canary}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setExpanded((v) => !v);
                            if (!expanded) setShowRolloutForm(false);
                        }}
                        aria-expanded={expanded}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border px-3 text-xs font-medium cursor-pointer ${
                            expanded
                                ? 'border-[#121110] bg-[#121110] text-white'
                                : 'border-[var(--ad-border-strong)] bg-[var(--ad-surface)] text-[var(--ad-ink)] hover:bg-[var(--ad-bg)]'
                        }`}
                    >
                        {t.dashboard.flags.edit}
                        {expanded ? (
                            <CaretUp size={13} aria-hidden="true" />
                        ) : (
                            <CaretDown size={13} aria-hidden="true" />
                        )}
                    </button>
                </div>
            </div>

            {activeRollout && activeRollout.status === 'running' && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ad-border)] bg-[var(--ad-accent-soft)] px-4 py-3 text-xs sm:px-5">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[var(--ad-ink)]">
                        <span className="font-semibold text-[var(--ad-accent)]">
                            {t.dashboard.flags.workflowActive}
                        </span>
                        <span className="tabular-nums">
                            {t.dashboard.flags.stepsLabel}{' '}
                            {activeRollout.steps_json.map((s) => `${s}%`).join(' -> ')}
                        </span>
                        <span className="text-[var(--ad-ink-muted)] tabular-nums">
                            {t.dashboard.flags.intervalLabel} {activeRollout.interval_seconds}s ·{' '}
                            {t.dashboard.flags.autoAbortLabel}{' '}
                            {activeRollout.max_error_rate_percent}%
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleCancelRollout(activeRollout.id)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border border-[var(--ad-danger)]/30 bg-[var(--ad-surface)] px-2.5 text-xs font-semibold text-[var(--ad-danger)] hover:bg-[var(--ad-danger-soft)] cursor-pointer"
                    >
                        <XCircle size={13} weight="bold" aria-hidden="true" />
                        {t.dashboard.flags.cancelWorkflow}
                    </button>
                </div>
            )}

            {showPromoteForm && otherEnvironments.length > 0 && (
                <div className="border-t border-[var(--ad-border)] bg-[#FAFBFD] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h4 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                {pt
                                    ? `Promover ${flag.key} para outro ambiente`
                                    : `Promote ${flag.key} to another environment`}
                            </h4>
                            <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                                {pt
                                    ? 'Copia estado, rollout, variações e regras de segmentação para o ambiente destino, registra auditoria e sincroniza o Redis.'
                                    : 'Copies enabled state, rollout %, variations, and targeting rules to the target environment, logs audit, and syncs Redis.'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-5 space-y-1.5">
                            <label
                                htmlFor={`promote-env-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {pt ? 'Ambiente de destino' : 'Target environment'}
                            </label>
                            <select
                                id={`promote-env-${flag.id}`}
                                value={targetEnvId || otherEnvironments[0]?.id}
                                onChange={(e) => setTargetEnvId(Number(e.target.value))}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ad-ink)]"
                            >
                                {otherEnvironments.map((env) => (
                                    <option key={env.id} value={env.id}>
                                        {env.name} ({env.key} · v{env.snapshot_version})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sm:col-span-7 rounded-[8px] border border-[var(--ad-border)] bg-[#121110] px-3.5 py-2.5 font-mono text-xs text-[#E7E1D8]">
                            <span>
                                enabled={String(flag.enabled)} · rollout={flag.rollout_percent}% ·
                                default={flag.default_variation} · rules=
                                {(flag.rules_json ?? []).length}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setShowPromoteForm(false)}
                            className="min-h-[36px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                        >
                            {t.common.cancel}
                        </button>
                        <button
                            type="button"
                            disabled={promoting}
                            onClick={handlePromote}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                        >
                            <ArrowsLeftRight size={14} weight="bold" aria-hidden="true" />
                            {promoting
                                ? pt
                                    ? 'Promovendo...'
                                    : 'Promoting...'
                                : pt
                                  ? 'Confirmar promoção'
                                  : 'Confirm promotion'}
                        </button>
                    </div>
                </div>
            )}

            {showRolloutForm && (
                <div className="border-t border-[var(--ad-border)] bg-[#FAFBFD] p-4 sm:p-5 space-y-4">
                    <div>
                        <h4 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                            {t.dashboard.flags.canaryTitle}
                        </h4>
                        <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                            {t.dashboard.flags.canaryDesc}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`canary-steps-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.canaryStepsInput}
                            </label>
                            <input
                                id={`canary-steps-${flag.id}`}
                                type="text"
                                value={stepsText}
                                onChange={(e) => setStepsText(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`canary-interval-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.canaryIntervalInput}
                            </label>
                            <input
                                id={`canary-interval-${flag.id}`}
                                type="number"
                                min={5}
                                max={86400}
                                value={intervalSeconds}
                                onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] tabular-nums focus:border-[var(--ad-accent)]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`canary-err-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.canaryErrorRateInput}
                            </label>
                            <input
                                id={`canary-err-${flag.id}`}
                                type="number"
                                min={1}
                                max={50}
                                value={maxErrorRate}
                                onChange={(e) => setMaxErrorRate(Number(e.target.value))}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] tabular-nums focus:border-[var(--ad-accent)]"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setShowRolloutForm(false)}
                            className="min-h-[36px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                        >
                            {t.common.close}
                        </button>
                        <button
                            type="button"
                            onClick={handleStartRollout}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] cursor-pointer"
                        >
                            <Flame size={14} weight="bold" aria-hidden="true" />
                            {t.dashboard.flags.launchCanary}
                        </button>
                    </div>
                </div>
            )}

            {expanded && (
                <div className="border-t border-[var(--ad-border)] bg-[#FAFBFD] p-4 sm:p-5 space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`edit-name-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.nameLabel}
                            </label>
                            <input
                                id={`edit-name-${flag.id}`}
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`edit-default-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.defaultVarEditLabel}
                            </label>
                            <input
                                id={`edit-default-${flag.id}`}
                                type="text"
                                value={defaultVariation}
                                onChange={(e) => setDefaultVariation(e.target.value)}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                htmlFor={`edit-rollout-${flag.id}`}
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {t.dashboard.flags.globalRollout}{' '}
                                <span className="font-mono text-[var(--ad-accent)] tabular-nums">
                                    {rolloutPercent}%
                                </span>
                            </label>
                            <input
                                id={`edit-rollout-${flag.id}`}
                                type="range"
                                min={0}
                                max={100}
                                value={rolloutPercent}
                                onChange={(e) => setRolloutPercent(Number(e.target.value))}
                                className="mt-2 w-full accent-[var(--ad-accent)] cursor-pointer"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor={`edit-desc-${flag.id}`}
                            className="block text-xs font-semibold text-[var(--ad-ink)]"
                        >
                            {t.dashboard.flags.descLabel}
                        </label>
                        <input
                            id={`edit-desc-${flag.id}`}
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 py-1.5 text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                        />
                    </div>

                    {flag.kind === 'multivariate' && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-[var(--ad-ink)]">
                                {t.dashboard.flags.abWeights}
                            </p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                {variations.map((v, i) => (
                                    <div
                                        key={v.key}
                                        className="flex items-center justify-between gap-2 border-b border-[var(--ad-border)] bg-[var(--ad-surface)] px-3 py-2"
                                    >
                                        <label
                                            htmlFor={`var-weight-${flag.id}-${v.key}`}
                                            className="font-mono text-xs font-medium text-[var(--ad-ink)]"
                                        >
                                            {v.key}
                                        </label>
                                        <input
                                            id={`var-weight-${flag.id}-${v.key}`}
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={v.weight}
                                            onChange={(e) => {
                                                const next = Number(e.target.value);
                                                setVariations((prev) =>
                                                    prev.map((item, idx) =>
                                                        idx === i ? { ...item, weight: next } : item,
                                                    ),
                                                );
                                            }}
                                            className="w-16 rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2 py-1 text-right font-mono text-xs text-[var(--ad-ink)] tabular-nums"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-[var(--ad-ink)]">
                                {t.dashboard.flags.targetingRules}
                            </p>
                            <button
                                type="button"
                                onClick={addRule}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-[7px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-2.5 text-xs font-medium text-[var(--ad-ink)] hover:bg-[var(--ad-bg)] cursor-pointer"
                            >
                                <Plus size={12} weight="bold" aria-hidden="true" />
                                {t.dashboard.flags.addRule}
                            </button>
                        </div>

                        {rules.length === 0 ? (
                            <p className="border-y border-dashed border-[var(--ad-border-strong)] px-3 py-4 text-center text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.flags.noRules}
                            </p>
                        ) : (
                            <div className="divide-y divide-[var(--ad-border)] border-y border-[var(--ad-border)] bg-[var(--ad-surface)]">
                                {rules.map((rl, idx) => (
                                    <div
                                        key={`${rl.id}-${idx}`}
                                        className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-12"
                                    >
                                        <input
                                            type="text"
                                            aria-label={`Rule ${idx + 1} attribute`}
                                            value={rl.attribute}
                                            onChange={(e) =>
                                                updateRule(idx, { attribute: e.target.value })
                                            }
                                            placeholder={t.dashboard.flags.ruleAttrPlaceholder}
                                            className="sm:col-span-2 min-h-[34px] rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2.5 py-1 font-mono text-xs text-[var(--ad-ink)]"
                                        />
                                        <select
                                            aria-label={`Rule ${idx + 1} operator`}
                                            value={rl.operator}
                                            onChange={(e) =>
                                                updateRule(idx, {
                                                    operator: e.target.value as RuleOperator,
                                                })
                                            }
                                            className="sm:col-span-2 min-h-[34px] rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2 py-1 font-mono text-xs text-[var(--ad-ink)]"
                                        >
                                            <option value="eq">eq</option>
                                            <option value="neq">neq</option>
                                            <option value="in">in</option>
                                            <option value="contains">contains</option>
                                        </select>
                                        <input
                                            type="text"
                                            aria-label={`Rule ${idx + 1} values`}
                                            value={rl.values.join(', ')}
                                            onChange={(e) =>
                                                updateRule(idx, {
                                                    values: e.target.value
                                                        .split(',')
                                                        .map((v) => v.trim())
                                                        .filter(Boolean),
                                                })
                                            }
                                            placeholder={t.dashboard.flags.ruleValuesPlaceholder}
                                            className="sm:col-span-3 min-h-[34px] rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2.5 py-1 font-mono text-xs text-[var(--ad-ink)]"
                                        />
                                        <input
                                            type="text"
                                            aria-label={`Rule ${idx + 1} variation`}
                                            value={rl.variation}
                                            onChange={(e) =>
                                                updateRule(idx, { variation: e.target.value })
                                            }
                                            placeholder={t.dashboard.flags.ruleVarPlaceholder}
                                            className="sm:col-span-2 min-h-[34px] rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--ad-accent)]"
                                        />
                                        <input
                                            type="number"
                                            aria-label={`Rule ${idx + 1} rollout percentage`}
                                            min={0}
                                            max={100}
                                            value={rl.rollout_percent}
                                            onChange={(e) =>
                                                updateRule(idx, {
                                                    rollout_percent: Number(e.target.value),
                                                })
                                            }
                                            className="sm:col-span-2 min-h-[34px] rounded-[6px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-2.5 py-1 font-mono text-xs text-[var(--ad-ink)] tabular-nums"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeRule(idx)}
                                            aria-label={t.dashboard.flags.removeRuleAria}
                                            className="sm:col-span-1 flex min-h-[34px] items-center justify-center rounded-[6px] border border-[var(--ad-border)] text-[var(--ad-ink-muted)] hover:border-[var(--ad-danger)]/40 hover:text-[var(--ad-danger)] cursor-pointer"
                                        >
                                            <Trash size={14} aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ad-border)] pt-4">
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[var(--ad-danger)]/30 bg-[var(--ad-danger-soft)] px-3 text-xs font-semibold text-[var(--ad-danger)] hover:bg-[var(--ad-danger)]/15 cursor-pointer"
                        >
                            <Trash size={13} aria-hidden="true" />
                            {t.dashboard.flags.deleteFlag}
                        </button>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setExpanded(false)}
                                className="min-h-[36px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                            >
                                {t.common.cancel}
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving}
                                className="min-h-[36px] rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                            >
                                {saving
                                    ? t.dashboard.flags.publishing
                                    : t.dashboard.flags.saveSyncRedis}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </article>
    );
}
