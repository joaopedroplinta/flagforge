export interface User {
    id: number;
    name: string;
    email: string;
}

export interface Environment {
    id: number;
    project_id: number;
    name: string;
    key: string;
    api_key_prefix: string;
    snapshot_version: number;
    created_at: string;
    updated_at: string;
}

export interface Project {
    id: number;
    user_id: number;
    name: string;
    slug: string;
    description: string | null;
    environments?: Environment[];
    created_at: string;
}

export type Variation = {
    key: string;
    label: string;
    weight: number;
};

export type RuleOperator = 'eq' | 'neq' | 'in' | 'contains';

export type TargetingRule = {
    id: string;
    description: string;
    attribute: string;
    operator: RuleOperator;
    values: string[];
    variation: string;
    rollout_percent: number;
};

export interface FeatureFlag {
    id: number;
    environment_id: number;
    key: string;
    name: string;
    description: string | null;
    kind: 'boolean' | 'multivariate';
    enabled: boolean;
    default_variation: string;
    rollout_percent: number;
    variations_json: Variation[];
    rules_json: TargetingRule[];
    created_at: string;
    updated_at: string;
}

export interface PlanQuota {
    id: number;
    environment_id: number;
    plan_key: string;
    requests_per_minute: number;
    monthly_quota: number;
}

export interface RolloutSchedule {
    id: number;
    feature_flag_id: number;
    workflow_run_id: string | null;
    status: 'running' | 'completed' | 'aborted' | 'cancelled';
    steps_json: number[];
    interval_seconds: number;
    current_step_index: number;
    max_error_rate_percent: number;
    started_at: string;
    completed_at: string | null;
}

export interface AuditLog {
    id: number;
    project_id: number;
    environment_id: number | null;
    user_id: number | null;
    action: string;
    target_type: string;
    target_id: number;
    summary: string;
    before_json: Record<string, unknown> | null;
    after_json: Record<string, unknown> | null;
    created_at: string;
}

export interface MetricsSummary {
    total_hits: number;
    total_blocked: number;
    total_errors: number;
}

export interface FlagMetricRow {
    flag_key: string;
    variation: string;
    hit_count: number;
    blocked_count: number;
    error_count: number;
}

export interface TenantUsageRow {
    tenant_id: string;
    plan_key: string;
    hit_count: number;
    blocked_count: number;
}

export interface HourlyMetricPoint {
    hour: string;
    label: string;
    hit_count: number;
    blocked_count: number;
    error_count: number;
}

export interface ProjectWebhook {
    id: number;
    project_id: number;
    name: string;
    url: string;
    secret_prefix: string;
    events_json: string[];
    enabled: boolean;
    last_status_code: number | null;
    last_delivered_at: string | null;
    created_at: string;
}

export interface RevealedApiKey {
    environment: string;
    key: string;
}

export interface RevealedWebhookSecret {
    name: string;
    secret: string;
}

export interface MfaSetupPayload {
    secret: string;
    otpauth_uri: string;
}

export interface DashboardProps {
    projects: Project[];
    activeProject: Project | null;
    activeEnv: Environment | null;
    flags: FeatureFlag[];
    quotas: PlanQuota[];
    rollouts: RolloutSchedule[];
    auditLogs: AuditLog[];
    webhooks: ProjectWebhook[];
    mfaEnabled: boolean;
    metricsSummary: MetricsSummary;
    flagMetrics: FlagMetricRow[];
    tenantUsage: TenantUsageRow[];
    hourlyMetrics: HourlyMetricPoint[];
    evalEngineUrl: string;
    auth?: {
        user: User | null;
    };
}
