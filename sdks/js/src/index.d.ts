export interface FlagForgeOptions {
    baseUrl: string;
    apiKey: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
}

export interface EvaluationContext {
    userId: string;
    tenantId: string;
    plan?: string;
    attributes?: Record<string, string>;
}

export interface FallbackDecision {
    variation: string;
    enabled: boolean;
}

export interface EvaluationResult {
    flagKey: string;
    variation: string;
    enabled: boolean;
    reason: string;
    matchedRule?: string | null;
    bucket?: number | null;
    snapshotVersion: number;
    cacheLayer: string;
    throttled: boolean;
    fallbackUsed: boolean;
    retryAfterSeconds: number;
    quota: Record<string, unknown> | null;
}

export interface BatchEvaluationResult {
    snapshotVersion: number;
    cacheLayer: string;
    throttled: boolean;
    fallbackUsed: boolean;
    results: Record<string, unknown>;
}

export declare class FlagForgeClient {
    constructor(options: FlagForgeOptions);
    evaluate(
        flagKey: string,
        context: EvaluationContext,
        fallback?: FallbackDecision,
    ): Promise<EvaluationResult>;
    evaluateBatch(
        flagKeys: string[],
        context: EvaluationContext,
        fallbacks?: Record<string, FallbackDecision>,
    ): Promise<BatchEvaluationResult>;
    reportError(
        flagKey: string,
        variation: string,
        context: Pick<EvaluationContext, 'tenantId' | 'plan'>,
    ): Promise<boolean>;
}
