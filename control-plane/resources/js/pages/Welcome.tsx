import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CaretDown,
    Check,
    Cpu,
    Database,
    GitBranch,
    Lightning,
    List,
    X,
} from '@phosphor-icons/react';
import { m } from 'motion/react';
import { useEffect, useState } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/i18n/LocaleContext';

interface Props {
    laravelVersion: string;
    evalEngineUrl: string;
}

type NodeKey = 'control' | 'bus' | 'engine';
type RoleKey = 'product' | 'sre' | 'billing';
type SimPlan = 'free' | 'pro' | 'enterprise';

const ROLE_CODE_SAMPLES: Record<RoleKey, string> = {
    product: `{
  "flag": "ai-checkout",
  "variation": "checkout-v2",
  "reason": "rollout_bucket_match",
  "bucket": 34,
  "snapshot_version": 14,
  "latency_ms": 0.42
}`,
    sre: `workflow: progressive_rollout("ai-checkout")
  step[0]: 10%  -> err_rate 0.3% <= 5% (OK)
  step[1]: 25%  -> err_rate 0.6% <= 5% (OK)
  step[2]: 50%  -> err_rate 6.1% >  5% (AUTO-ABORT -> 0%)
audit_log#842:
  action: "rollout.aborted"
  rollback: POST /audit-logs/842/rollback`,
    billing: `HTTP/1.1 200 OK
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 1
X-Quota-Used: 19
X-Snapshot-Version: 14

-- 21st parallel request inside same 60s window --
HTTP/1.1 429 Too Many Requests
Retry-After: 41
{"error":"rate_limit_exceeded","plan":"free"}`,
};

export default function Welcome({ laravelVersion, evalEngineUrl }: Props) {
    const { locale, t } = useLocale();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Interactive Hero Product Stage state
    const [simEnabled, setSimEnabled] = useState(true);
    const [simRollout, setSimRollout] = useState(50);
    const [simPlan, setSimPlan] = useState<SimPlan>('pro');
    const [simExhausted, setSimExhausted] = useState(false);

    // Interactive Topology Patch state
    const [activeNode, setActiveNode] = useState<NodeKey>('engine');

    // Role workflow tab state
    const [activeRole, setActiveRole] = useState<RoleKey>('product');

    // FAQ open index
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    // Compute live simulated Rust engine response (deterministic bucket 34 for user-42)
    const userBucket = 34;
    const isQuotaBlocked = simPlan === 'free' && simExhausted;
    const evalStatus = isQuotaBlocked ? 429 : 200;
    const evalVariation = !simEnabled
        ? 'false'
        : isQuotaBlocked
          ? 'throttled'
          : simPlan === 'enterprise' || userBucket < simRollout
            ? 'true'
            : 'false';
    const evalReason = isQuotaBlocked
        ? t.welcome.hero.stageReasonQuota
        : !simEnabled
          ? t.welcome.hero.stageReasonDisabled
          : simPlan === 'enterprise'
            ? t.welcome.hero.stageReasonRule
            : userBucket < simRollout
              ? `${t.welcome.hero.stageReasonRollout} (${userBucket} < ${simRollout})`
              : `bucket ${userBucket} >= ${simRollout} -> default`;
    const evalQuotaDisplay =
        simPlan === 'free'
            ? isQuotaBlocked
                ? '0 / 20 RPM'
                : '14 / 20 RPM'
            : simPlan === 'pro'
              ? '286 / 300 RPM'
              : '4.991 / 5.000 RPM';

    const cleanEngineHost = evalEngineUrl.replace(/^https?:\/\//, '');
    const selectedNode = t.welcome.topology.nodes[activeNode];
    const selectedRole = t.welcome.roles.tabs[activeRole];

    return (
        <>
            <Head title={t.meta.welcomeTitle} />
            <div className="min-h-[100dvh] bg-[var(--ad-bg)] text-[var(--ad-ink)] flex flex-col">
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[8px] focus:bg-[var(--ad-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
                >
                    {t.common.skipToContent}
                </a>

                {/* Single-line Obsidian Navbar */}
                <header className="sticky top-0 z-30 h-[68px] border-b border-white/10 bg-[#121110]/95 backdrop-blur-md">
                    <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-5 lg:px-10">
                        <Link href="/" className="shrink-0">
                            <BrandMark tone="light" />
                        </Link>

                        <nav
                            aria-label={
                                locale === 'pt-BR' ? 'Navegação principal' : 'Primary navigation'
                            }
                            className="hidden items-center gap-7 text-[13px] font-medium text-[#A9B2C5] lg:flex"
                        >
                            <a
                                href="#arquitetura"
                                className="hover:text-white whitespace-nowrap"
                            >
                                {t.welcome.nav.architecture}
                            </a>
                            <a
                                href="#fluxos"
                                className="hover:text-white whitespace-nowrap"
                            >
                                {t.welcome.nav.workflows}
                            </a>
                            <a
                                href="#recursos"
                                className="hover:text-white whitespace-nowrap"
                            >
                                {t.welcome.nav.capabilities}
                            </a>
                            <a
                                href="#benchmarks"
                                className="hover:text-white whitespace-nowrap"
                            >
                                {t.welcome.nav.benchmarks}
                            </a>
                            <a
                                href="#faq"
                                className="hover:text-white whitespace-nowrap"
                            >
                                {t.welcome.nav.faq}
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            <LanguageToggle variant="dark" />

                            <Link
                                href="/login"
                                className="hidden min-h-[38px] items-center rounded-[8px] px-3.5 text-[13px] font-medium text-[#E7E1D8] hover:bg-white/[0.06] hover:text-white whitespace-nowrap sm:inline-flex"
                            >
                                {t.common.signIn}
                            </Link>

                            <Link
                                href="/register"
                                className="hidden min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap sm:inline-flex"
                            >
                                {t.common.createWorkspace}
                                <ArrowRight size={14} weight="bold" aria-hidden="true" />
                            </Link>

                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((v) => !v)}
                                aria-expanded={mobileMenuOpen}
                                aria-label={
                                    mobileMenuOpen ? t.common.closeMenu : t.common.openMenu
                                }
                                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-white/15 text-white lg:hidden cursor-pointer"
                            >
                                {mobileMenuOpen ? <X size={18} /> : <List size={18} />}
                            </button>
                        </div>
                    </div>

                    {mobileMenuOpen && (
                        <div className="border-b border-white/10 bg-[#0D1018] px-5 py-4 lg:hidden">
                            <div className="flex flex-col gap-1 text-sm font-medium text-[#E7E1D8]">
                                <a
                                    href="#arquitetura"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-[8px] px-3 py-2.5 hover:bg-white/[0.06]"
                                >
                                    {t.welcome.nav.architecture}
                                </a>
                                <a
                                    href="#fluxos"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-[8px] px-3 py-2.5 hover:bg-white/[0.06]"
                                >
                                    {t.welcome.nav.workflows}
                                </a>
                                <a
                                    href="#recursos"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-[8px] px-3 py-2.5 hover:bg-white/[0.06]"
                                >
                                    {t.welcome.nav.capabilities}
                                </a>
                                <a
                                    href="#benchmarks"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-[8px] px-3 py-2.5 hover:bg-white/[0.06]"
                                >
                                    {t.welcome.nav.benchmarks}
                                </a>
                                <a
                                    href="#faq"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-[8px] px-3 py-2.5 hover:bg-white/[0.06]"
                                >
                                    {t.welcome.nav.faq}
                                </a>
                                <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                                    <Link
                                        href="/login"
                                        className="flex min-h-[44px] items-center justify-center rounded-[8px] border border-white/15 text-white"
                                    >
                                        {t.common.signIn}
                                    </Link>
                                    <Link
                                        href="/register"
                                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] font-semibold text-white"
                                    >
                                        {t.common.createWorkspace}
                                        <ArrowRight size={14} weight="bold" aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}
                </header>

                <main id="main-content" className="flex-1">
                    {/* SECTION 1: M02 Product Stage First — Obsidian-to-Paper Split Hero */}
                    <section className="relative overflow-x-clip">
                        {/* Obsidian top backdrop covering hero copy + upper half of product stage */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-[76%] bg-[#121110] sm:h-[72%]"
                        >
                            <div className="ad-dot-grid-dark absolute inset-0 opacity-45" />
                            <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
                        </div>

                        <div className="relative mx-auto max-w-7xl px-5 pt-10 pb-14 lg:px-10 lg:pt-14 lg:pb-16">
                            {/* Hero Copy */}
                            <div className="mx-auto max-w-4xl text-center">
                                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#BAC5DE]">
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ad-accent)]" />
                                    {t.welcome.hero.eyebrow}
                                </span>

                                <m.h1
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                    className="mt-5 font-display text-[clamp(2.05rem,4.05vw,3.45rem)] font-bold leading-[1.07] tracking-[-0.035em] text-white"
                                >
                                    <span className="block">{t.welcome.hero.titleLine1}</span>
                                    <span className="block text-[#9DA9C6]">
                                        {t.welcome.hero.titleLine2}
                                    </span>
                                </m.h1>

                                <p className="mx-auto mt-4 max-w-[60ch] text-[15px] leading-relaxed text-[#A5B0C7] sm:text-base">
                                    {t.welcome.hero.subtitle}
                                </p>

                                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                                    <Link
                                        href="/register"
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--ad-accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap"
                                    >
                                        {t.welcome.hero.primaryCta}
                                        <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                    </Link>
                                    <Link
                                        href="/login"
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-white/18 bg-white/[0.04] px-5 text-sm font-medium text-white hover:bg-white/[0.09] whitespace-nowrap"
                                    >
                                        {t.welcome.hero.secondaryCta}
                                    </Link>
                                </div>
                            </div>

                            {/* Interactive Product Stage crossing the Obsidian-to-Paper seam */}
                            <m.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                                className="mt-10 overflow-hidden rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] shadow-[0_28px_70px_-28px_rgba(9,11,16,0.42)]"
                            >
                                {/* Window Chrome */}
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ad-border)] bg-[#FAFBFD] px-5 py-3">
                                    <div className="flex items-center gap-3">
                                        <span className="font-mono text-xs font-semibold text-[var(--ad-ink)]">
                                            {t.welcome.hero.stageLabel}
                                        </span>
                                        <span className="h-3.5 w-px bg-[var(--ad-border-strong)]" />
                                        <span className="font-mono text-[11px] text-[var(--ad-ink-muted)]">
                                            {t.welcome.hero.stageEnv}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 font-mono text-[11px]">
                                        <span className="inline-flex items-center gap-1.5 text-[var(--ad-ok)] font-medium">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ad-ok)]" />
                                            {t.welcome.hero.stageSyncBadge}
                                        </span>
                                        <span className="hidden text-[var(--ad-ink-muted)] sm:inline">
                                            Go {laravelVersion} -&gt; Rust ({cleanEngineHost})
                                        </span>
                                    </div>
                                </div>

                                {/* Split Interactive Controls (Paper) vs Live Decision (Obsidian) */}
                                <div className="grid grid-cols-1 lg:grid-cols-12">
                                    <div className="p-5 sm:p-6 lg:col-span-7 lg:border-r lg:border-[var(--ad-border)] space-y-5">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-sm font-semibold text-[var(--ad-ink)]">
                                                        {t.welcome.hero.stageFlagName}
                                                    </span>
                                                    <span className="rounded-[5px] border border-[var(--ad-border)] bg-[var(--ad-bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--ad-ink-muted)]">
                                                        boolean
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-[var(--ad-ink-muted)]">
                                                    {t.welcome.hero.stageInteractiveHint}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setSimEnabled((v) => !v)}
                                                aria-pressed={simEnabled}
                                                className={`inline-flex h-9 items-center gap-2 rounded-[8px] border px-3.5 font-mono text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                                                    simEnabled
                                                        ? 'border-[var(--ad-ok)]/30 bg-[var(--ad-ok-soft)] text-[var(--ad-ok)]'
                                                        : 'border-[var(--ad-border-strong)] bg-[var(--ad-bg)] text-[var(--ad-ink-muted)]'
                                                }`}
                                            >
                                                <span
                                                    className={`h-2 w-2 rounded-full ${
                                                        simEnabled
                                                            ? 'bg-[var(--ad-ok)]'
                                                            : 'bg-[var(--ad-ink-muted)]'
                                                    }`}
                                                />
                                                {simEnabled
                                                    ? t.welcome.hero.stageStatusOn
                                                    : t.welcome.hero.stageStatusOff}
                                            </button>
                                        </div>

                                        {/* Rollout Slider + Dot Matrix Meter */}
                                        <div className="border-t border-[var(--ad-border)] pt-4 space-y-2.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <label
                                                    htmlFor="hero-rollout-range"
                                                    className="font-medium text-[var(--ad-ink)]"
                                                >
                                                    {t.welcome.hero.stageRolloutLabel}
                                                </label>
                                                <span className="font-mono font-semibold text-[var(--ad-accent)] tabular-nums">
                                                    {simRollout}%
                                                </span>
                                            </div>
                                            <input
                                                id="hero-rollout-range"
                                                type="range"
                                                min={0}
                                                max={100}
                                                step={5}
                                                value={simRollout}
                                                onChange={(e) =>
                                                    setSimRollout(Number(e.target.value))
                                                }
                                                className="w-full accent-[var(--ad-accent)] cursor-pointer"
                                            />
                                            <div
                                                className="grid grid-cols-20 gap-1 pt-0.5"
                                                aria-hidden="true"
                                            >
                                                {Array.from({ length: 20 }).map((_, idx) => {
                                                    const threshold = (idx + 1) * 5;
                                                    const active =
                                                        simEnabled && threshold <= simRollout;
                                                    return (
                                                        <span
                                                            key={idx}
                                                            className={`h-1.5 rounded-[2px] ${
                                                                active
                                                                    ? 'bg-[var(--ad-accent)]'
                                                                    : 'bg-[var(--ad-surface-subtle)]'
                                                            }`}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Tenant Plan Selector + Burst 429 Toggle */}
                                        <div className="border-t border-[var(--ad-border)] pt-4 flex flex-wrap items-center justify-between gap-3">
                                            <div className="space-y-1.5">
                                                <span className="block text-xs font-medium text-[var(--ad-ink)]">
                                                    {t.welcome.hero.stagePlanLabel}
                                                </span>
                                                <div
                                                    role="group"
                                                    aria-label={t.welcome.hero.stagePlanLabel}
                                                    className="inline-flex rounded-[8px] border border-[var(--ad-border)] bg-[var(--ad-bg)] p-0.5"
                                                >
                                                    {(['free', 'pro', 'enterprise'] as const).map(
                                                        (p) => (
                                                            <button
                                                                key={p}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSimPlan(p);
                                                                    if (p !== 'free') {
                                                                        setSimExhausted(false);
                                                                    }
                                                                }}
                                                                aria-pressed={simPlan === p}
                                                                className={`min-h-[34px] rounded-[6px] px-3 font-mono text-xs font-medium cursor-pointer ${
                                                                    simPlan === p
                                                                        ? 'bg-[var(--ad-surface)] text-[var(--ad-ink)] shadow-xs'
                                                                        : 'text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)]'
                                                                }`}
                                                            >
                                                                {p}
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSimPlan('free');
                                                    setSimExhausted((v) => !v);
                                                }}
                                                aria-pressed={isQuotaBlocked}
                                                className={`h-9 rounded-[8px] border px-3 font-mono text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                                                    isQuotaBlocked
                                                        ? 'border-[var(--ad-warn)]/40 bg-[var(--ad-warn-soft)] text-[var(--ad-warn)]'
                                                        : 'border-[var(--ad-border-strong)] bg-[var(--ad-surface)] text-[var(--ad-ink)] hover:bg-[var(--ad-bg)]'
                                                }`}
                                            >
                                                {isQuotaBlocked
                                                    ? 'HTTP 429 ON'
                                                    : locale === 'pt-BR'
                                                      ? 'Simular burst 429'
                                                      : 'Simulate 429 burst'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Right pane: Live Decision Output */}
                                    <div className="bg-[#0B0E16] p-5 text-[#E8EDF7] sm:p-6 lg:col-span-5 flex flex-col justify-between gap-4">
                                        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                                            <span className="font-mono text-xs font-semibold text-white">
                                                {t.welcome.hero.stageEvalTitle}
                                            </span>
                                            <span
                                                className={`rounded-[5px] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                                                    evalStatus === 200
                                                        ? 'bg-[#0F7658]/25 text-[#5EEAD4]'
                                                        : 'bg-[#B45309]/30 text-[#FCD34D]'
                                                }`}
                                            >
                                                HTTP {evalStatus}
                                            </span>
                                        </div>

                                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs">
                                            <div>
                                                <dt className="text-[10px] uppercase tracking-wider text-[#8C98B4]">
                                                    {t.welcome.hero.stageVariation}
                                                </dt>
                                                <dd className="mt-1 text-sm font-semibold text-white">
                                                    {evalVariation}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[10px] uppercase tracking-wider text-[#8C98B4]">
                                                    {t.welcome.hero.stageLatency}
                                                </dt>
                                                <dd className="mt-1 text-sm font-semibold text-[#FB923C] tabular-nums">
                                                    0.48 ms
                                                </dd>
                                            </div>
                                            <div className="col-span-2">
                                                <dt className="text-[10px] uppercase tracking-wider text-[#8C98B4]">
                                                    {t.welcome.hero.stageReason}
                                                </dt>
                                                <dd className="mt-1 text-xs text-[#E7E1D8]">
                                                    {evalReason}
                                                </dd>
                                            </div>
                                            <div className="col-span-2 border-t border-white/10 pt-3 flex items-center justify-between">
                                                <span className="text-[10px] uppercase tracking-wider text-[#8C98B4]">
                                                    {t.welcome.hero.stageQuota}
                                                </span>
                                                <span className="text-xs font-semibold tabular-nums text-white">
                                                    {evalQuotaDisplay}
                                                </span>
                                            </div>
                                        </dl>
                                    </div>
                                </div>
                            </m.div>
                        </div>
                    </section>

                    {/* SECTION 2: Interactive 3-Node Split-Plane Live Patch */}
                    <section
                        id="arquitetura"
                        className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20"
                    >
                        <div className="max-w-2xl">
                            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ad-ink)] sm:text-4xl">
                                {t.welcome.topology.title}
                            </h2>
                            <p className="mt-3 text-[15px] leading-relaxed text-[var(--ad-ink-muted)]">
                                {t.welcome.topology.subtitle}
                            </p>
                        </div>

                        <div className="mt-10 overflow-hidden rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)]">
                            {/* Node selector bar */}
                            <div className="grid grid-cols-1 divide-y divide-[var(--ad-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
                                {(
                                    [
                                        { key: 'control', icon: GitBranch },
                                        { key: 'bus', icon: Database },
                                        { key: 'engine', icon: Lightning },
                                    ] as const
                                ).map(({ key, icon: Icon }) => {
                                    const node = t.welcome.topology.nodes[key];
                                    const active = activeNode === key;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => setActiveNode(key)}
                                            aria-pressed={active}
                                            className={`relative flex flex-col items-start gap-2 p-5 text-left cursor-pointer ${
                                                active
                                                    ? 'bg-[#121110] text-white'
                                                    : 'bg-[var(--ad-surface)] text-[var(--ad-ink)] hover:bg-[var(--ad-bg)]'
                                            }`}
                                        >
                                            <div className="flex w-full items-center justify-between">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider ${
                                                        active
                                                            ? 'text-[#FB923C]'
                                                            : 'text-[var(--ad-ink-muted)]'
                                                    }`}
                                                >
                                                    <Icon size={14} weight="bold" aria-hidden="true" />
                                                    {node.tag}
                                                </span>
                                                <span
                                                    className={`font-mono text-xs tabular-nums ${
                                                        active
                                                            ? 'text-[#BAC5DE]'
                                                            : 'text-[var(--ad-ink-muted)]'
                                                    }`}
                                                >
                                                    {node.port}
                                                </span>
                                            </div>
                                            <span className="font-display text-lg font-bold tracking-[-0.02em]">
                                                {node.title}
                                            </span>
                                            {active && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute inset-x-0 bottom-0 h-[3px] bg-[var(--ad-accent)]"
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Selected Node Contract Details */}
                            <div className="border-t border-[var(--ad-border)] bg-[#FAFBFD] p-6 sm:p-8">
                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                                    <div className="lg:col-span-5 space-y-2">
                                        <p className="font-mono text-xs font-semibold text-[var(--ad-accent)]">
                                            {selectedNode.tag} · {selectedNode.port}
                                        </p>
                                        <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-[var(--ad-ink)]">
                                            {selectedNode.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-[var(--ad-ink-muted)]">
                                            {selectedNode.summary}
                                        </p>
                                    </div>
                                    <ul className="lg:col-span-7 space-y-3 border-t border-[var(--ad-border)] pt-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                                        {selectedNode.bullets.map((item) => (
                                            <li
                                                key={item}
                                                className="flex items-start gap-2.5 text-sm text-[var(--ad-ink)]"
                                            >
                                                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[var(--ad-accent-soft)] text-[var(--ad-accent)]">
                                                    <Check size={12} weight="bold" aria-hidden="true" />
                                                </span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* SECTION 3: Role / Workflow Tabs with Spring Pill */}
                    <section
                        id="fluxos"
                        className="border-y border-[var(--ad-border)] bg-[var(--ad-surface)] py-16 lg:py-20"
                    >
                        <div className="mx-auto max-w-7xl px-5 lg:px-10">
                            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                                <div className="max-w-xl">
                                    <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ad-ink)] sm:text-4xl">
                                        {t.welcome.roles.title}
                                    </h2>
                                    <p className="mt-2.5 text-[15px] text-[var(--ad-ink-muted)]">
                                        {t.welcome.roles.subtitle}
                                    </p>
                                </div>

                                <div
                                    role="tablist"
                                    aria-label={t.welcome.nav.workflows}
                                    className="inline-flex flex-wrap gap-1 rounded-[10px] border border-[var(--ad-border)] bg-[var(--ad-bg)] p-1"
                                >
                                    {(['product', 'sre', 'billing'] as const).map((role) => {
                                        const active = activeRole === role;
                                        return (
                                            <button
                                                key={role}
                                                type="button"
                                                role="tab"
                                                aria-selected={active}
                                                onClick={() => setActiveRole(role)}
                                                className={`relative h-9 rounded-[7px] px-3.5 text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                                                    active
                                                        ? 'text-white'
                                                        : 'text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)]'
                                                }`}
                                            >
                                                {active && (
                                                    <m.span
                                                        layoutId="role-pill"
                                                        transition={{
                                                            type: 'spring',
                                                            stiffness: 340,
                                                            damping: 30,
                                                        }}
                                                        className="absolute inset-0 rounded-[7px] bg-[#121110]"
                                                    />
                                                )}
                                                <span className="relative z-10">
                                                    {t.welcome.roles.tabs[role].label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                                <div className="lg:col-span-6 space-y-4">
                                    <h3 className="font-display text-2xl font-bold leading-snug tracking-[-0.025em] text-[var(--ad-ink)]">
                                        {selectedRole.headline}
                                    </h3>
                                    <p className="text-[15px] leading-relaxed text-[var(--ad-ink-muted)]">
                                        {selectedRole.body}
                                    </p>
                                    <ul className="space-y-2.5 pt-2">
                                        {selectedRole.points.map((pt) => (
                                            <li
                                                key={pt}
                                                className="flex items-start gap-2.5 text-sm text-[var(--ad-ink)]"
                                            >
                                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ad-accent)]" />
                                                <span>{pt}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="lg:col-span-6 overflow-hidden rounded-[12px] border border-[var(--ad-border-strong)] bg-[#121110] text-[#F3EFEA]">
                                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 font-mono text-[11px] text-[#9AA6C0]">
                                        <span>{selectedRole.codeLabel}</span>
                                        <span className="inline-flex items-center gap-1 text-[#FB923C]">
                                            <Cpu size={13} aria-hidden="true" />
                                            live contract
                                        </span>
                                    </div>
                                    <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E2E8F5]">
                                        <code>{ROLE_CODE_SAMPLES[activeRole]}</code>
                                    </pre>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* SECTION 4: Architectural 2x2 Matrix with Corner Ticks */}
                    <section
                        id="recursos"
                        className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20"
                    >
                        <div className="max-w-2xl">
                            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ad-accent)]">
                                {t.welcome.capabilities.eyebrow}
                            </p>
                            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ad-ink)] sm:text-4xl">
                                {t.welcome.capabilities.title}
                            </h2>
                            <p className="mt-2.5 text-[15px] text-[var(--ad-ink-muted)]">
                                {t.welcome.capabilities.subtitle}
                            </p>
                        </div>

                        <div className="mt-10 grid grid-cols-1 border-t border-l border-[var(--ad-border-strong)] bg-[var(--ad-surface)] md:grid-cols-2">
                            {t.welcome.capabilities.items.map((item) => (
                                <article
                                    key={item.key}
                                    className="ad-corner-ticks flex flex-col justify-between gap-6 border-r border-b border-[var(--ad-border-strong)] p-6 sm:p-8"
                                >
                                    <div className="space-y-3">
                                        <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--ad-ink-muted)]">
                                            {item.key}
                                        </span>
                                        <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ad-ink)]">
                                            {item.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-[var(--ad-ink-muted)]">
                                            {item.body}
                                        </p>
                                    </div>
                                    <p className="border-t border-[var(--ad-border)] pt-3 font-mono text-xs text-[var(--ad-accent)]">
                                        {item.spec}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* SECTION 5: Measured Local Benchmarks (Obsidian Contrast Band) */}
                    <section id="benchmarks" className="bg-[#121110] py-16 text-white lg:py-22">
                        <div className="mx-auto max-w-7xl px-5 lg:px-10">
                            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                                <div className="lg:col-span-5 space-y-5">
                                    <h2 className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.03em] sm:text-4xl">
                                        <span className="text-white">
                                            {t.welcome.benchmarks.titleLead}{' '}
                                        </span>
                                        <span className="text-[#96A2BD]">
                                            {t.welcome.benchmarks.titleMuted}
                                        </span>
                                    </h2>
                                    <p className="text-sm leading-relaxed text-[#9AA5BE]">
                                        {t.welcome.benchmarks.footnote}
                                    </p>
                                </div>

                                <div className="lg:col-span-7 divide-y divide-white/10 border-y border-white/10">
                                    {t.welcome.benchmarks.metrics.map((metric) => (
                                        <div
                                            key={metric.label}
                                            className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-12 sm:items-center"
                                        >
                                            <div className="sm:col-span-7 space-y-1">
                                                <p className="text-sm font-semibold text-white">
                                                    {metric.label}
                                                </p>
                                                <p className="text-xs text-[#98A4BD]">
                                                    {metric.detail}
                                                </p>
                                            </div>
                                            <div className="sm:col-span-5 sm:text-right space-y-2">
                                                <p className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                                                    {metric.value}
                                                </p>
                                                <div
                                                    className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                                                    aria-hidden="true"
                                                >
                                                    <div
                                                        className="h-full rounded-full bg-[var(--ad-accent)]"
                                                        style={{ width: `${metric.fillPercent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* SECTION 6: Technical FAQ */}
                    <section
                        id="faq"
                        className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20"
                    >
                        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                            <div className="lg:col-span-4 space-y-2.5">
                                <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ad-ink)]">
                                    {t.welcome.faq.title}
                                </h2>
                                <p className="text-sm leading-relaxed text-[var(--ad-ink-muted)]">
                                    {t.welcome.faq.subtitle}
                                </p>
                            </div>

                            <div className="lg:col-span-8 divide-y divide-[var(--ad-border-strong)] border-y border-[var(--ad-border-strong)]">
                                {t.welcome.faq.items.map((item, idx) => {
                                    const open = openFaq === idx;
                                    return (
                                        <div key={item.q}>
                                            <button
                                                type="button"
                                                onClick={() => setOpenFaq(open ? null : idx)}
                                                aria-expanded={open}
                                                className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left font-display text-base font-semibold text-[var(--ad-ink)] cursor-pointer hover:text-[var(--ad-accent)]"
                                            >
                                                <span>{item.q}</span>
                                                <CaretDown
                                                    size={18}
                                                    weight="bold"
                                                    aria-hidden="true"
                                                    className={`shrink-0 text-[var(--ad-ink-muted)] transition-transform ${
                                                        open ? 'rotate-180' : ''
                                                    }`}
                                                />
                                            </button>
                                            {open && (
                                                <p className="pb-5 text-sm leading-relaxed text-[var(--ad-ink-muted)]">
                                                    {item.a}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                </main>

                {/* Monumental Watermark Obsidian Footer (Layout Pattern #8.2) */}
                <footer className="relative overflow-hidden bg-[#121110] pt-14 text-white">
                    <div className="mx-auto max-w-7xl px-5 lg:px-10">
                        <div className="flex flex-col gap-6 border-b border-white/10 pb-12 lg:flex-row lg:items-end lg:justify-between">
                            <div className="max-w-xl space-y-2">
                                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                                    {t.welcome.footer.ctaHeadline}
                                </h2>
                                <p className="text-sm text-[#9CA7C0]">
                                    {t.welcome.footer.ctaSub}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href="/register"
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--ad-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap"
                                >
                                    {t.common.createWorkspace}
                                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                </Link>
                                <Link
                                    href="/login"
                                    className="inline-flex min-h-[44px] items-center rounded-[10px] border border-white/15 px-5 text-sm font-medium text-white hover:bg-white/[0.06] whitespace-nowrap"
                                >
                                    {t.common.signIn}
                                </Link>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-8 py-10 text-sm sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-3">
                                <BrandMark tone="light" />
                                <p className="text-xs leading-relaxed text-[#9CA7C0]">
                                    {t.welcome.footer.stackNote}
                                </p>
                            </div>

                            <div className="space-y-2.5">
                                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#8E9AB4]">
                                    {t.welcome.footer.colProduct}
                                </h3>
                                <ul className="space-y-2 text-[#D2DAE9]">
                                    <li>
                                        <a href="#arquitetura" className="hover:text-white">
                                            {t.welcome.nav.architecture}
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#fluxos" className="hover:text-white">
                                            {t.welcome.nav.workflows}
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#recursos" className="hover:text-white">
                                            {t.welcome.nav.capabilities}
                                        </a>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-2.5">
                                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#8E9AB4]">
                                    {t.welcome.footer.colEngine}
                                </h3>
                                <ul className="space-y-2 text-[#D2DAE9]">
                                    <li>
                                        <a href="#benchmarks" className="hover:text-white">
                                            {t.welcome.nav.benchmarks}
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#faq" className="hover:text-white">
                                            {t.welcome.nav.faq}
                                        </a>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-2.5">
                                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#8E9AB4]">
                                    {t.welcome.footer.colAccess}
                                </h3>
                                <ul className="space-y-2 text-[#D2DAE9]">
                                    <li>
                                        <Link href="/login" className="hover:text-white">
                                            {t.common.signIn}
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/register" className="hover:text-white">
                                            {t.common.createWorkspace}
                                        </Link>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-5 text-xs text-[#8C98B4]">
                            <span>{t.welcome.footer.rights}</span>
                            <span className="font-mono">
                                Go {laravelVersion} · Rust ({cleanEngineHost})
                            </span>
                        </div>
                    </div>

                    {/* Monumental Cropped Wordmark */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none select-none overflow-hidden pt-2 text-center leading-[0.82]"
                    >
                        <span className="block font-display text-[clamp(3.75rem,16vw,13.5rem)] font-extrabold tracking-[-0.055em] text-white/[0.06]">
                            FLAGFORGE
                        </span>
                    </div>
                </footer>
            </div>
        </>
    );
}
