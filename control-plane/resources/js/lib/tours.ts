import type { Locale } from '@/i18n/translations';

/**
 * Catálogo dos tutoriais guiados em spotlight (driver.js).
 *
 * Segurança: o driver.js renderiza `title` e `description` via innerHTML. Todo texto aqui é
 * literal estático (PT-BR e EN). Nunca interpolar dados vindos do banco ou da API.
 *
 * Passos cujo alvo `data-tour` não está visível no viewport atual (por exemplo, sidebar
 * recolhida no mobile ou tabelas sem métricas ainda) são pulados automaticamente.
 */

export interface TourStep {
    target: string;
    title: string;
    description: string;
    side?: 'top' | 'right' | 'bottom' | 'left';
}

export type TourId =
    | 'dashboard.flags'
    | 'dashboard.quotas'
    | 'dashboard.playground'
    | 'dashboard.audit'
    | 'dashboard.security';

export interface TourUiLabels {
    progressText: string;
    progressAria: string;
    prevBtn: string;
    nextBtn: string;
    doneBtn: string;
    skipBtn: string;
    closeLabel: string;
}

export const TOUR_UI_LABELS: Record<Locale, TourUiLabels> = {
    'pt-BR': {
        progressText: 'Passo {{current}} de {{total}}',
        progressAria: 'Progresso do tutorial',
        prevBtn: 'Anterior',
        nextBtn: 'Próximo',
        doneBtn: 'Concluir',
        skipBtn: 'Pular',
        closeLabel: 'Fechar tutorial',
    },
    en: {
        progressText: 'Step {{current}} of {{total}}',
        progressAria: 'Tutorial progress',
        prevBtn: 'Previous',
        nextBtn: 'Next',
        doneBtn: 'Done',
        skipBtn: 'Skip',
        closeLabel: 'Close tutorial',
    },
};

export const TOURS: Record<Locale, Record<TourId, TourStep[]>> = {
    'pt-BR': {
        'dashboard.flags': [
            {
                target: 'project-switcher',
                title: 'Seus projetos',
                description:
                    'Troque de projeto ou crie um novo workspace aqui. Cada projeto provisiona automaticamente ambientes prod, staging e dev.',
                side: 'right',
            },
            {
                target: 'env-switcher',
                title: 'Ambientes e versão do snapshot',
                description:
                    'Alterne entre Production, Staging e Development. O selo vN mostra a versão atual do snapshot publicado no Redis para o motor Rust.',
                side: 'right',
            },
            {
                target: 'kpi-strip',
                title: 'Resumo em tempo real',
                description:
                    'Acompanhe quantas flags estão ativas, a versão do snapshot no Redis, o total de avaliações em 24h e os bloqueios HTTP 429.',
                side: 'bottom',
            },
            {
                target: 'flags-new',
                title: 'Criar nova feature flag',
                description:
                    'Crie flags booleanas (kill switch) ou multivariadas com pesos A/B. Cada criação já sincroniza automaticamente com o Redis.',
                side: 'bottom',
            },
            {
                target: 'flags-list',
                title: 'Kill switch, Canário e Regras',
                description:
                    'Clique em ATIVA/INATIVA para ligar ou desligar na hora, em Canário para iniciar um rollout progressivo com auto-abort, ou em Editar para configurar regras de segmentação e percentual.',
                side: 'top',
            },
            {
                target: 'nav-modules',
                title: 'Navegue pelos módulos',
                description:
                    'Explore Quotas e Chave API, teste chamadas reais no Motor Rust ao Vivo (inclusive rajadas 429) e acompanhe a trilha de Auditoria com Rollback em 1 clique.',
                side: 'right',
            },
            {
                target: 'topbar-help',
                title: 'Reabra o tutorial quando quiser',
                description:
                    'Cada aba tem seu próprio guia interativo. Clique neste botão a qualquer momento para rever o tutorial da tela atual.',
                side: 'bottom',
            },
        ],
        'dashboard.quotas': [
            {
                target: 'quotas-apikey',
                title: 'Chave de API do ambiente',
                description:
                    'Apenas o hash SHA-256 fica salvo no banco. Clique em Rotacionar chave API para gerar uma nova chave de 256 bits (exibida uma única vez) e revogar a anterior.',
                side: 'right',
            },
            {
                target: 'quotas-ring',
                title: 'Distribuição de tráfego (24h)',
                description:
                    'Passe o mouse ou foque nos itens da legenda para destacar a proporção entre avaliações liberadas (200), bloqueadas (429) e erros reportados.',
                side: 'left',
            },
            {
                target: 'quotas-plans',
                title: 'Limites por plano em Redis Lua',
                description:
                    'Defina requisições por minuto (RPM) e cota mensal para free, pro e enterprise. Ao atualizar, o novo limite passa a valer atomicamente no motor Rust.',
                side: 'top',
            },
            {
                target: 'quotas-telemetry',
                title: 'Exposição e consumo por tenant',
                description:
                    'Veja quais variações estão sendo mais entregues e quais tenants atingiram o teto de requisições nas últimas 24 horas.',
                side: 'top',
            },
        ],
        'dashboard.playground': [
            {
                target: 'playground-form',
                title: 'Configure o contexto da avaliação',
                description:
                    'Cole a chave de API do ambiente (use o ícone de olho para visualizar), escolha a flag, o plano do tenant e o User ID usado no hash determinístico SHA-256.',
                side: 'right',
            },
            {
                target: 'playground-actions',
                title: 'Avaliar 1x ou testar rajada 429',
                description:
                    'Use Avaliar 1x para inspecionar uma decisão ou clique em Rajada x25 no plano free para disparar chamadas em sequência e ver o bloqueio atômico HTTP 429.',
                side: 'top',
            },
            {
                target: 'playground-curl',
                title: 'Comando cURL pronto',
                description:
                    'Este comando acompanha seus campos em tempo real. Copie e rode no terminal para testar a integração direta com o motor Rust.',
                side: 'top',
            },
            {
                target: 'playground-response',
                title: 'Decisão ao vivo do motor Rust',
                description:
                    'Aqui aparecem o status HTTP, a latência em milissegundos, a versão do snapshot, o JSON completo e o gráfico de latência das rajadas.',
                side: 'left',
            },
        ],
        'dashboard.audit': [
            {
                target: 'audit-list',
                title: 'Trilha imutável e Rollback em 1 clique',
                description:
                    'Toda alteração em flags ou quotas grava um registro completo. Clique em Ver diff para comparar o JSON de Antes e Depois, ou em Rollback para restaurar a flag instantaneamente no Redis.',
                side: 'top',
            },
        ],
        'dashboard.security': [
            {
                target: 'security-webhooks',
                title: 'Webhooks assinados (HMAC-SHA256)',
                description:
                    'Cadastre URLs HTTPS públicas para receber notificações assinadas com X-FlagForge-Signature quando flags mudarem ou um canário abortar. IPs internos e loopback são bloqueados contra SSRF.',
                side: 'right',
            },
            {
                target: 'security-mfa',
                title: 'Autenticação em 2 Fatores (TOTP)',
                description:
                    'Ative 2FA com chave TOTP padrão RFC 6238 e gere 8 códigos de recuperação de uso único para proteger o acesso ao Control Plane.',
                side: 'left',
            },
        ],
    },
    en: {
        'dashboard.flags': [
            {
                target: 'project-switcher',
                title: 'Your projects',
                description:
                    'Switch workspaces or create a new project here. Every project automatically provisions prod, staging, and dev environments.',
                side: 'right',
            },
            {
                target: 'env-switcher',
                title: 'Environments & snapshot version',
                description:
                    'Toggle between Production, Staging, and Development. The vN badge shows the latest snapshot version synced to Redis for the Rust engine.',
                side: 'right',
            },
            {
                target: 'kpi-strip',
                title: 'Live operational KPIs',
                description:
                    'Monitor active flags, current Redis snapshot version, 24h evaluation volume, and atomic HTTP 429 throttles at a glance.',
                side: 'bottom',
            },
            {
                target: 'flags-new',
                title: 'Create a feature flag',
                description:
                    'Add boolean kill switches or weighted multivariate experiments. Every creation publishes immediately to Redis.',
                side: 'bottom',
            },
            {
                target: 'flags-list',
                title: 'Kill switch, Canary & Rules',
                description:
                    'Click ON/OFF to flip instantly, Canary to launch a durable progressive rollout with auto-abort, or Edit to configure targeting rules and rollout percentage.',
                side: 'top',
            },
            {
                target: 'nav-modules',
                title: 'Explore all modules',
                description:
                    'Open Quotas & API Key, send real requests in Live Rust Engine (including 429 bursts), and inspect Audit & 1-Click Rollback.',
                side: 'right',
            },
            {
                target: 'topbar-help',
                title: 'Replay the guide anytime',
                description:
                    'Each module has its own interactive spotlight tour. Click this button whenever you want to replay the guide for the active tab.',
                side: 'bottom',
            },
        ],
        'dashboard.quotas': [
            {
                target: 'quotas-apikey',
                title: 'Environment API key',
                description:
                    'Only the SHA-256 digest is stored in PostgreSQL. Click Rotate API key to issue a fresh 256-bit key (revealed once) and immediately revoke the previous one.',
                side: 'right',
            },
            {
                target: 'quotas-ring',
                title: '24h traffic breakdown',
                description:
                    'Hover or focus legend rows to highlight the share of allowed evaluations (200), throttled requests (429), and reported client errors.',
                side: 'left',
            },
            {
                target: 'quotas-plans',
                title: 'Atomic Redis Lua plan limits',
                description:
                    'Set requests per minute (RPM) and monthly quotas for free, pro, and enterprise tiers. Updates sync straight to Redis.',
                side: 'top',
            },
            {
                target: 'quotas-telemetry',
                title: 'Variation exposure & tenant usage',
                description:
                    'Inspect which variations were served most often and which tenants hit their rate limits over the last 24 hours.',
                side: 'top',
            },
        ],
        'dashboard.playground': [
            {
                target: 'playground-form',
                title: 'Set evaluation context',
                description:
                    'Paste your environment API key (use the eye icon to reveal it), select a flag, tenant plan, and User ID used for deterministic SHA-256 bucketing.',
                side: 'right',
            },
            {
                target: 'playground-actions',
                title: 'Evaluate once or test HTTP 429 bursts',
                description:
                    'Click Evaluate once for a single decision or Burst x25 on the free plan to observe atomic HTTP 429 throttling live.',
                side: 'top',
            },
            {
                target: 'playground-curl',
                title: 'Ready-to-run cURL snippet',
                description:
                    'This snippet stays in sync with your inputs. Copy it to test direct calls against the Rust evaluation engine from your terminal.',
                side: 'top',
            },
            {
                target: 'playground-response',
                title: 'Live Rust engine response',
                description:
                    'Inspect the HTTP status, latency in ms, snapshot version, raw JSON payload, and burst latency bar chart here.',
                side: 'left',
            },
        ],
        'dashboard.audit': [
            {
                target: 'audit-list',
                title: 'Immutable trail & 1-click rollback',
                description:
                    'Every flag or quota change records a full snapshot. Click View diff to inspect Before and After JSON, or Rollback to restore the flag immediately in Redis.',
                side: 'top',
            },
        ],
        'dashboard.security': [
            {
                target: 'security-webhooks',
                title: 'Signed Webhooks (HMAC-SHA256)',
                description:
                    'Register public HTTPS endpoints to receive X-FlagForge-Signature events on flag updates, promotions, and canary aborts, with built-in SSRF protection.',
                side: 'right',
            },
            {
                target: 'security-mfa',
                title: 'Two-Factor Auth (TOTP)',
                description:
                    'Enable RFC 6238 TOTP authentication with 8 one-time recovery codes to protect operator access to the Control Plane.',
                side: 'left',
            },
        ],
    },
};
