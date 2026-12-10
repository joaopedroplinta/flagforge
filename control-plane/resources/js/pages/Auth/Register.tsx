import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, Check, Circle, Eye, EyeSlash } from '@phosphor-icons/react';
import { useState } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/i18n/LocaleContext';

// Mirrors the server rule: rule.Password.Min(8).MixedCase().Numbers().Symbols().
const passwordChecks = (pw: string) => ({
    length: [...pw].length >= 8,
    mixedCase: /\p{Lu}/u.test(pw) && /\p{Ll}/u.test(pw),
    number: /\p{N}/u.test(pw),
    symbol: /[\p{P}\p{S}\s]/u.test(pw),
});

export default function Register() {
    const { locale, t, ts } = useLocale();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [password, setPassword] = useState('');
    const checks = passwordChecks(password);

    return (
        <>
            <Head title={t.meta.registerTitle} />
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
                                <li key={pt} className="flex items-start gap-2.5 text-sm text-[#D6DDF0]">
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

                    <div className="mx-auto my-auto w-full max-w-md py-8">
                        <div className="rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-7 sm:p-8 shadow-[0_12px_36px_-18px_rgba(9,11,16,0.16)]">
                            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[var(--ad-ink)]">
                                {t.auth.register.title}
                            </h1>
                            <p className="mt-1.5 text-sm text-[var(--ad-ink-muted)]">{t.auth.register.subtitle}</p>

                            <Form action="/register" method="post" className="mt-6 space-y-4">
                                {({ errors, processing }) => (
                                    <>
                                        <input type="hidden" name="locale" value={locale} />
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="name"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.auth.register.nameLabel}
                                            </label>
                                            <input
                                                id="name"
                                                name="name"
                                                type="text"
                                                autoComplete="name"
                                                required
                                                className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 py-2 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                placeholder={t.auth.register.namePlaceholder}
                                            />
                                            {errors.name && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.name)}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="email"
                                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                                            >
                                                {t.auth.register.emailLabel}
                                            </label>
                                            <input
                                                id="email"
                                                name="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 py-2 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                placeholder={t.auth.register.emailPlaceholder}
                                            />
                                            {errors.email && (
                                                <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                    {ts(errors.email)}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-4">
                                            <div className="space-y-1.5">
                                                <label
                                                    htmlFor="password"
                                                    className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                >
                                                    {t.auth.register.passwordLabel}
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        id="password"
                                                        name="password"
                                                        type={showPassword ? 'text' : 'password'}
                                                        autoComplete="new-password"
                                                        required
                                                        minLength={8}
                                                        value={password}
                                                        onChange={(e) => setPassword(e.target.value)}
                                                        aria-describedby="password-rules"
                                                        className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] py-2 pl-3.5 pr-11 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                        placeholder={t.auth.register.passwordPlaceholder}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword((v) => !v)}
                                                        aria-label={
                                                            showPassword ? t.common.hidePassword : t.common.showPassword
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
                                                <ul
                                                    id="password-rules"
                                                    className="grid grid-cols-1 gap-x-4 gap-y-1 pt-1 sm:grid-cols-2"
                                                >
                                                    {(Object.keys(checks) as Array<keyof typeof checks>).map((rule) => (
                                                        <li
                                                            key={rule}
                                                            className={`flex items-center gap-1.5 text-xs transition-colors ${
                                                                checks[rule]
                                                                    ? 'text-[var(--ad-ok)]'
                                                                    : 'text-[var(--ad-ink-muted)]'
                                                            }`}
                                                        >
                                                            {checks[rule] ? (
                                                                <Check size={12} weight="bold" aria-hidden="true" />
                                                            ) : (
                                                                <Circle size={12} aria-hidden="true" />
                                                            )}
                                                            <span>
                                                                {t.auth.register.passwordRules[rule]}
                                                                <span className="sr-only">
                                                                    {checks[rule] ? ' ✓' : ''}
                                                                </span>
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                                {errors.password && (
                                                    <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                        {ts(errors.password)}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <label
                                                    htmlFor="password_confirmation"
                                                    className="block text-xs font-semibold text-[var(--ad-ink)]"
                                                >
                                                    {t.auth.register.confirmLabel}
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        id="password_confirmation"
                                                        name="password_confirmation"
                                                        type={showConfirm ? 'text' : 'password'}
                                                        autoComplete="new-password"
                                                        required
                                                        minLength={8}
                                                        className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] py-2 pl-3.5 pr-11 text-sm text-[var(--ad-ink)] placeholder:text-[var(--ad-ink-muted)]/60 focus:border-[var(--ad-accent)]"
                                                        placeholder={t.auth.register.confirmPlaceholder}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowConfirm((v) => !v)}
                                                        aria-label={
                                                            showConfirm ? t.common.hidePassword : t.common.showPassword
                                                        }
                                                        aria-pressed={showConfirm}
                                                        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--ad-ink-muted)] hover:bg-[var(--ad-bg)] hover:text-[var(--ad-ink)] cursor-pointer"
                                                    >
                                                        {showConfirm ? (
                                                            <EyeSlash size={16} aria-hidden="true" />
                                                        ) : (
                                                            <Eye size={16} aria-hidden="true" />
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--ad-accent)] px-4 text-sm leading-6 font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap disabled:opacity-50 cursor-pointer"
                                        >
                                            {processing ? t.auth.register.submitting : t.auth.register.submit}
                                            <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                        </button>
                                    </>
                                )}
                            </Form>

                            <p className="mt-6 border-t border-[var(--ad-border)] pt-5 text-center text-sm text-[var(--ad-ink-muted)]">
                                {t.auth.register.switchPrompt}{' '}
                                <Link href="/login" className="font-semibold text-[var(--ad-accent)] hover:underline">
                                    {t.auth.register.switchLink}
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
