export type Locale = 'pt-BR' | 'en';

export interface Translations {
    meta: {
        welcomeTitle: string;
        loginTitle: string;
        registerTitle: string;
        dashboardFallbackTitle: string;
        errorTitle: string;
    };
    common: {
        brand: string;
        languageLabel: string;
        signIn: string;
        createWorkspace: string;
        signOut: string;
        confirmRollback: (id: number) => string;
        confirmDeleteFlag: (key: string) => string;
        cancel: string;
        close: string;
        save: string;
        creating: string;
        saving: string;
        updating: string;
        copied: string;
        copyKey: string;
        returnHome: string;
        openMenu: string;
        closeMenu: string;
        skipToContent: string;
        showPassword: string;
        hidePassword: string;
        showApiKey: string;
        hideApiKey: string;
    };
    welcome: {
        nav: {
            architecture: string;
            workflows: string;
            capabilities: string;
            benchmarks: string;
            faq: string;
        };
        hero: {
            eyebrow: string;
            titleLine1: string;
            titleLine2: string;
            subtitle: string;
            primaryCta: string;
            secondaryCta: string;
            stageLabel: string;
            stageEnv: string;
            stageSyncBadge: string;
            stageFlagName: string;
            stageRolloutLabel: string;
            stagePlanLabel: string;
            stageStatusOn: string;
            stageStatusOff: string;
            stageEvalTitle: string;
            stageVariation: string;
            stageReason: string;
            stageQuota: string;
            stageLatency: string;
            stageReasonRule: string;
            stageReasonRollout: string;
            stageReasonDisabled: string;
            stageReasonQuota: string;
            stageInteractiveHint: string;
        };
        topology: {
            title: string;
            subtitle: string;
            selectPrompt: string;
            nodes: {
                control: {
                    tag: string;
                    title: string;
                    port: string;
                    summary: string;
                    bullets: string[];
                };
                bus: {
                    tag: string;
                    title: string;
                    port: string;
                    summary: string;
                    bullets: string[];
                };
                engine: {
                    tag: string;
                    title: string;
                    port: string;
                    summary: string;
                    bullets: string[];
                };
            };
        };
        roles: {
            title: string;
            subtitle: string;
            tabs: {
                product: {
                    label: string;
                    headline: string;
                    body: string;
                    points: string[];
                    codeLabel: string;
                };
                sre: {
                    label: string;
                    headline: string;
                    body: string;
                    points: string[];
                    codeLabel: string;
                };
                billing: {
                    label: string;
                    headline: string;
                    body: string;
                    points: string[];
                    codeLabel: string;
                };
            };
        };
        capabilities: {
            eyebrow: string;
            title: string;
            subtitle: string;
            items: {
                key: string;
                title: string;
                body: string;
                spec: string;
            }[];
        };
        benchmarks: {
            titleLead: string;
            titleMuted: string;
            footnote: string;
            metrics: {
                label: string;
                value: string;
                detail: string;
                fillPercent: number;
            }[];
        };
        faq: {
            title: string;
            subtitle: string;
            items: {
                q: string;
                a: string;
            }[];
        };
        footer: {
            ctaHeadline: string;
            ctaSub: string;
            colProduct: string;
            colEngine: string;
            colAccess: string;
            rights: string;
            stackNote: string;
        };
    };
    auth: {
        sideEyebrow: string;
        sideTitle: string;
        sideBody: string;
        sidePoints: string[];
        login: {
            title: string;
            subtitle: string;
            emailLabel: string;
            emailPlaceholder: string;
            passwordLabel: string;
            passwordPlaceholder: string;
            rememberLabel: string;
            submit: string;
            submitting: string;
            switchPrompt: string;
            switchLink: string;
        };
        register: {
            title: string;
            subtitle: string;
            nameLabel: string;
            namePlaceholder: string;
            emailLabel: string;
            emailPlaceholder: string;
            passwordLabel: string;
            passwordPlaceholder: string;
            passwordRules: { length: string; mixedCase: string; number: string; symbol: string };
            confirmLabel: string;
            confirmPlaceholder: string;
            submit: string;
            submitting: string;
            switchPrompt: string;
            switchLink: string;
        };
    };
    dashboard: {
        sidebar: {
            projects: string;
            selectProject: string;
            newProject: string;
            environments: string;
            navigation: string;
            operator: string;
            controlPlaneTag: string;
        };
        tabs: {
            flags: string;
            quotas: string;
            playground: string;
            audit: string;
        };
        kpis: {
            activeFlags: string;
            activeFlagsSub: string;
            snapshotVersion: string;
            snapshotVersionSub: string;
            evaluations24h: string;
            evaluations24hSub: string;
            throttledErrors: string;
            throttledErrorsSub: string;
        };
        revealedKey: {
            title: string;
            dismissAria: string;
            testPlayground: string;
        };
        flags: {
            heading: string;
            subtitle: string;
            newFlag: string;
            createTitle: string;
            keyLabel: string;
            keyPlaceholder: string;
            nameLabel: string;
            namePlaceholder: string;
            kindLabel: string;
            defaultVarLabel: string;
            rolloutLabel: string;
            descLabel: string;
            descPlaceholder: string;
            createSubmit: string;
            emptyTitle: string;
            emptySub: string;
            rulesCount: string;
            canaryStep: string;
            rolloutShort: string;
            on: string;
            off: string;
            canary: string;
            edit: string;
            workflowActive: string;
            stepsLabel: string;
            intervalLabel: string;
            autoAbortLabel: string;
            cancelWorkflow: string;
            canaryTitle: string;
            canaryDesc: string;
            canaryStepsInput: string;
            canaryIntervalInput: string;
            canaryErrorRateInput: string;
            launchCanary: string;
            defaultVarEditLabel: string;
            globalRollout: string;
            abWeights: string;
            targetingRules: string;
            addRule: string;
            noRules: string;
            ruleAttrPlaceholder: string;
            ruleValuesPlaceholder: string;
            ruleVarPlaceholder: string;
            removeRuleAria: string;
            deleteFlag: string;
            publishing: string;
            saveSyncRedis: string;
            toggleAria: string;
        };
        quotas: {
            apiKeyHeading: string;
            snapshotPrefix: string;
            apiKeyDesc: string;
            rotating: string;
            rotateKey: string;
            eval24h: string;
            eval24hSub: string;
            throttled429: string;
            throttled429Sub: string;
            clientErrors: string;
            clientErrorsSub: string;
            planLimitsTitle: string;
            planLimitsSub: string;
            rpmLabel: string;
            monthlyLabel: string;
            updateBtn: string;
            ringTitle: string;
            ringSub: string;
            ringTotalLabel: string;
            ringAllowed: string;
            ringBlocked: string;
            ringErrors: string;
            ringEmpty: string;
            variationExposure: string;
            tenantConsumption: string;
            hitsSuffix: string;
            blockedSuffix: string;
            errSuffix: string;
            okSuffix: string;
            noMetricsYet: string;
        };
        playground: {
            heading: string;
            subtitle: string;
            apiKeyLabel: string;
            flagLabel: string;
            planLabel: string;
            userIdLabel: string;
            tenantIdLabel: string;
            attrKeyLabel: string;
            attrValueLabel: string;
            missingKeyError: string;
            proxyError: string;
            evaluateOnce: string;
            burst: string;
            running: string;
            latestResponse: string;
            emptyResponse: string;
            traceHistory: string;
            remainingPrefix: string;
            burstVisualizer: string;
            curlPreview: string;
            copyCurl: string;
        };
        audit: {
            heading: string;
            eventsCount: string;
            empty: string;
            hideDiff: string;
            viewDiff: string;
            restoring: string;
            rollback: string;
            before: string;
            after: string;
        };
        newProjectModal: {
            title: string;
            subtitle: string;
            nameLabel: string;
            namePlaceholder: string;
            slugLabel: string;
            slugPlaceholder: string;
            descLabel: string;
            descPlaceholder: string;
            submit: string;
        };
        emptyProjects: {
            title: string;
            cta: string;
        };
        tutorial: {
            openButton: string;
            modalTitle: string;
            modalSubtitle: string;
            stepCounter: string;
            prevStep: string;
            nextStep: string;
            finish: string;
            goToTab: string;
            dontShowAgain: string;
            quickTipToggle: string;
            steps: {
                id: string;
                tab: 'flags' | 'quotas' | 'playground' | 'audit';
                badge: string;
                title: string;
                summary: string;
                checklist: string[];
                tryIt: string;
            }[];
            tabGuides: {
                flags: { title: string; points: string[] };
                quotas: { title: string; points: string[] };
                playground: { title: string; points: string[] };
                audit: { title: string; points: string[] };
            };
        };
    };
    error: {
        subtitle: string;
    };
}

export const translations: Record<Locale, Translations> = {
    'pt-BR': {
        meta: {
            welcomeTitle: 'FlagForge | Feature Flags, Rollout Progressivo e Quotas por Tenant',
            loginTitle: 'Entrar | FlagForge',
            registerTitle: 'Criar Workspace | FlagForge',
            dashboardFallbackTitle: 'Painel de Controle',
            errorTitle: 'Erro | FlagForge',
        },
        common: {
            brand: 'FlagForge',
            languageLabel: 'Alterar idioma',
            signIn: 'Entrar',
            createWorkspace: 'Criar workspace',
            signOut: 'Sair',
            confirmRollback: (id: number) =>
                `Reverter a mudança do evento #${id}? O snapshot será republicado no Redis imediatamente.`,
            confirmDeleteFlag: (key: string) =>
                `Excluir a flag ${key}? Clientes que a avaliarem passarão a receber flag_not_found.`,
            cancel: 'Cancelar',
            close: 'Fechar',
            save: 'Salvar',
            creating: 'Criando...',
            saving: 'Salvando...',
            updating: 'Atualizando...',
            copied: 'Copiada',
            copyKey: 'Copiar chave',
            returnHome: 'Voltar ao FlagForge',
            openMenu: 'Abrir menu de navegação',
            closeMenu: 'Fechar menu',
            skipToContent: 'Pular para o conteúdo',
            showPassword: 'Mostrar senha',
            hidePassword: 'Ocultar senha',
            showApiKey: 'Mostrar chave API',
            hideApiKey: 'Ocultar chave API',
        },
        welcome: {
            nav: {
                architecture: 'Arquitetura',
                workflows: 'Fluxos',
                capabilities: 'Recursos',
                benchmarks: 'Benchmarks',
                faq: 'FAQ',
            },
            hero: {
                eyebrow: 'Control Plane em Go + Evaluation Engine em Rust',
                titleLine1: 'Rollout progressivo e quotas atômicas',
                titleLine2: 'sem pagar o imposto de latência.',
                subtitle:
                    'Gerencie feature flags, auditoria com rollback em 1 clique e workflows canário duráveis em Laravel Go enquanto um motor em Laravel Rust avalia regras e quotas Redis Lua em escala.',
                primaryCta: 'Abrir painel de controle',
                secondaryCta: 'Entrar no workspace',
                stageLabel: 'Simulador interativo do motor',
                stageEnv: 'prod · snapshot v14',
                stageSyncBadge: 'Redis sync < 1 ms',
                stageFlagName: 'ai-checkout',
                stageRolloutLabel: 'Exposição global',
                stagePlanLabel: 'Plano do tenant',
                stageStatusOn: 'ATIVA',
                stageStatusOff: 'DESLIGADA',
                stageEvalTitle: 'Decisão do Evaluation Engine (Rust)',
                stageVariation: 'variação',
                stageReason: 'motivo',
                stageQuota: 'quota rpm',
                stageLatency: 'latência estimada',
                stageReasonRule: 'regra: plan == enterprise',
                stageReasonRollout: 'bucket sha256 <= rollout',
                stageReasonDisabled: 'flag desabilitada (kill switch)',
                stageReasonQuota: 'limite de RPM do plano excedido (HTTP 429)',
                stageInteractiveHint: 'Ajuste o switch, o percentual ou o plano para testar a regra ao vivo.',
            },
            topology: {
                title: 'Dois planos separados, uma única fonte de verdade.',
                subtitle:
                    'Mutações administrativas ficam isoladas no Control Plane em Go. O tráfego de produção atinge apenas o Evaluation Engine em Rust lendo snapshots em Redis.',
                selectPrompt: 'Clique em um nó para inspecionar o contrato técnico.',
                nodes: {
                    control: {
                        tag: 'Plano de Controle',
                        title: 'Laravel for Go',
                        port: ':8000',
                        summary:
                            'Interface operacional Inertia + React, autenticação de sessão, rotação de chaves SHA-256, trilha de auditoria imutável e workflows canário duráveis.',
                        bullets: [
                            'Isolamento multi-tenant estrito em todas as rotas',
                            'Snapshots publicados atomicamente no Redis a cada mutação',
                            'Workflows duráveis com auto-abort quando a taxa de erro sobe',
                        ],
                    },
                    bus: {
                        tag: 'Estado e Quotas',
                        title: 'PostgreSQL 17 + Redis 7 Lua',
                        port: '5432 / 6379',
                        summary:
                            'PostgreSQL guarda projetos, flags, histórico before/after e telemetria agregada. Redis serve snapshots em memória e executa scripts Lua atômicos de rate limit.',
                        bullets: [
                            'Script Lua único valida janela RPM e cota mensal sem race condition',
                            'Fallback automático para PostgreSQL se o snapshot expirar',
                            'Chaves de API armazenadas exclusivamente como hash SHA-256',
                        ],
                    },
                    engine: {
                        tag: 'Plano de Dados',
                        title: 'Laravel for Rust (Tokio)',
                        port: ':8001',
                        summary:
                            'Motor assíncrono de avaliação de flags em alta concorrência com bucketing determinístico SHA-256 e jobs em fila para persistir métricas sem travar a resposta.',
                        bullets: [
                            'HTTP 200 com X-RateLimit-Remaining, X-Quota-Used e X-Snapshot-Version',
                            'Bloqueio determinístico HTTP 429 ao atingir o teto do plano',
                            'Telemetria assíncrona agregada em evaluation_metrics via queue worker',
                        ],
                    },
                },
            },
            roles: {
                title: 'Feito para quem entrega código, opera SLA e cobra por uso.',
                subtitle: 'Alterne entre visões operacionais para ver como o FlagForge entra no fluxo do time.',
                tabs: {
                    product: {
                        label: 'Engenharia de Produto',
                        headline: 'Experimentos A/B determinísticos sem flickering entre sessões.',
                        body: 'Cada combinação de ambiente, flag e user_id gera um hash SHA-256 consistente entre 0 e 99. O usuário permanece no mesmo bucket mesmo quando o rollout avança de 10% para 50%.',
                        points: [
                            'Suporte a flags booleanas (kill switch) e multivariadas com pesos',
                            'Regras de segmentação avaliadas de cima para baixo (eq, neq, in, contains)',
                            'Edição instantânea propagada ao Redis sem redeploy',
                        ],
                        codeLabel: 'POST /api/v1/evaluate (Resposta Rust)',
                    },
                    sre: {
                        label: 'Plataforma e SRE',
                        headline: 'Canário durável com rollback em 1 clique quando o erro dispara.',
                        body: 'Dispare rollouts em etapas (10% -> 25% -> 50% -> 100%) orquestrados por workflow durável em Go. Se a taxa de erro do cliente ultrapassar o limite, a flag volta a 0% automaticamente.',
                        points: [
                            'Diff completo before/after gravado em audit_logs a cada alteração',
                            'Rollback em 1 clique restaura o snapshot anterior e ressincroniza o Redis',
                            'Cancelamento imediato de workflows em andamento pelo painel',
                        ],
                        codeLabel: 'Workflow Canário + Auditoria',
                    },
                    billing: {
                        label: 'SaaS Billing e Quotas',
                        headline: 'Limites por plano respeitados mesmo sob rajadas paralelas.',
                        body: 'Defina RPM e cota mensal para planos free, pro e enterprise por ambiente. O script Lua no Redis garante que 35 requisições simultâneas contra um limite de 20 RPM resultem exatamente em 20 aceitas e 15 bloqueadas.',
                        points: [
                            'Zero overage por condição de corrida em bursts concorrentes',
                            'Headers padronizados expõem saldo restante ao cliente chamador',
                            'Consumo por tenant consolidado nas últimas 24h direto no painel',
                        ],
                        codeLabel: 'Headers de Quota Atômica (Redis Lua)',
                    },
                },
            },
            capabilities: {
                eyebrow: 'Núcleo de Engenharia',
                title: 'Quatro garantias que não quebram sob carga real.',
                subtitle:
                    'Cada componente foi implementado e verificado ponta a ponta entre Go, Rust, PostgreSQL e Redis.',
                items: [
                    {
                        key: '01 / BUCKETING',
                        title: 'Hash determinístico SHA-256',
                        body: 'Coortes estáveis por chave de usuário e flag. Sem dependência de estado por instância e sem oscilação ao escalar réplicas do motor Rust.',
                        spec: 'sha256(env:flag:user_id) % 100',
                    },
                    {
                        key: '02 / CANÁRIO',
                        title: 'Workflows progressivos duráveis',
                        body: 'Avanço automático por etapas temporizadas no Control Plane Go com checagem de taxa de erro em evaluation_metrics e auto-abort para 0%.',
                        spec: 'steps: [10, 25, 50, 100] | auto-abort',
                    },
                    {
                        key: '03 / QUOTAS',
                        title: 'Enforcement atômico em Redis Lua',
                        body: 'Verificação e incremento de janela por minuto e cota mensal em uma única operação atômica no Redis, eliminando race conditions sob burst.',
                        spec: 'EVALSHA -> 200 OK | 429 Too Many Requests',
                    },
                    {
                        key: '04 / AUDITORIA',
                        title: 'Trilha imutável e rollback em 1 clique',
                        body: 'Toda criação, toggle ou edição grava snapshots JSON completos antes e depois, permitindo restaurar o estado exato da flag instantaneamente.',
                        spec: 'audit_logs (before_json -> after_json)',
                    },
                ],
            },
            benchmarks: {
                titleLead: 'Números medidos no binário real,',
                titleMuted: 'não estimativas de slide.',
                footnote:
                    'Medições locais reproduzíveis via make bench (benchmarks/run.mjs) contra os binários compilados de Go e Rust com PostgreSQL 17 e Redis 7 em Docker.',
                metrics: [
                    {
                        label: 'Throughput sustentado (64 conexões)',
                        value: '2.581 req/s',
                        detail: '100% HTTP 200 no motor Rust (release)',
                        fillPercent: 92,
                    },
                    {
                        label: 'Latência mediana (p50 / p95)',
                        value: '11,08 ms',
                        detail: 'p95 em 22,00 ms sob concorrência contínua',
                        fillPercent: 86,
                    },
                    {
                        label: 'Burst atômico (35 reqs vs 20 RPM)',
                        value: '20 OK / 15 429',
                        detail: '0 race conditions no script Redis Lua',
                        fillPercent: 100,
                    },
                    {
                        label: 'Telemetria assíncrona por job',
                        value: '~1,3 ms/job',
                        detail: 'Worker drena fila para Postgres sem bloquear o client',
                        fillPercent: 95,
                    },
                ],
            },
            faq: {
                title: 'Perguntas técnicas frequentes',
                subtitle: 'Detalhes diretos sobre como o FlagForge funciona por baixo dos panos.',
                items: [
                    {
                        q: 'Por que separar Control Plane em Go e Evaluation Engine em Rust?',
                        a: 'O painel administrativo precisa de sessão, auditoria transacional, CRUD rico e workflows duráveis; já o endpoint de avaliação recebe alto volume de leitura e enforcement de quota. Separar os planos evita que picos de tráfego derrubem o painel ou que consultas administrativas afetem o p99 da avaliação.',
                    },
                    {
                        q: 'O que acontece se o Redis reiniciar ou perder um snapshot?',
                        a: 'O motor Rust faz fallback transparente para o PostgreSQL pelo hash SHA-256 da chave de API, reconstrói o snapshot do ambiente e responde normalmente sem falhar a avaliação.',
                    },
                    {
                        q: 'As chaves de API ficam visíveis no banco de dados?',
                        a: 'Não. Ao provisionar um projeto ou rotacionar a chave de um ambiente, o texto puro é exibido uma única vez no banner da sessão. Apenas o prefixo curto e o hash SHA-256 são persistidos.',
                    },
                    {
                        q: 'Como testar o limite 429 diretamente pela interface?',
                        a: 'Dentro do painel, abra a aba Motor Rust ao Vivo, informe a chave do ambiente (ou rotacione para preencher automaticamente), selecione o plano free e clique em Rajada x25 para visualizar cada resposta HTTP 200 e 429 em tempo real.',
                    },
                ],
            },
            footer: {
                ctaHeadline: 'Pronto para operar flags e quotas com previsibilidade?',
                ctaSub: 'Provisione um workspace com ambientes prod, staging e dev em segundos.',
                colProduct: 'Plataforma',
                colEngine: 'Arquitetura',
                colAccess: 'Acesso',
                rights: 'FlagForge — Control Plane & Evaluation Engine.',
                stackNote: 'Laravel Go + Laravel Rust + PostgreSQL + Redis',
            },
        },
        auth: {
            sideEyebrow: 'Control Plane Multi-Tenant',
            sideTitle: 'Controle total sobre cada flag antes de chegar em produção.',
            sideBody:
                'Provisione ambientes isolados, rotacione chaves SHA-256, dispare rollouts canário duráveis e valide decisões ao vivo contra o motor Rust.',
            sidePoints: [
                'Ambientes prod, staging e dev provisionados automaticamente',
                'Quotas free, pro e enterprise prontas para enforcement em Redis Lua',
                'Auditoria completa com diff JSON e rollback em 1 clique',
            ],
            login: {
                title: 'Entrar no Control Plane',
                subtitle: 'Gerencie feature flags, rollouts progressivos e quotas de API.',
                emailLabel: 'E-mail corporativo',
                emailPlaceholder: 'operador@empresa.com',
                passwordLabel: 'Senha',
                passwordPlaceholder: 'Digite sua senha',
                rememberLabel: 'Manter sessão ativa neste dispositivo',
                submit: 'Entrar',
                submitting: 'Entrando...',
                switchPrompt: 'Ainda não tem workspace?',
                switchLink: 'Criar conta com flags iniciais',
            },
            register: {
                title: 'Criar seu workspace',
                subtitle: 'Provisiona um projeto inicial com chaves prod, staging e dev prontas para o motor Rust.',
                nameLabel: 'Nome completo',
                namePlaceholder: 'Ada Lovelace',
                emailLabel: 'E-mail corporativo',
                emailPlaceholder: 'ada@acme.dev',
                passwordLabel: 'Senha',
                passwordPlaceholder: 'Crie uma senha forte',
                passwordRules: {
                    length: 'Pelo menos 8 caracteres',
                    mixedCase: 'Maiúscula e minúscula',
                    number: 'Um número',
                    symbol: 'Um símbolo (ex: ! @ # $)',
                },
                confirmLabel: 'Confirmar senha',
                confirmPlaceholder: 'Repita a senha',
                submit: 'Criar workspace',
                submitting: 'Provisionando workspace...',
                switchPrompt: 'Já possui uma conta?',
                switchLink: 'Entrar',
            },
        },
        dashboard: {
            sidebar: {
                projects: 'Projeto ativo',
                selectProject: 'Selecionar projeto',
                newProject: 'Novo projeto',
                environments: 'Ambientes',
                navigation: 'Módulos',
                operator: 'Operador',
                controlPlaneTag: 'Control Plane',
            },
            tabs: {
                flags: 'Feature Flags',
                quotas: 'Quotas e Chave API',
                playground: 'Motor Rust ao Vivo',
                audit: 'Auditoria e Rollback',
            },
            kpis: {
                activeFlags: 'Flags ativas',
                activeFlagsSub: 'habilitadas neste ambiente',
                snapshotVersion: 'Versão do snapshot',
                snapshotVersionSub: 'sincronizado no Redis',
                evaluations24h: 'Avaliações (24h)',
                evaluations24hSub: 'telemetria via fila Rust',
                throttledErrors: 'Bloqueios 429 / Erros',
                throttledErrorsSub: 'enforced por Redis Lua',
            },
            revealedKey: {
                title: 'Nova chave de API ({env}) — exibida apenas uma vez',
                dismissAria: 'Dispensar banner da chave',
                testPlayground: 'Testar no Playground',
            },
            flags: {
                heading: 'Feature Flags',
                subtitle:
                    'Cada alteração grava um snapshot de auditoria atomicamente e publica no Redis para avaliação imediata em Rust.',
                newFlag: 'Nova flag',
                createTitle: 'Criar Feature Flag em {env}',
                keyLabel: 'Chave da flag (kebab-case)',
                keyPlaceholder: 'novo-checkout-ui',
                nameLabel: 'Nome de exibição',
                namePlaceholder: 'Novo Checkout UI',
                kindLabel: 'Tipo da flag',
                defaultVarLabel: 'Variação padrão',
                rolloutLabel: 'Rollout inicial (%)',
                descLabel: 'Descrição',
                descPlaceholder: 'Observações opcionais',
                createSubmit: 'Criar flag',
                emptyTitle: 'Nenhuma feature flag em {env} ainda',
                emptySub: 'Crie acima seu primeiro kill switch booleano ou experimento multivariado.',
                rulesCount: 'regras',
                canaryStep: 'Canário',
                rolloutShort: 'Rollout',
                on: 'ATIVA',
                off: 'INATIVA',
                canary: 'Canário',
                edit: 'Editar',
                workflowActive: 'Workflow Durável Ativo',
                stepsLabel: 'Etapas:',
                intervalLabel: 'Intervalo:',
                autoAbortLabel: 'Auto-abort >',
                cancelWorkflow: 'Cancelar workflow',
                canaryTitle: 'Iniciar Rollout Progressivo Durável (Laravel Go Workflow)',
                canaryDesc:
                    'Avança o rollout automaticamente pelas etapas e aborta de volta para 0% se a taxa de erro do cliente exceder o limite.',
                canaryStepsInput: 'Etapas percentuais (separadas por vírgula)',
                canaryIntervalInput: 'Intervalo entre etapas (segundos)',
                canaryErrorRateInput: 'Taxa máxima de erro para auto-abort (%)',
                launchCanary: 'Disparar workflow canário',
                defaultVarEditLabel: 'Variação padrão (desligada / fora de regra)',
                globalRollout: 'Rollout global:',
                abWeights: 'Pesos A/B Multivariados',
                targetingRules: 'Regras de Segmentação (avaliadas de cima para baixo)',
                addRule: 'Adicionar regra',
                noRules: 'Sem regras de segmentação. As requisições seguem direto para o percentual global de rollout.',
                ruleAttrPlaceholder: 'plan / region / tenant_id',
                ruleValuesPlaceholder: 'pro, enterprise',
                ruleVarPlaceholder: 'variação',
                removeRuleAria: 'Remover regra',
                deleteFlag: 'Excluir flag',
                publishing: 'Publicando...',
                saveSyncRedis: 'Salvar e sincronizar Redis',
                toggleAria: 'Alternar flag',
            },
            quotas: {
                apiKeyHeading: 'Chave de API do Ambiente ({env})',
                snapshotPrefix: 'snapshot v',
                apiKeyDesc:
                    'Apenas o hash SHA-256 é salvo no PostgreSQL e indexado no Redis. Rotacionar gera uma nova chave de 256 bits e revoga o snapshot anterior imediatamente.',
                rotating: 'Rotacionando...',
                rotateKey: 'Rotacionar chave API',
                eval24h: 'Avaliações (24h)',
                eval24hSub: 'Persistidas via jobs de fila Rust',
                throttled429: 'Bloqueadas (429)',
                throttled429Sub: 'Barradas atomicamente pelo Redis Lua',
                clientErrors: 'Erros de Cliente',
                clientErrorsSub: 'Monitorados pelos workflows canário',
                planLimitsTitle: 'Limites de Taxa e Quotas Mensais por Plano',
                planLimitsSub:
                    'Alterações sincronizam imediatamente com o Redis e são aplicadas atomicamente por tenant em cada requisição ao motor Rust.',
                rpmLabel: 'Requisições / minuto',
                monthlyLabel: 'Quota mensal',
                updateBtn: 'Atualizar',
                ringTitle: 'Distribuição de Tráfego (24h)',
                ringSub: 'Proporção entre avaliações liberadas, bloqueios 429 e erros reportados.',
                ringTotalLabel: 'Total 24h',
                ringAllowed: 'Liberadas (200)',
                ringBlocked: 'Bloqueadas (429)',
                ringErrors: 'Erros cliente',
                ringEmpty: 'Execute chamadas no Motor Rust ao Vivo para popular a telemetria.',
                variationExposure: 'Exposição por Variação (24h)',
                tenantConsumption: 'Consumo por Tenant (24h)',
                hitsSuffix: 'hits',
                blockedSuffix: 'bloqueadas',
                errSuffix: 'erros',
                okSuffix: 'ok',
                noMetricsYet: 'Nenhum evento consolidado nas últimas 24h.',
            },
            playground: {
                heading: 'Avaliador do Motor Rust ao Vivo',
                subtitle: 'Envie chamadas reais pelo proxy autenticado do Control Plane para o motor Tokio.',
                apiKeyLabel: 'Chave de API do ambiente',
                flagLabel: 'Feature flag',
                planLabel: 'Plano do tenant',
                userIdLabel: 'User ID (semente do bucket)',
                tenantIdLabel: 'Tenant ID (chave da quota)',
                attrKeyLabel: 'Chave de atributo extra',
                attrValueLabel: 'Valor do atributo extra',
                missingKeyError: 'Cole a chave de API do ambiente (ou rotacione a chave em Quotas e Chave API).',
                proxyError: 'Não foi possível alcançar o proxy do playground no Control Plane.',
                evaluateOnce: 'Avaliar 1x',
                burst: 'Rajada x25 (testar 429)',
                running: 'Executando...',
                latestResponse: 'Última resposta do Motor Rust',
                emptyResponse:
                    'Envie uma avaliação para inspecionar a decisão em Rust, hash de bucket e headers atômicos de quota.',
                traceHistory: 'Histórico de Requisições',
                remainingPrefix: 'restante:',
                burstVisualizer: 'Latência e Status da Rajada',
                curlPreview: 'Equivalente em cURL',
                copyCurl: 'Copiar cURL',
            },
            audit: {
                heading: 'Trilha de Auditoria e Rollback em 1 Clique',
                eventsCount: 'Últimos {count} eventos',
                empty: 'Nenhum evento de auditoria registrado ainda.',
                hideDiff: 'Ocultar diff',
                viewDiff: 'Ver diff',
                restoring: 'Restaurando...',
                rollback: 'Rollback',
                before: 'Antes',
                after: 'Depois',
            },
            newProjectModal: {
                title: 'Novo Projeto',
                subtitle:
                    'Provisiona automaticamente ambientes Production, Staging e Development com quotas padrão por plano.',
                nameLabel: 'Nome do projeto',
                namePlaceholder: 'Plataforma de Pagamentos',
                slugLabel: 'Slug',
                slugPlaceholder: 'plataforma-pagamentos',
                descLabel: 'Descrição',
                descPlaceholder: 'Resumo opcional',
                submit: 'Criar projeto',
            },
            emptyProjects: {
                title: 'Crie seu primeiro projeto para provisionar chaves de API prod, staging e dev.',
                cta: 'Criar projeto',
            },
            tutorial: {
                openButton: 'Tutorial',
                modalTitle: 'Guia rápido do FlagForge',
                modalSubtitle: 'Aprenda a operar cada módulo do Control Plane e testar o motor Rust ao vivo.',
                stepCounter: 'Passo {current} de {total}',
                prevStep: 'Anterior',
                nextStep: 'Próximo',
                finish: 'Concluir guia',
                goToTab: 'Abrir este módulo',
                dontShowAgain: 'Não abrir automaticamente ao entrar',
                quickTipToggle: 'Como funciona',
                steps: [
                    {
                        id: 'overview',
                        tab: 'flags',
                        badge: '01 / ARQUITETURA',
                        title: 'Control Plane (Go) + Evaluation Engine (Rust)',
                        summary:
                            'Tudo o que você edita aqui no painel em Go é gravado no PostgreSQL e publicado como snapshot versionado (vN) no Redis. Suas aplicações clientes consultam apenas o motor Rust (:8001), que lê direto do Redis sem tocar no banco.',
                        checklist: [
                            'Use a barra lateral esquerda para trocar de projeto ou alternar entre prod, staging e dev.',
                            'Acompanhe a versão do snapshot (vN) e as métricas das últimas 24h na faixa de KPIs no topo.',
                        ],
                        tryIt: 'Confira qual ambiente está ativo na barra lateral e observe o número do snapshot vN.',
                    },
                    {
                        id: 'flags',
                        tab: 'flags',
                        badge: '02 / FEATURE FLAGS',
                        title: 'Kill Switch, Segmentação e Canário Durável',
                        summary:
                            'Controle liberações sem precisar de novo deploy. Cada flag suporta liga/desliga instantâneo, rollout percentual determinístico via SHA-256, regras por atributo (plan, region, tenant_id) e workflows canário automáticos.',
                        checklist: [
                            'Clique em ATIVA/INATIVA para acionar o kill switch e sincronizar o Redis na hora.',
                            'Clique em Editar para ajustar o slider de rollout, pesos A/B multivariados ou adicionar regras.',
                            'Clique em Canário para disparar etapas (ex.: 10, 25, 50, 100%) com auto-abort se a taxa de erro subir.',
                        ],
                        tryIt: 'Abra Editar em uma flag ou clique em + Nova flag para criar seu primeiro experimento.',
                    },
                    {
                        id: 'quotas',
                        tab: 'quotas',
                        badge: '03 / QUOTAS E CHAVE API',
                        title: 'Chaves SHA-256 e Limites Atômicos em Redis Lua',
                        summary:
                            'Cada ambiente possui uma chave de API própria armazenada apenas como hash SHA-256 e limites de requisições por minuto (RPM) e cota mensal por plano (free, pro, enterprise).',
                        checklist: [
                            'Clique em Rotacionar chave API para gerar uma nova chave de 256 bits (exibida uma única vez no banner).',
                            'Ajuste RPM ou Quota mensal de qualquer plano e clique em Atualizar para aplicar imediatamente no Redis.',
                            'Passe o mouse ou foque nos itens do gráfico de anel 24h para inspecionar chamadas 200 OK vs bloqueios 429.',
                        ],
                        tryIt: 'Rotacione a chave do ambiente atual para já preenchê-la automaticamente no Playground.',
                    },
                    {
                        id: 'playground',
                        tab: 'playground',
                        badge: '04 / MOTOR RUST AO VIVO',
                        title: 'Teste Avaliações Reais e Rajadas HTTP 429',
                        summary:
                            'O Playground envia requisições autenticadas do painel para o motor Rust (:8001), mostrando a variação escolhida, o motivo da regra, a latência em ms e os headers de quota em tempo real.',
                        checklist: [
                            'Informe a chave de API do ambiente, escolha uma flag e um plano (ex.: free com limite de 20 RPM).',
                            'Clique em Avaliar 1x para ver o JSON completo e o comando cURL equivalente pronto para copiar.',
                            'Clique em Rajada x25 para disparar chamadas em sequência e ver o HTTP 429 atômico.',
                        ],
                        tryIt: 'Teste mudar o plano de free para enterprise e veja a regra de segmentação responder na hora.',
                    },
                    {
                        id: 'audit',
                        tab: 'audit',
                        badge: '05 / AUDITORIA E ROLLBACK',
                        title: 'Histórico Imutável e Rollback em 1 Clique',
                        summary:
                            'Toda criação, alteração, toggle ou mudança de quota gera um registro imutável com o snapshot JSON completo de Antes e Depois.',
                        checklist: [
                            'Clique em Ver diff em qualquer evento para comparar lado a lado o JSON anterior e o novo.',
                            'Clique em Rollback para restaurar instantaneamente o estado anterior da flag e republicar no Redis.',
                        ],
                        tryIt: 'Altere uma flag na aba Feature Flags, volte aqui em Auditoria e teste o botão Rollback.',
                    },
                ],
                tabGuides: {
                    flags: {
                        title: 'Dicas rápidas — Feature Flags',
                        points: [
                            'O botão ATIVA/INATIVA atua como kill switch imediato e atualiza o snapshot no Redis.',
                            'Em Editar, regras de segmentação são avaliadas de cima para baixo antes do percentual global.',
                            'Em Canário, o workflow durável em Go avança os percentuais sozinho e aborta para 0% se erros excederem o teto.',
                        ],
                    },
                    quotas: {
                        title: 'Dicas rápidas — Quotas e Chave API',
                        points: [
                            'A chave bruta só aparece uma vez após criar o projeto ou rotacionar; apenas o hash SHA-256 fica no banco.',
                            'Limites RPM e mensais são aplicados por tenant em um único script Lua no Redis, sem race conditions.',
                            'O gráfico de anel consolida a telemetria assíncrona gravada pelo queue worker em Rust nas últimas 24h.',
                        ],
                    },
                    playground: {
                        title: 'Dicas rápidas — Motor Rust ao Vivo',
                        points: [
                            'Por segurança, o proxy só aceita chaves de API pertencentes a ambientes do seu próprio workspace.',
                            'Mude User ID para ver o bucketing determinístico SHA-256 ou use Rajada x25 no plano free para testar HTTP 429.',
                            'O bloco cURL abaixo atualiza automaticamente com seus parâmetros para integração direta em serviços externos.',
                        ],
                    },
                    audit: {
                        title: 'Dicas rápidas — Auditoria e Rollback',
                        points: [
                            'Clique em Ver diff para inspecionar exatamente quais campos mudaram entre Antes e Depois.',
                            'O botão Rollback restaura a configuração da flag gravada naquele evento e incrementa a versão do snapshot no Redis.',
                        ],
                    },
                },
            },
        },
        error: {
            subtitle: 'O Control Plane não conseguiu concluir esta solicitação.',
        },
    },
    en: {
        meta: {
            welcomeTitle: 'FlagForge | Feature Flags, Progressive Rollouts & Tenant Quotas',
            loginTitle: 'Sign in | FlagForge',
            registerTitle: 'Create Workspace | FlagForge',
            dashboardFallbackTitle: 'Control Plane',
            errorTitle: 'Error | FlagForge',
        },
        common: {
            brand: 'FlagForge',
            languageLabel: 'Switch language',
            signIn: 'Sign in',
            createWorkspace: 'Create workspace',
            signOut: 'Sign out',
            confirmRollback: (id: number) =>
                `Revert the change from event #${id}? The snapshot is republished to Redis immediately.`,
            confirmDeleteFlag: (key: string) =>
                `Delete flag ${key}? Clients evaluating it will start receiving flag_not_found.`,
            cancel: 'Cancel',
            close: 'Close',
            save: 'Save',
            creating: 'Creating...',
            saving: 'Saving...',
            updating: 'Updating...',
            copied: 'Copied',
            copyKey: 'Copy key',
            returnHome: 'Return to FlagForge',
            openMenu: 'Open navigation menu',
            closeMenu: 'Close menu',
            skipToContent: 'Skip to content',
            showPassword: 'Show password',
            hidePassword: 'Hide password',
            showApiKey: 'Show API key',
            hideApiKey: 'Hide API key',
        },
        welcome: {
            nav: {
                architecture: 'Architecture',
                workflows: 'Workflows',
                capabilities: 'Capabilities',
                benchmarks: 'Benchmarks',
                faq: 'FAQ',
            },
            hero: {
                eyebrow: 'Go Control Plane + Rust Evaluation Engine',
                titleLine1: 'Progressive rollouts and tenant quotas',
                titleLine2: 'without the latency tax.',
                subtitle:
                    'Operate feature flags, 1-click audit rollbacks, and durable canary workflows from a Laravel Go control plane while a Laravel Rust engine evaluates rules and atomic Redis Lua quotas at speed.',
                primaryCta: 'Launch control plane',
                secondaryCta: 'Sign in to workspace',
                stageLabel: 'Interactive Engine Simulator',
                stageEnv: 'prod · snapshot v14',
                stageSyncBadge: 'Redis sync < 1 ms',
                stageFlagName: 'ai-checkout',
                stageRolloutLabel: 'Global exposure',
                stagePlanLabel: 'Tenant plan',
                stageStatusOn: 'ENABLED',
                stageStatusOff: 'DISABLED',
                stageEvalTitle: 'Rust Evaluation Engine Decision',
                stageVariation: 'variation',
                stageReason: 'reason',
                stageQuota: 'rpm quota',
                stageLatency: 'est. latency',
                stageReasonRule: 'rule: plan == enterprise',
                stageReasonRollout: 'sha256 bucket <= rollout',
                stageReasonDisabled: 'flag disabled (kill switch)',
                stageReasonQuota: 'plan RPM limit exceeded (HTTP 429)',
                stageInteractiveHint: 'Toggle the switch, rollout slider, or tenant plan to test evaluation live.',
            },
            topology: {
                title: 'Two isolated planes, one source of truth.',
                subtitle:
                    'Administrative mutations stay isolated inside the Go Control Plane. Production traffic hits only the Rust Evaluation Engine reading in-memory Redis snapshots.',
                selectPrompt: 'Select any node to inspect its operational contract.',
                nodes: {
                    control: {
                        tag: 'Control Plane',
                        title: 'Laravel for Go',
                        port: ':8000',
                        summary:
                            'Inertia + React operational console, session auth, SHA-256 API key rotation, immutable audit trail, and durable canary rollout workflows.',
                        bullets: [
                            'Strict cross-tenant isolation across every route and resource',
                            'Atomic Redis snapshot publication on every flag or quota mutation',
                            'Durable workflows with automatic abort on client error spikes',
                        ],
                    },
                    bus: {
                        tag: 'State & Quotas',
                        title: 'PostgreSQL 17 + Redis 7 Lua',
                        port: '5432 / 6379',
                        summary:
                            'PostgreSQL persists projects, flags, before/after audit diffs, and aggregated telemetry. Redis serves hot snapshots and executes atomic Lua rate-limit scripts.',
                        bullets: [
                            'Single Lua script enforces RPM and monthly limits with zero races',
                            'Transparent PostgreSQL fallback if a Redis snapshot is cold',
                            'API keys stored exclusively as SHA-256 digests',
                        ],
                    },
                    engine: {
                        tag: 'Data Plane',
                        title: 'Laravel for Rust (Tokio)',
                        port: ':8001',
                        summary:
                            'High-concurrency async flag evaluation engine with deterministic SHA-256 bucketing and queued background jobs for non-blocking telemetry aggregation.',
                        bullets: [
                            'HTTP 200 with X-RateLimit-Remaining, X-Quota-Used, and X-Snapshot-Version',
                            'Deterministic HTTP 429 throttling once a tenant hits plan ceilings',
                            'Async telemetry rolled up into evaluation_metrics via queue worker',
                        ],
                    },
                },
            },
            roles: {
                title: 'Built for product teams, SREs, and usage-based billing.',
                subtitle: 'Switch operational tracks to inspect how FlagForge fits each discipline.',
                tabs: {
                    product: {
                        label: 'Product Engineering',
                        headline: 'Deterministic A/B cohorts with zero session flickering.',
                        body: 'Every environment, flag, and user_id hashes deterministically via SHA-256 into buckets 0-99. Users stay pinned to their cohort even as rollout advances from 10% to 50%.',
                        points: [
                            'Supports boolean kill switches and weighted multivariate experiments',
                            'Top-to-bottom targeting rules with eq, neq, in, and contains operators',
                            'Instant Redis propagation with zero application redeploy',
                        ],
                        codeLabel: 'POST /api/v1/evaluate (Rust Response)',
                    },
                    sre: {
                        label: 'Platform & SRE',
                        headline: 'Durable canary steps with 1-click rollback when errors climb.',
                        body: 'Trigger progressive rollouts (10% -> 25% -> 50% -> 100%) orchestrated by a durable Go workflow. If client error rates cross the threshold, exposure drops back to 0% automatically.',
                        points: [
                            'Full before/after JSON diffs recorded in audit_logs on every edit',
                            '1-click rollback restores the prior state and resyncs Redis',
                            'Immediate cancellation of active canary schedules from the console',
                        ],
                        codeLabel: 'Canary Workflow + Audit Snapshot',
                    },
                    billing: {
                        label: 'SaaS Billing & Quotas',
                        headline: 'Plan rate limits that hold even under parallel traffic bursts.',
                        body: 'Configure per-environment RPM and monthly limits for free, pro, and enterprise tiers. Atomic Redis Lua ensures 35 concurrent requests against a 20 RPM cap yield exactly 20 allowed and 15 throttled.',
                        points: [
                            'Zero race-condition overages under concurrent bursts',
                            'Standard rate-limit headers expose live quota balance to callers',
                            '24h per-tenant consumption consolidated straight inside the dashboard',
                        ],
                        codeLabel: 'Atomic Quota Headers (Redis Lua)',
                    },
                },
            },
            capabilities: {
                eyebrow: 'Engineering Core',
                title: 'Four guarantees engineered to hold under real traffic.',
                subtitle: 'Every primitive is built and verified end-to-end across Go, Rust, PostgreSQL, and Redis.',
                items: [
                    {
                        key: '01 / BUCKETING',
                        title: 'Deterministic SHA-256 hashing',
                        body: 'Stable user cohorts across flag and user keys. Stateless across Rust replicas with zero sticky-session overhead.',
                        spec: 'sha256(env:flag:user_id) % 100',
                    },
                    {
                        key: '02 / CANARY',
                        title: 'Durable progressive workflows',
                        body: 'Timed percentage steps in the Go Control Plane backed by evaluation_metrics error-rate checks and automatic abort to 0%.',
                        spec: 'steps: [10, 25, 50, 100] | auto-abort',
                    },
                    {
                        key: '03 / QUOTAS',
                        title: 'Atomic Redis Lua enforcement',
                        body: 'Per-minute sliding window and monthly quota checks execute atomically in a single Redis script, eliminating burst races.',
                        spec: 'EVALSHA -> 200 OK | 429 Too Many Requests',
                    },
                    {
                        key: '04 / AUDIT',
                        title: 'Immutable trail & 1-click rollback',
                        body: 'Every create, toggle, and update captures complete before/after JSON snapshots so operators can restore prior config instantly.',
                        spec: 'audit_logs (before_json -> after_json)',
                    },
                ],
            },
            benchmarks: {
                titleLead: 'Measured on compiled binaries,',
                titleMuted: 'not slide-deck estimates.',
                footnote:
                    'Reproducible local measurements via make bench (benchmarks/run.mjs) against compiled Go and Rust binaries with Docker PostgreSQL 17 and Redis 7.',
                metrics: [
                    {
                        label: 'Sustained throughput (64 connections)',
                        value: '2,581 req/s',
                        detail: '100% HTTP 200 on Rust release engine',
                        fillPercent: 92,
                    },
                    {
                        label: 'Median latency (p50 / p95)',
                        value: '11.08 ms',
                        detail: '22.00 ms p95 under continuous concurrency',
                        fillPercent: 86,
                    },
                    {
                        label: 'Atomic burst (35 reqs vs 20 RPM)',
                        value: '20 OK / 15 429',
                        detail: '0 race conditions in Redis Lua script',
                        fillPercent: 100,
                    },
                    {
                        label: 'Async telemetry job drain',
                        value: '~1.3 ms/job',
                        detail: 'Queue worker persists metrics without blocking callers',
                        fillPercent: 95,
                    },
                ],
            },
            faq: {
                title: 'Technical FAQ',
                subtitle: 'Direct answers on how FlagForge is architected under the hood.',
                items: [
                    {
                        q: 'Why split the Control Plane in Go and the Evaluation Engine in Rust?',
                        a: 'The control plane handles sessions, transactional audit logs, rich UI mutations, and durable workflows, while evaluation handles high-throughput reads and atomic quota checks. Splitting planes ensures traffic spikes never degrade operator access and admin queries never hurt p99 latency.',
                    },
                    {
                        q: 'What happens if Redis restarts or a snapshot key is missing?',
                        a: 'The Rust evaluation engine transparently falls back to PostgreSQL using the SHA-256 API key hash, rebuilds the environment snapshot, and evaluates normally without failing the request.',
                    },
                    {
                        q: 'Are raw API keys stored in PostgreSQL?',
                        a: 'Never. When a project is provisioned or an environment key is rotated, the plaintext key is revealed once in the session banner. Only a short prefix and the SHA-256 digest are persisted.',
                    },
                    {
                        q: 'How can I verify HTTP 429 throttling directly from the UI?',
                        a: 'Inside the dashboard, open the Live Rust Engine tab, paste or rotate your environment key, select the free plan, and run Burst x25 to inspect real-time HTTP 200 and 429 responses.',
                    },
                ],
            },
            footer: {
                ctaHeadline: 'Ready to operate flags and quotas with confidence?',
                ctaSub: 'Provision a workspace with prod, staging, and dev environments in seconds.',
                colProduct: 'Platform',
                colEngine: 'Architecture',
                colAccess: 'Access',
                rights: 'FlagForge — Control Plane & Evaluation Engine.',
                stackNote: 'Laravel Go + Laravel Rust + PostgreSQL + Redis',
            },
        },
        auth: {
            sideEyebrow: 'Multi-Tenant Control Plane',
            sideTitle: 'Total control over every release before it hits production.',
            sideBody:
                'Provision isolated environments, rotate SHA-256 API keys, run durable canary workflows, and verify live decisions against the Rust engine.',
            sidePoints: [
                'Production, staging, and dev environments provisioned automatically',
                'Free, pro, and enterprise quotas ready for Redis Lua enforcement',
                'Full audit diffing and 1-click rollback on every flag mutation',
            ],
            login: {
                title: 'Sign in to Control Plane',
                subtitle: 'Manage feature flags, progressive rollouts, and API quotas.',
                emailLabel: 'Work email',
                emailPlaceholder: 'operator@company.com',
                passwordLabel: 'Password',
                passwordPlaceholder: 'Enter your password',
                rememberLabel: 'Keep session active on this device',
                submit: 'Sign in',
                submitting: 'Signing in...',
                switchPrompt: 'No workspace yet?',
                switchLink: 'Create one with starter flags',
            },
            register: {
                title: 'Create your workspace',
                subtitle:
                    'Seeds a starter project with prod, staging, and dev keys ready for the Rust evaluation engine.',
                nameLabel: 'Full name',
                namePlaceholder: 'Ada Lovelace',
                emailLabel: 'Work email',
                emailPlaceholder: 'ada@acme.dev',
                passwordLabel: 'Password',
                passwordPlaceholder: 'Create a strong password',
                passwordRules: {
                    length: 'At least 8 characters',
                    mixedCase: 'Upper and lowercase',
                    number: 'One number',
                    symbol: 'One symbol (e.g. ! @ # $)',
                },
                confirmLabel: 'Confirm password',
                confirmPlaceholder: 'Repeat password',
                submit: 'Create workspace',
                submitting: 'Provisioning workspace...',
                switchPrompt: 'Already have an account?',
                switchLink: 'Sign in',
            },
        },
        dashboard: {
            sidebar: {
                projects: 'Active project',
                selectProject: 'Select project',
                newProject: 'New project',
                environments: 'Environments',
                navigation: 'Modules',
                operator: 'Operator',
                controlPlaneTag: 'Control Plane',
            },
            tabs: {
                flags: 'Feature Flags',
                quotas: 'Quotas & API Key',
                playground: 'Live Rust Engine',
                audit: 'Audit & Rollback',
            },
            kpis: {
                activeFlags: 'Active flags',
                activeFlagsSub: 'enabled in this environment',
                snapshotVersion: 'Snapshot version',
                snapshotVersionSub: 'synced to Redis',
                evaluations24h: '24h evaluations',
                evaluations24hSub: 'persisted via Rust queue',
                throttledErrors: '429 throttled / errors',
                throttledErrorsSub: 'enforced by Redis Lua',
            },
            revealedKey: {
                title: 'New {env} API key — shown once only',
                dismissAria: 'Dismiss key banner',
                testPlayground: 'Test in Playground',
            },
            flags: {
                heading: 'Feature Flags',
                subtitle:
                    'Every change atomically records an audit snapshot and publishes to Redis for instant Rust evaluation.',
                newFlag: 'New flag',
                createTitle: 'Create Feature Flag in {env}',
                keyLabel: 'Flag key (kebab-case)',
                keyPlaceholder: 'new-billing-ui',
                nameLabel: 'Display name',
                namePlaceholder: 'New Billing UI',
                kindLabel: 'Flag kind',
                defaultVarLabel: 'Default variation',
                rolloutLabel: 'Initial rollout (%)',
                descLabel: 'Description',
                descPlaceholder: 'Optional notes',
                createSubmit: 'Create flag',
                emptyTitle: 'No feature flags in {env} yet',
                emptySub: 'Create your first boolean kill switch or multivariate experiment above.',
                rulesCount: 'rules',
                canaryStep: 'Canary',
                rolloutShort: 'Rollout',
                on: 'ON',
                off: 'OFF',
                canary: 'Canary',
                edit: 'Edit',
                workflowActive: 'Durable Workflow Active',
                stepsLabel: 'Steps:',
                intervalLabel: 'Interval:',
                autoAbortLabel: 'Auto-abort >',
                cancelWorkflow: 'Cancel workflow',
                canaryTitle: 'Start Durable Progressive Rollout (Laravel Go Workflow)',
                canaryDesc:
                    'Advances rollout automatically across steps and aborts back to 0% if client error rate exceeds threshold.',
                canaryStepsInput: 'Percentage steps (comma-separated)',
                canaryIntervalInput: 'Step interval (seconds)',
                canaryErrorRateInput: 'Auto-abort error rate (%)',
                launchCanary: 'Launch canary workflow',
                defaultVarEditLabel: 'Default variation (off / miss)',
                globalRollout: 'Global rollout:',
                abWeights: 'Multivariate A/B Weights',
                targetingRules: 'Targeting Rules (evaluated top to bottom)',
                addRule: 'Add rule',
                noRules: 'No targeting rules. Requests fall through directly to the global rollout percentage.',
                ruleAttrPlaceholder: 'plan / region / tenant_id',
                ruleValuesPlaceholder: 'pro, enterprise',
                ruleVarPlaceholder: 'variation',
                removeRuleAria: 'Remove rule',
                deleteFlag: 'Delete flag',
                publishing: 'Publishing...',
                saveSyncRedis: 'Save & sync Redis',
                toggleAria: 'Toggle flag',
            },
            quotas: {
                apiKeyHeading: 'Environment API Key ({env})',
                snapshotPrefix: 'snapshot v',
                apiKeyDesc:
                    'Only the SHA-256 hash is stored in PostgreSQL and keyed in Redis. Rotating generates a fresh 256-bit key and immediately revokes the previous snapshot.',
                rotating: 'Rotating...',
                rotateKey: 'Rotate API key',
                eval24h: '24h Evaluations',
                eval24hSub: 'Persisted via Rust queue jobs',
                throttled429: 'Throttled (429)',
                throttled429Sub: 'Blocked atomically by Redis Lua',
                clientErrors: 'Client Errors',
                clientErrorsSub: 'Monitored by canary workflows',
                planLimitsTitle: 'Plan Rate Limits & Monthly Quotas',
                planLimitsSub:
                    'Changes sync immediately to Redis and are enforced atomically per tenant on every Rust engine request.',
                rpmLabel: 'Requests / minute',
                monthlyLabel: 'Monthly quota',
                updateBtn: 'Update',
                ringTitle: '24h Traffic Breakdown',
                ringSub: 'Share of allowed evaluations, HTTP 429 throttles, and reported client errors.',
                ringTotalLabel: '24h total',
                ringAllowed: 'Allowed (200)',
                ringBlocked: 'Throttled (429)',
                ringErrors: 'Client errors',
                ringEmpty: 'Run requests in the Live Rust Engine to populate telemetry.',
                variationExposure: 'Variation Exposure (24h)',
                tenantConsumption: 'Tenant Consumption (24h)',
                hitsSuffix: 'hits',
                blockedSuffix: 'blocked',
                errSuffix: 'err',
                okSuffix: 'ok',
                noMetricsYet: 'No consolidated events in the last 24h.',
            },
            playground: {
                heading: 'Live Rust Engine Evaluator',
                subtitle: 'Dispatch live evaluations through the authenticated Control Plane proxy to Tokio.',
                apiKeyLabel: 'Environment API key',
                flagLabel: 'Feature flag',
                planLabel: 'Tenant plan',
                userIdLabel: 'User ID (bucket seed)',
                tenantIdLabel: 'Tenant ID (quota key)',
                attrKeyLabel: 'Extra attribute key',
                attrValueLabel: 'Extra attribute value',
                missingKeyError: 'Paste your environment API key (or rotate the key in Quotas & API Key).',
                proxyError: 'Could not reach the Control Plane playground proxy.',
                evaluateOnce: 'Evaluate once',
                burst: 'Burst x25 (test 429)',
                running: 'Running...',
                latestResponse: 'Latest Rust Engine Response',
                emptyResponse:
                    'Send an evaluation to inspect the live Rust decision, bucket hash, and atomic Redis quota headers.',
                traceHistory: 'Request Trace History',
                remainingPrefix: 'rem:',
                burstVisualizer: 'Burst Status & Latency',
                curlPreview: 'cURL Equivalent',
                copyCurl: 'Copy cURL',
            },
            audit: {
                heading: 'Audit Trail & 1-Click Rollback',
                eventsCount: 'Last {count} events',
                empty: 'No audit events recorded yet.',
                hideDiff: 'Hide diff',
                viewDiff: 'View diff',
                restoring: 'Restoring...',
                rollback: 'Rollback',
                before: 'Before',
                after: 'After',
            },
            newProjectModal: {
                title: 'New Project',
                subtitle:
                    'Automatically provisions Production, Staging, and Development environments with default plan quotas.',
                nameLabel: 'Project name',
                namePlaceholder: 'Payments Platform',
                slugLabel: 'Slug',
                slugPlaceholder: 'payments-platform',
                descLabel: 'Description',
                descPlaceholder: 'Optional summary',
                submit: 'Create project',
            },
            emptyProjects: {
                title: 'Create your first project to provision prod, staging, and dev API keys.',
                cta: 'Create project',
            },
            tutorial: {
                openButton: 'Tutorial',
                modalTitle: 'FlagForge Quick Walkthrough',
                modalSubtitle: 'Learn how each Control Plane module works and test the live Rust engine.',
                stepCounter: 'Step {current} of {total}',
                prevStep: 'Previous',
                nextStep: 'Next',
                finish: 'Finish guide',
                goToTab: 'Open this module',
                dontShowAgain: 'Do not auto-open on sign in',
                quickTipToggle: 'How it works',
                steps: [
                    {
                        id: 'overview',
                        tab: 'flags',
                        badge: '01 / ARCHITECTURE',
                        title: 'Go Control Plane + Rust Evaluation Engine',
                        summary:
                            'Every change you make here in the Go console is saved in PostgreSQL and published as a versioned snapshot (vN) to Redis. Client apps talk only to the Rust engine (:8001), reading straight from Redis with zero DB roundtrips.',
                        checklist: [
                            'Use the left rail to switch projects or toggle between prod, staging, and dev environments.',
                            'Track the live snapshot version (vN) and 24h evaluation totals in the KPI strip at the top.',
                        ],
                        tryIt: 'Check which environment is selected on the left rail and note its snapshot vN badge.',
                    },
                    {
                        id: 'flags',
                        tab: 'flags',
                        badge: '02 / FEATURE FLAGS',
                        title: 'Kill Switches, Targeting Rules & Durable Canaries',
                        summary:
                            'Ship changes without redeploying. Each flag supports instant ON/OFF kill switches, deterministic SHA-256 rollout percentages, attribute targeting rules (plan, region, tenant_id), and durable canary schedules.',
                        checklist: [
                            'Click ON/OFF to flip the kill switch and immediately resync the Redis snapshot.',
                            'Click Edit to adjust the rollout slider, multivariate A/B weights, or add targeting rules.',
                            'Click Canary to launch timed rollout steps (e.g. 10, 25, 50, 100%) with automatic error-rate abort.',
                        ],
                        tryIt: 'Expand Edit on any flag or click + New flag to configure your first experiment.',
                    },
                    {
                        id: 'quotas',
                        tab: 'quotas',
                        badge: '03 / QUOTAS & API KEY',
                        title: 'SHA-256 Keys & Atomic Redis Lua Rate Limits',
                        summary:
                            'Each environment has its own 256-bit API key stored only as a SHA-256 hash, paired with per-plan RPM and monthly quotas (free, pro, enterprise).',
                        checklist: [
                            'Click Rotate API key to generate a fresh key (revealed once in the session banner) and revoke the old one.',
                            'Adjust Requests / minute or Monthly quota for any plan and click Update to sync immediately to Redis.',
                            'Hover or focus items in the 24h ring chart to inspect allowed (200) vs throttled (429) traffic.',
                        ],
                        tryIt: 'Rotate the current environment key to auto-fill it inside the Live Rust Engine playground.',
                    },
                    {
                        id: 'playground',
                        tab: 'playground',
                        badge: '04 / LIVE RUST ENGINE',
                        title: 'Test Real Evaluations & HTTP 429 Bursts',
                        summary:
                            'The Playground dispatches authenticated requests from the console to the Tokio Rust engine (:8001), displaying the chosen variation, matching reason, latency in ms, and live quota headers.',
                        checklist: [
                            'Paste your environment API key, pick a flag, and choose a tenant plan (e.g. free at 20 RPM).',
                            'Click Evaluate once to inspect the full JSON payload and the ready-to-copy cURL snippet.',
                            'Click Burst x25 (or run it twice) to trigger rapid requests and observe atomic HTTP 429 throttling.',
                        ],
                        tryIt: 'Switch Tenant plan from free to enterprise to watch targeting rules evaluate live.',
                    },
                    {
                        id: 'audit',
                        tab: 'audit',
                        badge: '05 / AUDIT & ROLLBACK',
                        title: 'Immutable Audit Trail & 1-Click Rollback',
                        summary:
                            'Every flag creation, edit, toggle, or quota update records an immutable audit event with complete Before and After JSON snapshots.',
                        checklist: [
                            'Click View diff on any event to compare the exact Before and After JSON payloads side by side.',
                            'Click Rollback to restore the prior flag state instantly and republish to Redis.',
                        ],
                        tryIt: 'Toggle a flag in Feature Flags, return to Audit & Rollback, and try 1-click Rollback.',
                    },
                ],
                tabGuides: {
                    flags: {
                        title: 'Quick guide — Feature Flags',
                        points: [
                            'The ON/OFF toggle works as an instant kill switch and immediately updates the Redis snapshot.',
                            'Inside Edit, targeting rules evaluate top to bottom before falling through to the global rollout slider.',
                            'Canary starts a durable Go workflow that advances steps automatically and aborts to 0% on error spikes.',
                        ],
                    },
                    quotas: {
                        title: 'Quick guide — Quotas & API Key',
                        points: [
                            'Raw API keys are shown only once on creation or rotation; only the SHA-256 digest is stored in Postgres.',
                            'RPM and monthly limits are enforced per tenant inside a single atomic Redis Lua script with zero races.',
                            'The 24h ring chart aggregates async telemetry persisted by the Rust queue worker.',
                        ],
                    },
                    playground: {
                        title: 'Quick guide — Live Rust Engine',
                        points: [
                            'For tenant isolation, the proxy only forwards API keys belonging to environments in your own workspace.',
                            'Change User ID to verify deterministic SHA-256 bucketing, or click Burst x25 on free to trigger HTTP 429.',
                            'The cURL preview below stays in sync with your inputs for direct integration testing.',
                        ],
                    },
                    audit: {
                        title: 'Quick guide — Audit & Rollback',
                        points: [
                            'Click View diff to inspect the exact Before and After JSON snapshots for any mutation.',
                            'Rollback restores the flag configuration from that event and bumps the Redis snapshot version.',
                        ],
                    },
                },
            },
        },
        error: {
            subtitle: 'The Control Plane could not complete this request.',
        },
    },
};
