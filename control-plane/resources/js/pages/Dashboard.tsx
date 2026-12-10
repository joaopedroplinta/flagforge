import { Form, Head, Link, router, usePage, usePoll } from '@inertiajs/react';
import {
    Check,
    ClockCounterClockwise,
    Copy,
    Gauge,
    Key,
    Lightning,
    List,
    Plus,
    Question,
    ShieldCheck,
    SignOut,
    ToggleRight,
    X,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

import { AuditPanel } from '@/components/AuditPanel';
import { BrandMark } from '@/components/BrandMark';
import { FlagCard } from '@/components/FlagCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { PlaygroundPanel } from '@/components/PlaygroundPanel';
import { QuotasPanel } from '@/components/QuotasPanel';
import { SecurityWebhooksPanel } from '@/components/SecurityWebhooksPanel';
import { useTour } from '@/hooks/useTour';
import { useLocale } from '@/i18n/LocaleContext';
import type { TourId } from '@/lib/tours';
import type {
    DashboardProps,
    MfaSetupPayload,
    RevealedApiKey,
    RevealedWebhookSecret,
} from '@/types/flagforge';

type DashboardTab = 'flags' | 'quotas' | 'playground' | 'audit' | 'security';

export default function Dashboard({
    projects,
    activeProject,
    activeEnv,
    flags,
    quotas,
    rollouts,
    auditLogs,
    webhooks,
    mfaEnabled,
    metricsSummary,
    flagMetrics,
    tenantUsage,
    hourlyMetrics,
    evalEngineUrl,
    auth,
}: DashboardProps) {
    const { locale, t, formatNumber, ts } = useLocale();
    const page = usePage();
    const flash = (page.flash ?? {}) as {
        toast?: unknown;
        revealedApiKey?: RevealedApiKey;
        revealedWebhookSecret?: RevealedWebhookSecret;
        mfaSetup?: MfaSetupPayload;
        mfaRecoveryCodes?: string[];
    };

    const [activeTab, setActiveTab] = useState<DashboardTab>('flags');
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [showNewFlag, setShowNewFlag] = useState(false);
    const [showNewProject, setShowNewProject] = useState(false);
    const [newFlagKind, setNewFlagKind] = useState<'boolean' | 'multivariate'>('boolean');

    const activeTourId: TourId = `dashboard.${activeTab}`;
    const tour = useTour({
        id: activeTourId,
        ready: Boolean(activeProject && activeEnv),
        autoStart: true,
    });

    const [revealedKey, setRevealedKey] = useState<RevealedApiKey | null>(
        flash.revealedApiKey ?? null,
    );
    const [revealedWebhookSecret, setRevealedWebhookSecret] =
        useState<RevealedWebhookSecret | null>(flash.revealedWebhookSecret ?? null);
    const [mfaSetup, setMfaSetup] = useState<MfaSetupPayload | null>(flash.mfaSetup ?? null);
    const [mfaRecoveryCodes, setMfaRecoveryCodes] = useState<string[] | null>(
        flash.mfaRecoveryCodes ?? null,
    );
    const [sessionApiKey, setSessionApiKey] = useState<string>(
        flash.revealedApiKey?.key ?? '',
    );
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (flash.revealedApiKey?.key) {
            setRevealedKey(flash.revealedApiKey);
            setSessionApiKey(flash.revealedApiKey.key);
        }
        if (flash.revealedWebhookSecret?.secret) {
            setRevealedWebhookSecret(flash.revealedWebhookSecret);
            setActiveTab('security');
        }
        if (flash.mfaSetup?.secret) {
            setMfaSetup(flash.mfaSetup);
            setActiveTab('security');
        }
        if (flash.mfaRecoveryCodes && flash.mfaRecoveryCodes.length > 0) {
            setMfaRecoveryCodes(flash.mfaRecoveryCodes);
            setMfaSetup(null);
            setActiveTab('security');
        }
    }, [flash.revealedApiKey, flash.revealedWebhookSecret, flash.mfaSetup, flash.mfaRecoveryCodes]);

    useEffect(() => {
        if (!mobileDrawerOpen && !showNewProject) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileDrawerOpen(false);
                setShowNewProject(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileDrawerOpen, showNewProject]);

    const handleCopyKey = async () => {
        if (!revealedKey) return;
        await navigator.clipboard.writeText(revealedKey.key);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    const activeRolloutByFlag = new Map(
        rollouts
            .filter((r) => r.status === 'running')
            .map((r) => [r.feature_flag_id, r]),
    );

    const enabledCount = flags.filter((f) => f.enabled).length;
    const toastMessage = typeof flash.toast === 'string' ? flash.toast : null;
    // Keep live data (evaluations, 429s, canary progress, audit trail) fresh
    // without a full reload. Paused while a create form is open so the poll's
    // response does not clear the form's validation errors.
    const poll = usePoll(
        10_000,
        {
            only: [
                'flags',
                'rollouts',
                'auditLogs',
                'metricsSummary',
                'flagMetrics',
                'tenantUsage',
                'hourlyMetrics',
            ],
        },
        { autoStart: false },
    );
    const formOpen = showNewFlag || showNewProject;
    useEffect(() => {
        if (formOpen) {
            poll.stop();
        } else {
            poll.start();
        }
        return () => poll.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formOpen]);

    // Actions outside the new-flag/new-project forms (promote, canary, edit,
    // quotas, rollback) have no inline error slot, so surface their errors here.
    const pageErrors = (page.props.errors ?? {}) as Record<string, string>;
    const actionErrors =
        showNewFlag || showNewProject ? [] : [...new Set(Object.values(pageErrors))];

    const navItems = [
        { id: 'flags' as const, label: t.dashboard.tabs.flags, icon: ToggleRight, count: flags.length },
        { id: 'quotas' as const, label: t.dashboard.tabs.quotas, icon: Gauge, count: quotas.length },
        { id: 'playground' as const, label: t.dashboard.tabs.playground, icon: Lightning, count: null },
        {
            id: 'audit' as const,
            label: t.dashboard.tabs.audit,
            icon: ClockCounterClockwise,
            count: auditLogs.length,
        },
        {
            id: 'security' as const,
            label: locale === 'pt-BR' ? 'Webhooks e 2FA' : 'Webhooks & 2FA',
            icon: ShieldCheck,
            count: webhooks.length,
        },
    ];

    const renderSidebarBody = () => (
        <div className="flex h-full flex-col justify-between">
            <div className="space-y-6">
                {/* Brand */}
                <div className="flex items-center justify-between px-4 pt-5">
                    <Link href="/dashboard">
                        <BrandMark tone="light" size="sm" />
                    </Link>
                    <span className="rounded-[5px] border border-white/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#A4B0C8]">
                        Go
                    </span>
                </div>

                {/* Project Switcher */}
                <div data-tour="project-switcher" className="px-4 space-y-2">
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="sidebar-project-select"
                            className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B97B2]"
                        >
                            {t.dashboard.sidebar.projects}
                        </label>
                        <button
                            type="button"
                            onClick={() => {
                                setShowNewProject(true);
                                setMobileDrawerOpen(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium text-[#FB923C] hover:bg-white/[0.07] cursor-pointer"
                        >
                            <Plus size={11} weight="bold" aria-hidden="true" />
                            {t.dashboard.sidebar.newProject}
                        </button>
                    </div>
                    {projects.length > 0 && activeProject ? (
                        <select
                            id="sidebar-project-select"
                            aria-label={t.dashboard.sidebar.selectProject}
                            value={activeProject.id}
                            onChange={(e) =>
                                router.get('/dashboard', { project: e.target.value })
                            }
                            className="w-full min-h-[38px] rounded-[8px] border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white focus:border-[var(--ad-accent)]"
                        >
                            {projects.map((p) => (
                                <option
                                    key={p.id}
                                    value={p.id}
                                    className="bg-[#0B0E16] text-white"
                                >
                                    {p.name} ({p.slug})
                                </option>
                            ))}
                        </select>
                    ) : null}
                </div>

                {/* Environments */}
                {activeProject && activeEnv && (
                    <div data-tour="env-switcher" className="px-4 space-y-1.5">
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#8B97B2]">
                            {t.dashboard.sidebar.environments}
                        </p>
                        <div className="space-y-1">
                            {(activeProject.environments ?? []).map((env) => {
                                const selected = env.id === activeEnv.id;
                                return (
                                    <Link
                                        key={env.id}
                                        href={`/dashboard?project=${activeProject.id}&env=${env.id}`}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className={`flex min-h-[36px] items-center justify-between rounded-[8px] px-3 text-xs font-medium ${
                                            selected
                                                ? 'bg-[var(--ad-accent)] text-white'
                                                : 'text-[#B5C0D6] hover:bg-white/[0.06] hover:text-white'
                                        }`}
                                    >
                                        <span>{env.name}</span>
                                        <span
                                            className={`font-mono text-[10px] tabular-nums ${
                                                selected ? 'text-white/85' : 'text-[#8B97B2]'
                                            }`}
                                        >
                                            v{env.snapshot_version}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Navigation Modules */}
                <div data-tour="nav-modules" className="px-4 space-y-1.5">
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#8B97B2]">
                        {t.dashboard.sidebar.navigation}
                    </p>
                    <nav aria-label={t.dashboard.sidebar.navigation} className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const active = activeTab === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab(item.id);
                                        setMobileDrawerOpen(false);
                                    }}
                                    aria-current={active ? 'page' : undefined}
                                    className={`flex min-h-[38px] w-full items-center justify-between rounded-[8px] px-3 text-xs font-medium cursor-pointer ${
                                        active
                                            ? 'bg-white/[0.11] text-white'
                                            : 'text-[#B5C0D6] hover:bg-white/[0.06] hover:text-white'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-2.5">
                                        <Icon
                                            size={15}
                                            weight={active ? 'bold' : 'regular'}
                                            aria-hidden="true"
                                        />
                                        {item.label}
                                    </span>
                                    {item.count !== null && (
                                        <span className="font-mono text-[10px] text-[#9AA6C0] tabular-nums">
                                            {item.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>
            </div>

            {/* Operator & Sign Out */}
            <div className="border-t border-white/10 p-4 space-y-2.5">
                <button
                    type="button"
                    onClick={() => {
                        setMobileDrawerOpen(false);
                        tour.start();
                    }}
                    className="inline-flex min-h-[36px] w-full items-center justify-center gap-2 rounded-[8px] border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-[#FB923C] hover:bg-white/[0.1] hover:text-white cursor-pointer"
                >
                    <Question size={14} weight="bold" aria-hidden="true" />
                    {t.dashboard.tutorial.openButton}
                </button>
                {auth?.user && (
                    <div className="min-w-0 pt-1">
                        <p className="font-mono text-xs uppercase tracking-wider text-[#8B97B2]">
                            {t.dashboard.sidebar.operator}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-medium text-white">
                            {auth.user.email}
                        </p>
                    </div>
                )}
                <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[36px] w-full items-center justify-center gap-2 rounded-[8px] border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-[#D2DAE9] hover:bg-white/[0.1] hover:text-white cursor-pointer"
                >
                    <SignOut size={14} aria-hidden="true" />
                    {t.common.signOut}
                </button>
            </div>
        </div>
    );

    const activeTabTitle =
        navItems.find((n) => n.id === activeTab)?.label ?? t.dashboard.tabs.flags;

    return (
        <>
            <Head
                title={`${activeProject?.name ?? t.meta.dashboardFallbackTitle} | ${t.common.brand}`}
            />
            <div className="min-h-[100dvh] flex bg-[var(--ad-bg)] text-[var(--ad-ink)]">
                {/* Desktop Fixed Obsidian Rail */}
                <aside className="hidden w-[256px] shrink-0 border-r border-white/10 bg-[#0B0E16] lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col">
                    {renderSidebarBody()}
                </aside>

                {/* Mobile Slide-Over Drawer */}
                {mobileDrawerOpen && (
                    <div className="fixed inset-0 z-40 flex lg:hidden">
                        <div
                            className="fixed inset-0 bg-[#121110]/70"
                            onClick={() => setMobileDrawerOpen(false)}
                            aria-hidden="true"
                        />
                        <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col bg-[#0B0E16] shadow-2xl">
                            <button
                                type="button"
                                onClick={() => setMobileDrawerOpen(false)}
                                aria-label={t.common.closeMenu}
                                className="absolute right-3 top-4 inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-white/80 hover:bg-white/10 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                            {renderSidebarBody()}
                        </aside>
                    </div>
                )}

                {/* Main Workspace Column */}
                <div className="flex min-w-0 flex-1 flex-col">
                    {/* Crisp Topbar */}
                    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--ad-border)] bg-[var(--ad-surface)]/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setMobileDrawerOpen(true)}
                                aria-label={t.common.openMenu}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--ad-border-strong)] text-[var(--ad-ink)] lg:hidden cursor-pointer"
                            >
                                <List size={18} />
                            </button>
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5 overflow-hidden font-mono text-[11px] text-[var(--ad-ink-muted)] whitespace-nowrap">
                                    <span className="truncate">
                                        {activeProject?.name ?? t.meta.dashboardFallbackTitle}
                                    </span>
                                    {activeEnv && (
                                        <>
                                            <span className="shrink-0">/</span>
                                            <span className="shrink-0 font-semibold text-[var(--ad-accent)]">
                                                {activeEnv.key} · v{activeEnv.snapshot_version}
                                            </span>
                                        </>
                                    )}
                                </div>
                                <h1 className="truncate font-display text-base font-bold tracking-[-0.02em] text-[var(--ad-ink)]">
                                    {activeTabTitle}
                                </h1>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <button
                                type="button"
                                data-tour="topbar-help"
                                onClick={() => tour.start()}
                                aria-label={t.dashboard.tutorial.openButton}
                                title={t.dashboard.tutorial.openButton}
                                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3 text-[13px] font-medium text-[var(--ad-ink)] hover:bg-[var(--ad-bg)] whitespace-nowrap cursor-pointer"
                            >
                                <Question size={16} weight="bold" aria-hidden="true" />
                                <span className="hidden md:inline">
                                    {t.dashboard.tutorial.openButton}
                                </span>
                            </button>
                            <LanguageToggle variant="light" />
                            {activeProject && activeEnv && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveTab('flags');
                                        setShowNewFlag(true);
                                    }}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-3.5 text-[13px] font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap cursor-pointer"
                                >
                                    <Plus size={14} weight="bold" aria-hidden="true" />
                                    <span className="hidden sm:inline">
                                        {t.dashboard.flags.newFlag}
                                    </span>
                                </button>
                            )}
                        </div>
                    </header>

                    {/* Main Content */}
                    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
                        {actionErrors.length > 0 && (
                            <div
                                role="alert"
                                className="rounded-[10px] border border-[var(--ad-danger)]/25 border-l-4 border-l-[var(--ad-danger)] bg-[var(--ad-surface)] px-4 py-3 text-xs font-semibold text-[var(--ad-danger)]"
                            >
                                {actionErrors.map((message) => (
                                    <p key={message}>{ts(message)}</p>
                                ))}
                            </div>
                        )}

                        {toastMessage && (
                            <div
                                role="status"
                                className="rounded-[10px] border border-[var(--ad-ok)]/25 border-l-4 border-l-[var(--ad-ok)] bg-[var(--ad-surface)] px-4 py-3 text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {ts(toastMessage)}
                            </div>
                        )}

                        {revealedKey && (
                            <div className="rounded-[12px] border border-[var(--ad-warn)]/35 border-l-4 border-l-[var(--ad-warn)] bg-[var(--ad-surface)] p-4 sm:p-5 space-y-3">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-2 text-[var(--ad-warn)]">
                                        <Key size={16} weight="bold" aria-hidden="true" />
                                        <p className="text-xs font-bold">
                                            {t.dashboard.revealedKey.title.replace(
                                                '{env}',
                                                revealedKey.environment,
                                            )}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setRevealedKey(null)}
                                        aria-label={t.dashboard.revealedKey.dismissAria}
                                        className="rounded-[6px] p-1 text-[var(--ad-ink-muted)] hover:bg-[var(--ad-bg)] hover:text-[var(--ad-ink)] cursor-pointer"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <code className="flex-1 break-all rounded-[8px] bg-[#121110] px-3.5 py-2.5 font-mono text-xs text-[#FDE68A]">
                                        {revealedKey.key}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={() => void handleCopyKey()}
                                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#121110] px-3.5 text-xs font-semibold text-white hover:bg-[#24201D] cursor-pointer"
                                    >
                                        {copied ? (
                                            <Check size={14} weight="bold" aria-hidden="true" />
                                        ) : (
                                            <Copy size={14} aria-hidden="true" />
                                        )}
                                        {copied ? t.common.copied : t.common.copyKey}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('playground')}
                                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 text-xs font-semibold text-[var(--ad-ink)] hover:bg-[var(--ad-bg)] cursor-pointer"
                                    >
                                        <Lightning size={14} aria-hidden="true" />
                                        {t.dashboard.revealedKey.testPlayground}
                                    </button>
                                </div>
                            </div>
                        )}

                        {activeProject && activeEnv ? (
                            <>
                                {/* 4 Crisp Tabular-Nums KPI Strip */}
                                <section
                                    data-tour="kpi-strip"
                                    aria-label="KPIs"
                                    className="grid grid-cols-2 divide-y divide-[var(--ad-border)] overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] sm:divide-x lg:grid-cols-4 lg:divide-y-0"
                                >
                                    <div className="p-4 sm:p-5">
                                        <p className="text-xs font-medium text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.activeFlags}
                                        </p>
                                        <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--ad-ink)] tabular-nums">
                                            {enabledCount}
                                            <span className="text-sm font-medium text-[var(--ad-ink-muted)]">
                                                /{flags.length}
                                            </span>
                                        </p>
                                        <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.activeFlagsSub}
                                        </p>
                                    </div>

                                    <div className="p-4 sm:p-5">
                                        <p className="text-xs font-medium text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.snapshotVersion}
                                        </p>
                                        <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--ad-accent)] tabular-nums">
                                            v{activeEnv.snapshot_version}
                                        </p>
                                        <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.snapshotVersionSub}
                                        </p>
                                    </div>

                                    <div className="p-4 sm:p-5">
                                        <p className="text-xs font-medium text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.evaluations24h}
                                        </p>
                                        <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[var(--ad-ink)] tabular-nums">
                                            {formatNumber(metricsSummary.total_hits)}
                                        </p>
                                        <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.evaluations24hSub}
                                        </p>
                                    </div>

                                    <div className="p-4 sm:p-5">
                                        <p className="text-xs font-medium text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.throttledErrors}
                                        </p>
                                        <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums">
                                            <span className="text-[var(--ad-warn)]">
                                                {formatNumber(metricsSummary.total_blocked)}
                                            </span>
                                            <span className="mx-1 text-sm font-normal text-[var(--ad-ink-muted)]">
                                                /
                                            </span>
                                            <span className="text-[var(--ad-danger)]">
                                                {formatNumber(metricsSummary.total_errors)}
                                            </span>
                                        </p>
                                        <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                            {t.dashboard.kpis.throttledErrorsSub}
                                        </p>
                                    </div>
                                </section>

                                {/* Tab Content */}
                                {activeTab === 'flags' && (
                                    <section className="space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h2 className="font-display text-base font-bold text-[var(--ad-ink)]">
                                                    {t.dashboard.flags.heading} ({flags.length})
                                                </h2>
                                                <p className="text-xs text-[var(--ad-ink-muted)]">
                                                    {t.dashboard.flags.subtitle}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                data-tour="flags-new"
                                                onClick={() => setShowNewFlag((v) => !v)}
                                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#121110] px-3.5 text-xs font-semibold text-white hover:bg-[#24201D] cursor-pointer"
                                            >
                                                <Plus size={14} weight="bold" aria-hidden="true" />
                                                {t.dashboard.flags.newFlag}
                                            </button>
                                        </div>

                                        {showNewFlag && (
                                            <div className="rounded-[12px] border border-[var(--ad-accent)]/40 bg-[var(--ad-surface)] p-5">
                                                <div className="mb-4 flex items-center justify-between">
                                                    <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                                        {t.dashboard.flags.createTitle.replace(
                                                            '{env}',
                                                            activeEnv.name,
                                                        )}
                                                    </h3>
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowNewFlag(false)}
                                                        aria-label={t.common.close}
                                                        className="rounded-[6px] p-1 text-[var(--ad-ink-muted)] hover:bg-[var(--ad-bg)] hover:text-[var(--ad-ink)] cursor-pointer"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                                <Form
                                                    action={`/environments/${activeEnv.id}/flags`}
                                                    method="post"
                                                    onSuccess={() => setShowNewFlag(false)}
                                                    className="space-y-4"
                                                >
                                                    {({ errors, processing }) => (
                                                        <>
                                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-key"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {t.dashboard.flags.keyLabel}
                                                                    </label>
                                                                    <input
                                                                        id="flag-key"
                                                                        name="key"
                                                                        required
                                                                        placeholder={
                                                                            t.dashboard.flags
                                                                                .keyPlaceholder
                                                                        }
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                                                    />
                                                                    {errors.key && (
                                                                        <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                                            {ts(errors.key)}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-name"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {t.dashboard.flags.nameLabel}
                                                                    </label>
                                                                    <input
                                                                        id="flag-name"
                                                                        name="name"
                                                                        required
                                                                        placeholder={
                                                                            t.dashboard.flags
                                                                                .namePlaceholder
                                                                        }
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                                                    />
                                                                    {errors.name && (
                                                                        <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                                            {ts(errors.name)}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-kind"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {t.dashboard.flags.kindLabel}
                                                                    </label>
                                                                    <select
                                                                        id="flag-kind"
                                                                        name="kind"
                                                                        value={newFlagKind}
                                                                        onChange={(e) =>
                                                                            setNewFlagKind(
                                                                                e.target.value as
                                                                                    | 'boolean'
                                                                                    | 'multivariate',
                                                                            )
                                                                        }
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                                                    >
                                                                        <option value="boolean">
                                                                            boolean
                                                                        </option>
                                                                        <option value="multivariate">
                                                                            multivariate
                                                                        </option>
                                                                    </select>
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-default"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {
                                                                            t.dashboard.flags
                                                                                .defaultVarLabel
                                                                        }
                                                                    </label>
                                                                    <input
                                                                        id="flag-default"
                                                                        name="default_variation"
                                                                        defaultValue={
                                                                            newFlagKind ===
                                                                            'boolean'
                                                                                ? 'false'
                                                                                : 'control'
                                                                        }
                                                                        required
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                                                    />
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-rollout"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {
                                                                            t.dashboard.flags
                                                                                .rolloutLabel
                                                                        }
                                                                    </label>
                                                                    <input
                                                                        id="flag-rollout"
                                                                        name="rollout_percent"
                                                                        type="number"
                                                                        min={0}
                                                                        max={100}
                                                                        defaultValue={0}
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)] tabular-nums focus:border-[var(--ad-accent)]"
                                                                    />
                                                                </div>
                                                                <div className="space-y-1.5">
                                                                    <label
                                                                        htmlFor="flag-desc"
                                                                        className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                                    >
                                                                        {t.dashboard.flags.descLabel}
                                                                    </label>
                                                                    <input
                                                                        id="flag-desc"
                                                                        name="description"
                                                                        placeholder={
                                                                            t.dashboard.flags
                                                                                .descPlaceholder
                                                                        }
                                                                        className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 text-xs text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div className="flex justify-end gap-2 pt-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setShowNewFlag(false)
                                                                    }
                                                                    className="min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] px-3.5 text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                                                                >
                                                                    {t.common.cancel}
                                                                </button>
                                                                <button
                                                                    type="submit"
                                                                    disabled={processing}
                                                                    className="min-h-[38px] rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                                                                >
                                                                    {processing
                                                                        ? t.common.creating
                                                                        : t.dashboard.flags
                                                                              .createSubmit}
                                                                </button>
                                                            </div>
                                                        </>
                                                    )}
                                                </Form>
                                            </div>
                                        )}

                                        {flags.length === 0 ? (
                                            <div className="rounded-[12px] border border-dashed border-[var(--ad-border-strong)] bg-[var(--ad-surface)] py-14 text-center">
                                                <p className="text-sm font-semibold text-[var(--ad-ink)]">
                                                    {t.dashboard.flags.emptyTitle.replace(
                                                        '{env}',
                                                        activeEnv.name,
                                                    )}
                                                </p>
                                                <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                                    {t.dashboard.flags.emptySub}
                                                </p>
                                            </div>
                                        ) : (
                                            <div data-tour="flags-list" className="space-y-3">
                                                {flags.map((flag) => (
                                                    <FlagCard
                                                        key={flag.id}
                                                        flag={flag}
                                                        activeRollout={activeRolloutByFlag.get(
                                                            flag.id,
                                                        )}
                                                        otherEnvironments={(
                                                            activeProject.environments ?? []
                                                        ).filter((e) => e.id !== activeEnv.id)}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                )}

                                {activeTab === 'quotas' && (
                                    <QuotasPanel
                                        env={activeEnv}
                                        quotas={quotas}
                                        metricsSummary={metricsSummary}
                                        flagMetrics={flagMetrics}
                                        tenantUsage={tenantUsage}
                                        hourlyMetrics={hourlyMetrics}
                                    />
                                )}

                                {activeTab === 'playground' && (
                                    <PlaygroundPanel
                                        flags={flags}
                                        initialApiKey={sessionApiKey}
                                        evalEngineUrl={evalEngineUrl}
                                    />
                                )}

                                {activeTab === 'audit' && <AuditPanel auditLogs={auditLogs} />}

                                {activeTab === 'security' && (
                                    <SecurityWebhooksPanel
                                        project={activeProject}
                                        webhooks={webhooks}
                                        mfaEnabled={mfaEnabled}
                                        revealedWebhookSecret={revealedWebhookSecret}
                                        mfaSetup={mfaSetup}
                                        mfaRecoveryCodes={mfaRecoveryCodes}
                                        onDismissWebhookSecret={() =>
                                            setRevealedWebhookSecret(null)
                                        }
                                        onDismissRecoveryCodes={() => setMfaRecoveryCodes(null)}
                                    />
                                )}
                            </>
                        ) : (
                            <div className="rounded-[12px] border border-dashed border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-12 text-center">
                                <p className="text-sm font-semibold text-[var(--ad-ink)]">
                                    {t.dashboard.emptyProjects.title}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setShowNewProject(true)}
                                    className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] cursor-pointer"
                                >
                                    <Plus size={14} weight="bold" aria-hidden="true" />
                                    {t.dashboard.emptyProjects.cta}
                                </button>
                            </div>
                        )}
                    </main>
                </div>

                {/* New Project Modal */}
                {showNewProject && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="new-project-modal-title"
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#121110]/70 px-4"
                    >
                        <div className="w-full max-w-md rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-6 shadow-2xl">
                            <div className="flex items-center justify-between">
                                <h3
                                    id="new-project-modal-title"
                                    className="font-display text-base font-bold text-[var(--ad-ink)]"
                                >
                                    {t.dashboard.newProjectModal.title}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setShowNewProject(false)}
                                    aria-label={t.common.close}
                                    className="rounded-[6px] p-1 text-[var(--ad-ink-muted)] hover:bg-[var(--ad-bg)] hover:text-[var(--ad-ink)] cursor-pointer"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                            <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                {t.dashboard.newProjectModal.subtitle}
                            </p>
                            <Form
                                action="/projects"
                                method="post"
                                onSuccess={() => setShowNewProject(false)}
                                className="mt-5 space-y-4"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="proj-name"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.dashboard.newProjectModal.nameLabel}
                                            </label>
                                            <input
                                                id="proj-name"
                                                name="name"
                                                required
                                                placeholder={
                                                    t.dashboard.newProjectModal.namePlaceholder
                                                }
                                                className="w-full min-h-[40px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-2 text-sm text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                            />
                                            {errors.name && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.name)}
                                                </p>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="proj-slug"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.dashboard.newProjectModal.slugLabel}
                                            </label>
                                            <input
                                                id="proj-slug"
                                                name="slug"
                                                required
                                                placeholder={
                                                    t.dashboard.newProjectModal.slugPlaceholder
                                                }
                                                className="w-full min-h-[40px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-2 font-mono text-sm text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                            />
                                            {errors.slug && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.slug)}
                                                </p>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="proj-desc"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.dashboard.newProjectModal.descLabel}
                                            </label>
                                            <input
                                                id="proj-desc"
                                                name="description"
                                                placeholder={
                                                    t.dashboard.newProjectModal.descPlaceholder
                                                }
                                                className="w-full min-h-[40px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-2 text-sm text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                            />
                                        </div>
                                        <div className="flex justify-end gap-2 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setShowNewProject(false)}
                                                className="min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] px-3.5 text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                                            >
                                                {t.common.cancel}
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                className="min-h-[38px] rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                                            >
                                                {processing
                                                    ? t.common.creating
                                                    : t.dashboard.newProjectModal.submit}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
