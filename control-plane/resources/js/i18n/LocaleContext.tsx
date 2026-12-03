import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { translations, type Locale, type Translations } from '@/i18n/translations';

const STORAGE_KEY = 'flagforge_locale';

interface LocaleContextValue {
    locale: Locale;
    setLocale: (next: Locale) => void;
    t: Translations;
    formatNumber: (value: number) => string;
    formatDateTime: (iso: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function detectInitialLocale(): Locale {
    if (typeof window === 'undefined') {
        return 'pt-BR';
    }
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === 'pt-BR' || stored === 'en') {
            return stored;
        }
    } catch {
        // Ignore storage read errors in restricted contexts.
    }
    return 'pt-BR';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.lang = locale;
        }
        try {
            window.localStorage.setItem(STORAGE_KEY, locale);
        } catch {
            // Ignore storage write errors.
        }
    }, [locale]);

    const setLocale = useCallback((next: Locale) => {
        setLocaleState(next);
    }, []);

    const formatNumber = useCallback(
        (value: number) => value.toLocaleString(locale === 'pt-BR' ? 'pt-BR' : 'en-US'),
        [locale],
    );

    const formatDateTime = useCallback(
        (iso: string) =>
            new Date(iso).toLocaleString(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
                dateStyle: 'short',
                timeStyle: 'medium',
            }),
        [locale],
    );

    const value = useMemo<LocaleContextValue>(
        () => ({
            locale,
            setLocale,
            t: translations[locale],
            formatNumber,
            formatDateTime,
        }),
        [locale, setLocale, formatNumber, formatDateTime],
    );

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
    const ctx = useContext(LocaleContext);
    if (!ctx) {
        return {
            locale: 'pt-BR',
            setLocale: () => {},
            t: translations['pt-BR'],
            formatNumber: (v) => v.toLocaleString('pt-BR'),
            formatDateTime: (iso) => new Date(iso).toLocaleString('pt-BR'),
        };
    }
    return ctx;
}
