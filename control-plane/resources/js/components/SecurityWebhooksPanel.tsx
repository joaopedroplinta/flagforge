import { router } from '@inertiajs/react';
import {
    Check,
    Copy,
    Eye,
    EyeSlash,
    Plus,
    ShieldCheck,
    Trash,
    WebhooksLogo,
} from '@phosphor-icons/react';
import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleContext';
import type {
    MfaSetupPayload,
    Project,
    ProjectWebhook,
    RevealedWebhookSecret,
} from '@/types/flagforge';

interface Props {
    project: Project;
    webhooks: ProjectWebhook[];
    mfaEnabled: boolean;
    revealedWebhookSecret: RevealedWebhookSecret | null;
    mfaSetup: MfaSetupPayload | null;
    mfaRecoveryCodes: string[] | null;
    onDismissWebhookSecret: () => void;
    onDismissRecoveryCodes: () => void;
}

const ALL_EVENTS = [
    'flag.toggled',
    'flag.updated',
    'flag.promoted',
    'flag.rolled_back',
    'api_key.rotated',
    'rollout.aborted',
];

export function SecurityWebhooksPanel({
    project,
    webhooks,
    mfaEnabled,
    revealedWebhookSecret,
    mfaSetup,
    mfaRecoveryCodes,
    onDismissWebhookSecret,
    onDismissRecoveryCodes,
}: Props) {
    const { locale, formatDateTime, ts } = useLocale();
    const pt = locale === 'pt-BR';

    const [whName, setWhName] = useState('');
    const [whUrl, setWhUrl] = useState('');
    const [whEvents, setWhEvents] = useState<string[]>([
        'flag.toggled',
        'flag.promoted',
        'rollout.aborted',
    ]);
    const [submittingWh, setSubmittingWh] = useState(false);
    const [whError, setWhError] = useState<string | null>(null);
    const [copiedSecret, setCopiedSecret] = useState(false);

    const [mfaCode, setMfaCode] = useState('');
    const [disablePass, setDisablePass] = useState('');
    const [showDisablePass, setShowDisablePass] = useState(false);
    const [mfaError, setMfaError] = useState<string | null>(null);
    const [mfaBusy, setMfaBusy] = useState(false);

    const toggleEvent = (ev: string) => {
        setWhEvents((prev) =>
            prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev],
        );
    };

    const handleCreateWebhook = () => {
        setWhError(null);
        setSubmittingWh(true);
        router.post(
            `/projects/${project.id}/webhooks`,
            {
                name: whName,
                url: whUrl,
                events: whEvents,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setWhName('');
                    setWhUrl('');
                },
                onError: (errs) => {
                    setWhError(errs.url || errs.name || (pt ? 'Falha na validação.' : 'Validation failed.'));
                },
                onFinish: () => setSubmittingWh(false),
            },
        );
    };

    const handleStartMfa = () => {
        setMfaError(null);
        setMfaBusy(true);
        router.post(
            '/mfa/setup',
            {},
            {
                preserveScroll: true,
                onFinish: () => setMfaBusy(false),
            },
        );
    };

    const handleConfirmMfa = () => {
        setMfaError(null);
        setMfaBusy(true);
        router.post(
            '/mfa/confirm',
            { code: mfaCode },
            {
                preserveScroll: true,
                onSuccess: () => setMfaCode(''),
                onError: (errs) => setMfaError(errs.code || (pt ? 'Código inválido.' : 'Invalid code.')),
                onFinish: () => setMfaBusy(false),
            },
        );
    };

    const handleDisableMfa = () => {
        setMfaError(null);
        setMfaBusy(true);
        router.delete('/mfa', {
            data: { password: disablePass },
            preserveScroll: true,
            onSuccess: () => setDisablePass(''),
            onError: (errs) => setMfaError(errs.password || (pt ? 'Senha inválida.' : 'Invalid password.')),
            onFinish: () => setMfaBusy(false),
        });
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Webhooks Column */}
            <section
                data-tour="security-webhooks"
                className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 space-y-5 lg:col-span-7"
            >
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <WebhooksLogo
                                size={17}
                                weight="bold"
                                className="text-[var(--ad-accent)]"
                                aria-hidden="true"
                            />
                            <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                                {pt
                                    ? 'Webhooks Assinados (HMAC-SHA256)'
                                    : 'Signed Webhooks (HMAC-SHA256)'}
                            </h3>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--ad-ink-muted)]">
                            {pt
                                ? 'Notifica endpoints HTTPS públicos via fila assíncrona com assinatura X-FlagForge-Signature e bloqueio SSRF contra IPs privados/loopback.'
                                : 'Delivers async signed events to public HTTPS endpoints with X-FlagForge-Signature and SSRF protection blocking private/loopback IPs.'}
                        </p>
                    </div>
                </div>

                {revealedWebhookSecret && (
                    <div className="rounded-[10px] border border-[var(--ad-warn)]/35 border-l-4 border-l-[var(--ad-warn)] bg-[var(--ad-bg)] p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[var(--ad-warn)]">
                                {pt
                                    ? `Segredo HMAC (${revealedWebhookSecret.name}) — exibido apenas uma vez`
                                    : `HMAC signing secret (${revealedWebhookSecret.name}) — shown once only`}
                            </p>
                            <button
                                type="button"
                                onClick={onDismissWebhookSecret}
                                className="text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                            >
                                {pt ? 'Fechar' : 'Dismiss'}
                            </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <code className="flex-1 break-all rounded-[8px] bg-[#121110] px-3 py-2 font-mono text-xs text-[#FDE68A]">
                                {revealedWebhookSecret.secret}
                            </code>
                            <button
                                type="button"
                                onClick={async () => {
                                    await navigator.clipboard.writeText(
                                        revealedWebhookSecret.secret,
                                    );
                                    setCopiedSecret(true);
                                    setTimeout(() => setCopiedSecret(false), 1800);
                                }}
                                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#121110] px-3 text-xs font-semibold text-white cursor-pointer"
                            >
                                {copiedSecret ? <Check size={13} /> : <Copy size={13} />}
                                {copiedSecret
                                    ? pt
                                        ? 'Copiado'
                                        : 'Copied'
                                    : pt
                                      ? 'Copiar'
                                      : 'Copy'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Create Webhook Form */}
                <div className="border-y border-[var(--ad-border)] py-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <label
                                htmlFor="wh-name"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {pt ? 'Nome do destino' : 'Endpoint name'}
                            </label>
                            <input
                                id="wh-name"
                                type="text"
                                value={whName}
                                onChange={(e) => setWhName(e.target.value)}
                                placeholder={pt ? 'Alertas Ops Slack' : 'Ops Slack Alerts'}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 text-xs text-[var(--ad-ink)]"
                            />
                        </div>
                        <div className="space-y-1">
                            <label
                                htmlFor="wh-url"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {pt ? 'URL HTTPS pública' : 'Public HTTPS URL'}
                            </label>
                            <input
                                id="wh-url"
                                type="url"
                                value={whUrl}
                                onChange={(e) => setWhUrl(e.target.value)}
                                placeholder="https://hooks.example.com/flagforge"
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)]"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {ALL_EVENTS.map((ev) => {
                            const selected = whEvents.includes(ev);
                            return (
                                <button
                                    key={ev}
                                    type="button"
                                    onClick={() => toggleEvent(ev)}
                                    aria-pressed={selected}
                                    className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] font-medium cursor-pointer ${
                                        selected
                                            ? 'border-[var(--ad-accent)] bg-[var(--ad-accent-soft)] text-[var(--ad-accent)]'
                                            : 'border-[var(--ad-border)] bg-[var(--ad-bg)] text-[var(--ad-ink-muted)]'
                                    }`}
                                >
                                    {ev}
                                </button>
                            );
                        })}
                    </div>

                    {whError && (
                        <p className="text-xs font-medium text-[var(--ad-danger)]">{ts(whError)}</p>
                    )}

                    <div className="flex justify-end">
                        <button
                            type="button"
                            disabled={submittingWh || !whName.trim() || !whUrl.trim()}
                            onClick={handleCreateWebhook}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                        >
                            <Plus size={14} weight="bold" aria-hidden="true" />
                            {pt ? 'Adicionar webhook' : 'Add webhook'}
                        </button>
                    </div>
                </div>

                {/* Webhook List */}
                {webhooks.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--ad-ink-muted)]">
                        {pt
                            ? 'Nenhum webhook cadastrado neste projeto ainda.'
                            : 'No webhooks configured for this project yet.'}
                    </p>
                ) : (
                    <div className="divide-y divide-[var(--ad-border)]">
                        {webhooks.map((wh) => (
                            <div
                                key={wh.id}
                                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-[var(--ad-ink)]">
                                            {wh.name}
                                        </span>
                                        <span className="rounded-[5px] bg-[var(--ad-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ad-ink-muted)]">
                                            {wh.secret_prefix}...
                                        </span>
                                        {wh.last_status_code !== null && (
                                            <span className="rounded-[5px] bg-[var(--ad-ok-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ad-ok)]">
                                                HTTP {wh.last_status_code}
                                            </span>
                                        )}
                                    </div>
                                    <p className="truncate font-mono text-xs text-[var(--ad-ink-muted)]">
                                        {wh.url}
                                    </p>
                                    {wh.last_delivered_at && (
                                        <p className="font-mono text-xs text-[var(--ad-ink-muted)]">
                                            {formatDateTime(wh.last_delivered_at)}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                `/webhooks/${wh.id}/toggle`,
                                                {},
                                                { preserveScroll: true },
                                            )
                                        }
                                        className={`h-8 rounded-[7px] border px-2.5 font-mono text-xs font-semibold cursor-pointer ${
                                            wh.enabled
                                                ? 'border-[var(--ad-ok)]/30 bg-[var(--ad-ok-soft)] text-[var(--ad-ok)]'
                                                : 'border-[var(--ad-border-strong)] bg-[var(--ad-bg)] text-[var(--ad-ink-muted)]'
                                        }`}
                                    >
                                        {wh.enabled ? 'ON' : 'OFF'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.delete(`/webhooks/${wh.id}`, {
                                                preserveScroll: true,
                                            })
                                        }
                                        aria-label={pt ? 'Remover webhook' : 'Remove webhook'}
                                        className="flex h-8 w-8 items-center justify-center rounded-[7px] border border-[var(--ad-border)] text-[var(--ad-ink-muted)] hover:border-[var(--ad-danger)]/40 hover:text-[var(--ad-danger)] cursor-pointer"
                                    >
                                        <Trash size={14} aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* MFA (TOTP) Column */}
            <section
                data-tour="security-mfa"
                className="rounded-[12px] border border-[var(--ad-border-strong)] bg-[var(--ad-surface)] p-5 space-y-4 lg:col-span-5"
            >
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <ShieldCheck
                            size={18}
                            weight="bold"
                            className="text-[var(--ad-accent)]"
                            aria-hidden="true"
                        />
                        <h3 className="font-display text-sm font-bold text-[var(--ad-ink)]">
                            {pt ? 'Autenticação 2FA (TOTP)' : 'Two-Factor Auth (TOTP)'}
                        </h3>
                    </div>
                    <span
                        className={`rounded-[6px] px-2 py-0.5 font-mono text-xs font-semibold ${
                            mfaEnabled
                                ? 'bg-[var(--ad-ok-soft)] text-[var(--ad-ok)]'
                                : 'bg-[var(--ad-bg)] text-[var(--ad-ink-muted)]'
                        }`}
                    >
                        {mfaEnabled ? (pt ? 'ATIVO' : 'ENABLED') : pt ? 'INATIVO' : 'OFF'}
                    </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--ad-ink-muted)]">
                    {pt
                        ? 'Proteja sua conta de operador com códigos TOTP de 6 dígitos (Google Authenticator, 1Password, Authy) e 8 códigos de recuperação de uso único.'
                        : 'Protect your operator account with 6-digit RFC 6238 TOTP codes (Google Authenticator, 1Password, Authy) plus 8 one-time recovery codes.'}
                </p>

                {mfaRecoveryCodes && mfaRecoveryCodes.length > 0 && (
                    <div className="rounded-[10px] border border-[var(--ad-warn)]/35 border-l-4 border-l-[var(--ad-warn)] bg-[var(--ad-bg)] p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-[var(--ad-warn)]">
                                {pt
                                    ? 'Códigos de recuperação (salve agora)'
                                    : 'Recovery codes (save now)'}
                            </p>
                            <button
                                type="button"
                                onClick={onDismissRecoveryCodes}
                                className="text-xs font-medium text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                            >
                                {pt ? 'Fechar' : 'Dismiss'}
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 rounded-[8px] bg-[#121110] p-3 font-mono text-xs text-[#FDE68A]">
                            {mfaRecoveryCodes.map((c) => (
                                <span key={c}>{c}</span>
                            ))}
                        </div>
                    </div>
                )}

                {!mfaEnabled && !mfaSetup && (
                    <button
                        type="button"
                        disabled={mfaBusy}
                        onClick={handleStartMfa}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#121110] px-4 text-xs font-semibold text-white hover:bg-[#24201D] disabled:opacity-50 cursor-pointer"
                    >
                        <ShieldCheck size={15} weight="bold" aria-hidden="true" />
                        {pt ? 'Configurar 2FA (TOTP)' : 'Set up 2FA (TOTP)'}
                    </button>
                )}

                {!mfaEnabled && mfaSetup && (
                    <div className="space-y-3 border-t border-[var(--ad-border)] pt-4">
                        <div className="space-y-1">
                            <p className="text-xs font-semibold text-[var(--ad-ink)]">
                                {pt
                                    ? '1. Adicione esta chave secreta no seu app autenticador:'
                                    : '1. Add this secret key to your authenticator app:'}
                            </p>
                            <code className="block break-all rounded-[8px] bg-[#121110] px-3 py-2.5 font-mono text-xs tracking-wider text-[#FB923C]">
                                {mfaSetup.secret}
                            </code>
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="mfa-confirm-code"
                                className="block text-xs font-semibold text-[var(--ad-ink)]"
                            >
                                {pt
                                    ? '2. Digite o código de 6 dígitos gerado para confirmar:'
                                    : '2. Enter the 6-digit code to confirm:'}
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="mfa-confirm-code"
                                    type="text"
                                    value={mfaCode}
                                    onChange={(e) => setMfaCode(e.target.value)}
                                    placeholder="123456"
                                    className="flex-1 min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ad-ink)]"
                                />
                                <button
                                    type="button"
                                    disabled={mfaBusy || mfaCode.trim().length < 6}
                                    onClick={handleConfirmMfa}
                                    className="h-[38px] rounded-[8px] bg-[var(--ad-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-50 cursor-pointer"
                                >
                                    {pt ? 'Ativar' : 'Enable'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {mfaEnabled && (
                    <div className="space-y-3 border-t border-[var(--ad-border)] pt-4">
                        <label
                            htmlFor="mfa-disable-pass"
                            className="block text-xs font-semibold text-[var(--ad-ink)]"
                        >
                            {pt
                                ? 'Desativar 2FA (confirme sua senha atual)'
                                : 'Disable 2FA (confirm current password)'}
                        </label>
                        <div className="relative">
                            <input
                                id="mfa-disable-pass"
                                type={showDisablePass ? 'text' : 'password'}
                                value={disablePass}
                                onChange={(e) => setDisablePass(e.target.value)}
                                placeholder={pt ? 'Sua senha atual' : 'Current password'}
                                className="w-full min-h-[38px] rounded-[8px] border border-[var(--ad-border-strong)] bg-[var(--ad-bg)] py-1.5 pl-3 pr-10 text-xs text-[var(--ad-ink)]"
                            />
                            <button
                                type="button"
                                onClick={() => setShowDisablePass((v) => !v)}
                                aria-label={
                                    showDisablePass
                                        ? pt
                                            ? 'Ocultar senha'
                                            : 'Hide password'
                                        : pt
                                          ? 'Mostrar senha'
                                          : 'Show password'
                                }
                                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--ad-ink-muted)] hover:text-[var(--ad-ink)] cursor-pointer"
                            >
                                {showDisablePass ? <EyeSlash size={15} /> : <Eye size={15} />}
                            </button>
                        </div>
                        <button
                            type="button"
                            disabled={mfaBusy || !disablePass}
                            onClick={handleDisableMfa}
                            className="h-9 rounded-[8px] border border-[var(--ad-danger)]/35 bg-[var(--ad-danger-soft)] px-3.5 text-xs font-semibold text-[var(--ad-danger)] hover:bg-[var(--ad-danger)]/15 disabled:opacity-50 cursor-pointer"
                        >
                            {pt ? 'Desativar 2FA' : 'Disable 2FA'}
                        </button>
                    </div>
                )}

                {mfaError && (
                    <p className="text-xs font-medium text-[var(--ad-danger)]">{ts(mfaError)}</p>
                )}
            </section>
        </div>
    );
}
