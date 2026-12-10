import type { Locale } from '@/i18n/translations';

// The server speaks English (it is also an API for SDKs and curl), so text it
// sends to the UI — validation errors, toasts, audit summaries — is translated
// here. `{0}`, `{1}`... capture the dynamic parts of a message and are
// re-inserted into the Portuguese template. Unknown text is shown unchanged.
const ptTemplates: Array<[string, string]> = [
    // Framework validation rules (`:attribute` is captured as {0}).
    ['The {0} field is required.', 'O campo {0} é obrigatório.'],
    ['The {0} field must be at least {1} characters.', 'O campo {0} deve ter pelo menos {1} caracteres.'],
    ['The {0} field must be at least {1}.', 'O campo {0} deve ser no mínimo {1}.'],
    ['The {0} field must not be greater than {1} characters.', 'O campo {0} deve ter no máximo {1} caracteres.'],
    ['The {0} field must not be greater than {1}.', 'O campo {0} deve ser no máximo {1}.'],
    ['The {0} field must be between {1} and {2} characters.', 'O campo {0} deve ter entre {1} e {2} caracteres.'],
    ['The {0} field must be between {1} and {2}.', 'O campo {0} deve estar entre {1} e {2}.'],
    ['The {0} field must be a valid email address.', 'O campo {0} deve ser um e-mail válido.'],
    ['The {0} field must be a valid URL.', 'O campo {0} deve ser uma URL válida.'],
    ['The {0} field must be an integer.', 'O campo {0} deve ser um número inteiro.'],
    ['The {0} field must be a number.', 'O campo {0} deve ser um número.'],
    ['The {0} field confirmation does not match.', 'A confirmação do campo {0} não confere.'],
    [
        'The {0} field must only contain letters, numbers, dashes, and underscores.',
        'O campo {0} deve conter apenas letras, números, hífens e sublinhados.',
    ],
    [
        'The {0} field must only contain single-byte alphanumeric characters and symbols.',
        'O campo {0} deve conter apenas letras, números e símbolos sem acento.',
    ],
    [
        'The {0} field must contain at least one uppercase and one lowercase letter.',
        'O campo {0} deve ter pelo menos uma letra maiúscula e uma minúscula.',
    ],
    ['The {0} field must contain at least one number.', 'O campo {0} deve ter pelo menos um número.'],
    ['The {0} field must contain at least one symbol.', 'O campo {0} deve ter pelo menos um símbolo.'],
    ['The {0} field must contain at least one letter.', 'O campo {0} deve ter pelo menos uma letra.'],
    ['The {0} has already been taken.', 'Este {0} já está em uso.'],
    ['The selected {0} is invalid.', 'O valor selecionado para {0} é inválido.'],
    ['The {0} field format is invalid.', 'O formato do campo {0} é inválido.'],

    // Auth, MFA and rate limits.
    ['These credentials do not match our records.', 'E-mail ou senha incorretos.'],
    ['Too many login attempts. Please try again in {0} seconds.', 'Muitas tentativas de login. Tente novamente em {0} segundos.'],
    [
        'Too many registration attempts. Please try again in {0} seconds.',
        'Muitas tentativas de cadastro. Tente novamente em {0} segundos.',
    ],
    [
        'Too many verification attempts. Please try again in {0} seconds.',
        'Muitas tentativas de verificação. Tente novamente em {0} segundos.',
    ],
    [
        'Choose a stronger passphrase not derived from your email or common breached passwords.',
        'Escolha uma senha mais forte, que não seja derivada do seu e-mail nem uma senha comum vazada.',
    ],
    ['Current password is incorrect.', 'A senha atual está incorreta.'],
    ['Invalid authentication or recovery code.', 'Código de autenticação ou de recuperação inválido.'],
    ['invalid 6-digit authentication code', 'Código de autenticação de 6 dígitos inválido.'],
    ['start MFA setup first', 'Inicie a configuração do 2FA primeiro.'],
    ['Authentication required.', 'Autenticação necessária.'],
    ['Two-factor authentication disabled.', 'Autenticação em dois fatores desativada.'],
    [
        'Two-factor authentication enabled. Save your recovery codes now — they are shown once only.',
        'Autenticação em dois fatores ativada. Salve seus códigos de recuperação agora — eles são exibidos apenas uma vez.',
    ],

    // Workspace, projects and API keys.
    [
        'Workspace ready. Copy your production API key now — it is only shown once.',
        'Workspace pronto. Copie sua chave de API de produção agora — ela é exibida apenas uma vez.',
    ],
    ['Project {0} created with prod, staging, and dev keys.', 'Projeto {0} criado com chaves de prod, staging e dev.'],
    ['Project {0} deleted.', 'Projeto {0} excluído.'],
    ['Project not found.', 'Projeto não encontrado.'],
    ['Environment not found.', 'Ambiente não encontrado.'],
    ['Environment API key was not found in your workspace.', 'A chave de API do ambiente não foi encontrada no seu workspace.'],
    [
        'Rotated {0} API key. Previous key was invalidated in Redis immediately.',
        'Chave de API de {0} rotacionada. A chave anterior foi invalidada no Redis imediatamente.',
    ],
    ['Updated {0} quota ({1} req/min, {2}/mo).', 'Quota {0} atualizada ({1} req/min, {2}/mês).'],

    // Flags.
    ['Flag {0} created and published to Redis.', 'Flag {0} criada e publicada no Redis.'],
    ['Flag {0} is now enabled in {1}.', 'Flag {0} ativada em {1}.'],
    ['Flag {0} is now disabled in {1}.', 'Flag {0} desativada em {1}.'],
    ['Updated {0} and synced snapshot v{1}.', '{0} atualizada e snapshot v{1} sincronizado.'],
    ['Deleted flag {0}.', 'Flag {0} excluída.'],
    ['Flag {0} promoted from {1} to {2} and synced to Redis.', 'Flag {0} promovida de {1} para {2} e sincronizada no Redis.'],
    ['Rolled back {0} to audit #{1} and synced to Redis.', '{0} revertida para a auditoria #{1} e sincronizada no Redis.'],
    ['Feature flag not found.', 'Feature flag não encontrada.'],
    ['A flag with this key already exists in this environment.', 'Já existe uma flag com esta chave neste ambiente.'],
    ['Choose a different environment within the same project.', 'Escolha outro ambiente dentro do mesmo projeto.'],
    ['source and target environments must differ', 'Os ambientes de origem e destino devem ser diferentes.'],
    ['cannot promote flag across different projects', 'Não é possível promover uma flag entre projetos diferentes.'],
    ['Only feature flag audit entries can be rolled back.', 'Apenas eventos de feature flag podem ser revertidos.'],
    ['At most 25 targeting rules are allowed per flag.', 'Cada flag aceita no máximo 25 regras de segmentação.'],
    ['Attribute must be between 1 and 64 characters.', 'O atributo deve ter entre 1 e 64 caracteres.'],
    ['Operator must be eq, neq, in, or contains.', 'O operador deve ser eq, neq, in ou contains.'],
    ['Provide between 1 and 50 values.', 'Informe entre 1 e 50 valores.'],
    ['Variation key is required.', 'A chave da variação é obrigatória.'],
    ['Rollout percent must be between 0 and 100.', 'O percentual de rollout deve estar entre 0 e 100.'],

    // Progressive rollouts.
    ['Durable rollout workflow started for {0}.', 'Workflow de rollout durável iniciado para {0}.'],
    ['Cancelled progressive rollout for {0}.', 'Rollout progressivo de {0} cancelado.'],
    ['A progressive rollout is already running for this flag.', 'Já existe um rollout progressivo em andamento para esta flag.'],
    ['Each step percentage must be between 0 and 100.', 'Cada etapa deve ter um percentual entre 0 e 100.'],
    ['Rollout steps must be strictly increasing.', 'As etapas do rollout devem ser estritamente crescentes.'],

    // Webhooks.
    [
        'Webhook created. Copy the HMAC signing secret now — it is shown once only.',
        'Webhook criado. Copie o segredo de assinatura HMAC agora — ele é exibido apenas uma vez.',
    ],
    ['Webhook removed.', 'Webhook removido.'],
    ['invalid webhook URL', 'URL de webhook inválida.'],
    ['webhook URL must use https://', 'A URL do webhook deve usar https://.'],
    ['webhook URL must include a hostname', 'A URL do webhook deve incluir um domínio.'],
    [
        'webhook URL must use a public domain name or IP address',
        'A URL do webhook deve usar um domínio público ou um endereço IP.',
    ],
    ['webhook URL must not contain embedded credentials', 'A URL do webhook não pode conter credenciais.'],
    ['webhook URL cannot target local or internal hosts', 'A URL do webhook não pode apontar para hosts locais ou internos.'],
    [
        'webhook URL cannot target private, loopback, or link-local IPs',
        'A URL do webhook não pode apontar para IPs privados, de loopback ou link-local.',
    ],

    // Evaluation engine (Live Playground).
    ['Evaluation Engine is currently unreachable.', 'O motor de avaliação está indisponível no momento.'],

    // Audit trail summaries (stored in English in the database).
    ['Created project {0} with prod, staging and dev environments', 'Projeto {0} criado com ambientes prod, staging e dev'],
    ['Created flag {0} in {1}', 'Flag {0} criada em {1}'],
    ['Enabled flag {0} in {1}', 'Flag {0} ativada em {1}'],
    ['Disabled flag {0} in {1}', 'Flag {0} desativada em {1}'],
    ['Updated flag {0} ({1}% rollout, enabled={2})', 'Flag {0} atualizada (rollout de {1}%, ativa={2})'],
    ['Deleted flag {0} from {1}', 'Flag {0} excluída de {1}'],
    ['Promoted flag {0} from {1} to {2}', 'Flag {0} promovida de {1} para {2}'],
    ['Rolled back flag {0} to audit #{1}', 'Flag {0} revertida para a auditoria #{1}'],
    ['Rotated API key for {0} ({1} -> {2})', 'Chave de API de {0} rotacionada ({1} -> {2})'],
    ['Updated {0} quota in {1} to {2} req/min and {3}/mo', 'Quota {0} em {1} atualizada para {2} req/min e {3}/mês'],
    ['Started durable rollout for {0}: {1} every {2}s', 'Rollout durável iniciado para {0}: {1} a cada {2}s'],
    ['Progressive rollout advanced {0} to {1}% (step {2}/{3})', 'Rollout progressivo avançou {0} para {1}% (etapa {2}/{3})'],
    ['Cancelled rollout schedule #{0} for {1}', 'Rollout #{0} de {1} cancelado'],
    ['Auto-aborted rollout for {0} (error rate {1}% exceeded {2}%)', 'Rollout de {0} abortado automaticamente (taxa de erro de {1}% excedeu {2}%)'],
];

// Field names as the framework prints them (snake_case with spaces).
const ptFields: Record<string, string> = {
    name: 'nome',
    email: 'e-mail',
    password: 'senha',
    slug: 'slug',
    description: 'descrição',
    key: 'chave',
    kind: 'tipo',
    url: 'URL',
    code: 'código',
    events: 'eventos',
    'default variation': 'variação padrão',
    'rollout percent': 'percentual de rollout',
    'target environment id': 'ambiente de destino',
    'plan key': 'plano',
    'requests per minute': 'requisições por minuto',
    'monthly quota': 'quota mensal',
    steps: 'etapas',
    'interval seconds': 'intervalo em segundos',
    'max error rate percent': 'taxa máxima de erro',
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const compiled = ptTemplates.map(([en, pt]) => ({
    pattern: new RegExp(`^${escapeRegex(en).replace(/\\\{\d\\\}/g, '(.+?)')}$`),
    order: [...en.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])),
    // In validation messages {0} is a field name, which gets translated too.
    translatesField: en.startsWith('The {0}') || en.startsWith('The selected {0}'),
    pt,
}));

function translateOne(text: string): string {
    for (const { pattern, order, translatesField, pt } of compiled) {
        const match = text.match(pattern);
        if (!match) continue;
        const values: string[] = [];
        order.forEach((index, i) => {
            values[index] = match[i + 1];
        });
        return pt.replace(/\{(\d)\}/g, (_, i: string) => {
            const value = values[Number(i)] ?? '';
            return translatesField && i === '0' ? (ptFields[value] ?? value) : value;
        });
    }
    return text;
}

export function translateServerText(text: string | null | undefined, locale: Locale): string {
    if (!text) return '';
    if (locale !== 'pt-BR') return text;

    // JSON 422 messages may end with " (and N more errors)".
    const more = text.match(/^(.*) \(and (\d+) more errors?\)$/);
    if (more) {
        const n = Number(more[2]);
        return `${translateOne(more[1])} (e mais ${n} ${n === 1 ? 'erro' : 'erros'})`;
    }
    return translateOne(text);
}
