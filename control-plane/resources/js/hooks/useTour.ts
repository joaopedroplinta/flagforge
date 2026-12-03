import type { Driver, DriveStep } from 'driver.js';
import { useCallback, useEffect, useRef } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type { Locale } from '@/i18n/translations';
import { TOUR_UI_LABELS, TOURS, type TourId } from '@/lib/tours';

const SEEN_STORAGE_KEY = 'flagforge_tours_seen';

type DriverFactory = (typeof import('driver.js'))['driver'];
let driverLoader: Promise<DriverFactory> | null = null;

/** Carrega JS e CSS do driver.js sob demanda, somente quando um tutorial realmente abre. */
function loadDriver(): Promise<DriverFactory> {
    if (!driverLoader) {
        driverLoader = Promise.all([
            import('driver.js'),
            import('driver.js/dist/driver.css'),
            import('../../css/tour.css'),
        ]).then(([mod]) => mod.driver);
    }
    return driverLoader;
}

function readSeenTours(): TourId[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed)
            ? parsed.filter((v): v is TourId => typeof v === 'string')
            : [];
    } catch {
        return [];
    }
}

function markTourSeen(id: TourId): void {
    if (typeof window === 'undefined') return;
    try {
        const current = readSeenTours();
        if (!current.includes(id)) {
            window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...current, id]));
        }
    } catch {
        // Ignore storage errors in restricted environments.
    }
}

const isVisible = (el: HTMLElement) =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

function resolveSteps(id: TourId, locale: Locale): DriveStep[] {
    return TOURS[locale][id].flatMap((step) => {
        const element = Array.from(
            document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`),
        ).find(isVisible);
        if (!element) return [];
        return [
            {
                element,
                popover: {
                    title: step.title,
                    description: step.description,
                    side: step.side,
                },
            },
        ];
    });
}

interface UseTourOptions {
    id: TourId;
    ready: boolean;
    autoStart?: boolean;
}

/**
 * Tutorial guiado em spotlight (padrão Plana com driver.js).
 * Abre automaticamente na primeira visita de cada aba e grava o "já vi" em localStorage
 * apenas ao concluir, pular ou fechar por ação explícita do usuário.
 */
export function useTour({ id, ready, autoStart = true }: UseTourOptions) {
    const { locale } = useLocale();
    const driverRef = useRef<Driver | null>(null);
    const runIdRef = useRef(0);
    const latestLocale = useRef<Locale>(locale);

    useEffect(() => {
        latestLocale.current = locale;
    }, [locale]);

    const start = useCallback((): boolean => {
        if (driverRef.current?.isActive()) return true;
        if (resolveSteps(id, latestLocale.current).length === 0) return false;

        const runId = ++runIdRef.current;
        void loadDriver()
            .then((createDriver) => {
                if (runId !== runIdRef.current || driverRef.current?.isActive()) return;
                const activeLocale = latestLocale.current;
                const steps = resolveSteps(id, activeLocale);
                if (steps.length === 0) return;

                const labels = TOUR_UI_LABELS[activeLocale];
                let marked = false;
                const markOnce = () => {
                    if (marked) return;
                    marked = true;
                    markTourSeen(id);
                };

                const instance = createDriver({
                    steps,
                    popoverClass: 'ff-tour-popover',
                    showProgress: true,
                    progressText: labels.progressText,
                    prevBtnText: labels.prevBtn,
                    nextBtnText: labels.nextBtn,
                    doneBtnText: labels.doneBtn,
                    animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
                    onDestroyStarted: (_element, _step, { driver: tour }) => {
                        markOnce();
                        tour.destroy();
                    },
                    onPopoverRender: (popover, { driver: tour, config, index }) => {
                        const total = config.steps?.length ?? 1;
                        const current = (index ?? 0) + 1;

                        const bar = document.createElement('progress');
                        bar.className = 'ff-tour-progress';
                        bar.max = total;
                        bar.value = current;
                        bar.setAttribute('aria-label', labels.progressAria);
                        popover.footer.before(bar);

                        if (popover.closeButton) {
                            popover.closeButton.setAttribute('aria-label', labels.closeLabel);
                        }

                        if (current < total) {
                            const skip = document.createElement('button');
                            skip.type = 'button';
                            skip.className = 'driver-popover-footer-btn ff-tour-skip';
                            skip.textContent = labels.skipBtn;
                            skip.addEventListener('click', () => {
                                markOnce();
                                tour.destroy();
                            });
                            popover.footerButtons.prepend(skip);
                        }
                    },
                });

                driverRef.current = instance;
                instance.drive();
            })
            .catch(() => {});
        return true;
    }, [id]);

    // Auto-start na primeira visita à aba (sem interromper modais abertos).
    useEffect(() => {
        if (!autoStart || !ready) return;
        if (readSeenTours().includes(id)) return;
        if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;

        const timer = window.setTimeout(() => {
            if (!readSeenTours().includes(id)) {
                start();
            }
        }, 280);

        return () => window.clearTimeout(timer);
    }, [id, ready, autoStart, start]);

    // Ao trocar de aba ou desmontar, derruba o tour ativo sem marcar como visto.
    useEffect(
        () => () => {
            runIdRef.current++;
            driverRef.current?.destroy();
            driverRef.current = null;
        },
        [id],
    );

    return { start };
}
