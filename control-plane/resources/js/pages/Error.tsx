import { Head, Link } from '@inertiajs/react';

import { BrandMark } from '@/components/BrandMark';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocale } from '@/i18n/LocaleContext';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    const { t } = useLocale();

    return (
        <>
            <Head title={`${error.status} | ${t.common.brand}`} />
            <div className="min-h-[100dvh] flex flex-col justify-between bg-[var(--ad-bg)] px-5 py-6 text-[var(--ad-ink)] sm:px-10">
                <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
                    <Link href="/">
                        <BrandMark tone="dark" />
                    </Link>
                    <LanguageToggle variant="light" />
                </header>

                <main className="mx-auto my-auto w-full max-w-lg py-16">
                    <div className="rounded-[14px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-8 text-center shadow-[0_12px_36px_-18px_rgba(9,11,16,0.16)]">
                        <p className="font-mono text-5xl font-bold tracking-tight text-[var(--ad-accent)] tabular-nums">
                            {error.status}
                        </p>
                        <h1 className="mt-3 font-display text-xl font-bold text-[var(--ad-ink)]">
                            {error.message}
                        </h1>
                        <p className="mt-1.5 text-sm text-[var(--ad-ink-muted)]">
                            {t.error.subtitle}
                        </p>
                        <div className="mt-6">
                            <Link
                                href="/"
                                className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] bg-[#121110] px-5 text-sm font-semibold text-white hover:bg-[#24201D]"
                            >
                                {t.common.returnHome}
                            </Link>
                        </div>
                    </div>
                </main>

                <footer className="mx-auto w-full max-w-5xl text-center font-mono text-xs text-[var(--ad-ink-muted)]">
                    {t.welcome.footer.rights}
                </footer>
            </div>
        </>
    );
}
