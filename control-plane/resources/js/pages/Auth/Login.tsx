import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, Check, Eye, EyeSlash } from '@phosphor-icons/react';
import { useState } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/i18n/LocaleContext';

export default function Login() {
    const { t, ts } = useLocale();
    const [showPassword, setShowPassword] = useState(false);

    return (
        <>
            <Head title={t.meta.loginTitle} />
            <div className="min-h-[100dvh] grid grid-cols-1 bg-[var(--ad-bg)] lg:grid-cols-12">
                {/* Obsidian Editorial Side Panel */}
                <aside className="relative hidden overflow-hidden bg-[#121110] p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
                    <div aria-hidden="true" className="ad-dot-grid-dark absolute inset-0 opacity-45" />
                    <div className="relative flex items-center justify-between">
                        <Link href="/">
                            <BrandMark tone="light" />
                        </Link>
                        <span className="font-mono text-[11px] text-[#98A4BD]">v1 · Control Plane</span>
                    </div>

                    <div className="relative my-auto space-y-6 py-10">
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#FB923C]">
                            {t.auth.sideEyebrow}
                        </p>
                        <h2 className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-white">
                            {t.auth.sideTitle}
                        </h2>
                        <p className="text-sm leading-relaxed text-[#A3AEC6]">{t.auth.sideBody}</p>
                        <ul className="space-y-3 pt-2">
                            {t.auth.sidePoints.map((pt) => (
                                <li
                                    key={pt}
                                    className="flex items-start gap-2.5 text-sm text-[#D6DDF0]"
                                >
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-white/10 text-[#FB923C]">
                                        <Check size={12} weight="bold" aria-hidden="true" />
                                    </span>
                                    <span>{pt}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="relative font-mono text-xs text-[#8995AF]">
                        Laravel Go :8000 -&gt; Redis Lua -&gt; Laravel Rust :8001
                    </p>
                </aside>

                {/* Crisp Paper Form Column */}
                <main className="flex flex-col justify-between px-5 py-6 sm:px-10 lg:col-span-7 lg:py-8">
                    <div className="flex items-center justify-between gap-4">
                        <Link href="/" className="lg:hidden">
                            <BrandMark tone="dark" />
                        </Link>
                        <Link
                            href="/"
                            className="hidden text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] lg:inline"
                        >
                            &larr; {t.common.returnHome}
                        </Link>
                        <LanguageToggle variant="light" />
                    </div>

                    <div className="mx-auto my-auto w-full max-w-md py-10">
                        <div className="rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-7 sm:p-8 shadow-[0_12px_36px_-18px_rgba(9,11,16,0.16)]">
                            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--ad-ink)]">
                                {t.auth.login.title}
                            </h1>
                            <p className="mt-1.5 text-sm text-[var(--ad-ink-muted)]">
                                {t.auth.login.subtitle}
                            </p>

                            <Form action="/login" method="post" className="mt-6 space-y-4">
                                {({ errors, processing }) => (
                                    <>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="email"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.auth.login.emailLabel}
                                            </label>
                                            <input
                                                id="email"
                                                name="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 py-2 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                placeholder={t.auth.login.emailPlaceholder}
                                            />
                                            {errors.email && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.email)}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="password"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.auth.login.passwordLabel}
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="password"
                                                    name="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoComplete="current-password"
                                                    required
                                                    className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] py-2 pl-3.5 pr-11 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                    placeholder={t.auth.login.passwordPlaceholder}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((v) => !v)}
                                                    aria-label={
                                                        showPassword
                                                            ? t.common.hidePassword
                                                            : t.common.showPassword
                                                    }
                                                    aria-pressed={showPassword}
                                                    className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--ad-ink-muted)] hover:bg-[var(--ad-bg)] hover:text-[var(--ad-ink)] cursor-pointer"
                                                >
                                                    {showPassword ? (
                                                        <EyeSlash size={16} aria-hidden="true" />
                                                    ) : (
                                                        <Eye size={16} aria-hidden="true" />
                                                    )}
                                                </button>
                                            </div>
                                            {errors.password && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.password)}
                                                </p>
                                            )}
                                        </div>

                                        <label
                                            htmlFor="remember"
                                            className="flex min-h-[36px] items-center gap-2.5 text-sm text-[var(--ad-ink-muted)] cursor-pointer"
                                        >
                                            <input
                                                id="remember"
                                                type="checkbox"
                                                name="remember"
                                                value="true"
                                                className="h-4 w-4 rounded border-[var(--ad-border-strong)] accent-[var(--ad-accent)]"
                                            />
                                            {t.auth.login.rememberLabel}
                                        </label>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--ad-accent)] px-4 text-sm leading-6 font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap disabled:opacity-50 cursor-pointer"
                                        >
                                            {processing
                                                ? t.auth.login.submitting
                                                : t.auth.login.submit}
                                            <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                        </button>
                                    </>
                                )}
                            </Form>

                            <p className="mt-6 border-t border-[var(--ad-border)] pt-5 text-center text-sm text-[var(--ad-ink-muted)]">
                                {t.auth.login.switchPrompt}{' '}
                                <Link
                                    href="/register"
                                    className="font-semibold text-[var(--ad-accent)] hover:underline"
                                >
                                    {t.auth.login.switchLink}
                                </Link>
                            </p>
                        </div>
                    </div>

                    <div className="text-center text-xs text-[var(--ad-ink-muted)] lg:text-left">
                        {t.welcome.footer.rights}
                    </div>
                </main>
            </div>
        </>
    );
}
