import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from '@phosphor-icons/react';

import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/i18n/LocaleContext';

export default function MfaChallenge() {
    const { locale, t, ts } = useLocale();
    const pt = locale === 'pt-BR';

    return (
        <>
            <Head title={pt ? 'Verificação 2FA | FlagForge' : '2FA Verification | FlagForge'} />
            <div className="min-h-[100dvh] flex flex-col justify-between bg-[var(--ad-bg)] px-5 py-6 text-[var(--ad-ink)] sm:px-10">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
                    <Link href="/">
                        <BrandMark tone="dark" />
                    </Link>
                    <LanguageToggle variant="light" />
                </header>

                <main className="mx-auto my-auto w-full max-w-md py-12">
                    <div className="rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-7 sm:p-8 shadow-[0_12px_36px_-18px_rgba(9,11,16,0.16)]">
                        <div className="flex items-center gap-2 text-[var(--ad-accent)]">
                            <ShieldCheck size={20} weight="bold" aria-hidden="true" />
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                                {pt ? 'Autenticação em 2 Fatores' : 'Two-Factor Authentication'}
                            </span>
                        </div>
                        <h1 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-[var(--ad-ink)]">
                            {pt ? 'Confirme seu código TOTP' : 'Confirm your TOTP code'}
                        </h1>
                        <p className="mt-1.5 text-sm text-[var(--ad-ink-muted)]">
                            {pt
                                ? 'Digite o código de 6 dígitos do seu app autenticador ou um código de recuperação de uso único.'
                                : 'Enter the 6-digit code from your authenticator app or a one-time recovery code.'}
                        </p>

                        <Form action="/mfa-challenge" method="post" className="mt-6 space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="mfa-code"
                                            className="block text-xs font-semibold text-[var(--ad-ink)]"
                                        >
                                            {pt
                                                ? 'Código autenticador ou recuperação'
                                                : 'Authenticator or recovery code'}
                                        </label>
                                        <input
                                            id="mfa-code"
                                            name="code"
                                            type="text"
                                            autoComplete="one-time-code"
                                            required
                                            placeholder="123456"
                                            className="w-full min-h-[42px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] px-3.5 py-2 font-mono text-sm tracking-widest text-[var(--ad-ink)] focus:border-[var(--ad-accent)]"
                                        />
                                        {errors.code && (
                                            <p className="text-xs font-medium text-[var(--ad-danger)]">
                                                {ts(errors.code)}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--ad-accent)] px-4 text-sm leading-6 font-semibold text-white hover:bg-[var(--ad-accent-hover)] whitespace-nowrap disabled:opacity-50 cursor-pointer"
                                    >
                                        {processing
                                            ? pt
                                                ? 'Verificando...'
                                                : 'Verifying...'
                                            : pt
                                              ? 'Verificar e entrar'
                                              : 'Verify and sign in'}
                                        <ArrowRight size={15} weight="bold" aria-hidden="true" />
                                    </button>
                                </>
                            )}
                        </Form>

                        <p className="mt-6 border-t border-[var(--ad-border)] pt-4 text-center text-xs text-[var(--ad-ink-muted)]">
                            <Link
                                href="/login"
                                className="font-semibold text-[var(--ad-accent)] hover:underline"
                            >
                                &larr; {pt ? 'Voltar para o login' : 'Back to sign in'}
                            </Link>
                        </p>
                    </div>
                </main>

                <footer className="mx-auto w-full max-w-5xl text-center font-mono text-xs text-[var(--ad-ink-muted)]">
                    {t.welcome.footer.rights}
                </footer>
            </div>
        </>
    );
}
