import { GlobeSimple } from '@phosphor-icons/react';

import { useLocale } from '@/i18n/LocaleContext';
import type { Locale } from '@/i18n/translations';

interface LanguageToggleProps {
    variant?: 'dark' | 'light';
}

const OPTIONS: { code: Locale; short: string; label: string }[] = [
    { code: 'pt-BR', short: 'PT', label: 'Portugues (Brasil)' },
    { code: 'en', short: 'EN', label: 'English' },
];

export function LanguageToggle({ variant = 'light' }: LanguageToggleProps) {
    const { locale, setLocale, t } = useLocale();

    const containerCls =
        variant === 'dark'
            ? 'border-white/15 bg-white/[0.04] text-white/70'
            : 'border-[var(--ad-border)] bg-[var(--ad-surface-subtle)] text-[var(--ad-ink-muted)]';

    return (
        <div
            role="group"
            aria-label={t.common.languageLabel}
            className={`inline-flex items-center gap-0.5 rounded-[8px] border p-0.5 ${containerCls}`}
        >
            <span className="px-1.5 opacity-75" aria-hidden="true">
                <GlobeSimple size={14} weight="bold" />
            </span>
            {OPTIONS.map((opt) => {
                const active = locale === opt.code;
                const activeCls =
                    variant === 'dark'
                        ? 'bg-white text-[#121110] shadow-xs'
                        : 'bg-[var(--ad-surface)] text-[var(--ad-ink)] shadow-xs';
                const inactiveCls =
                    variant === 'dark'
                        ? 'text-white/75 hover:text-white'
                        : 'text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)]';

                return (
                    <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLocale(opt.code)}
                        aria-pressed={active}
                        aria-label={opt.label}
                        className={`min-h-[30px] min-w-[34px] rounded-[6px] px-2 font-mono text-[11px] font-semibold tracking-wide cursor-pointer ${
                            active ? activeCls : inactiveCls
                        }`}
                    >
                        {opt.short}
                    </button>
                );
            })}
        </div>
    );
}
