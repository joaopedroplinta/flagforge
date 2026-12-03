use std::collections::HashMap;

use serde::Serialize;
use sha2::{Digest, Sha256};

use crate::engine::snapshot::{SnapshotFlag, TargetingRule};

pub struct EvalContext<'a> {
    pub user_id: &'a str,
    pub tenant_id: &'a str,
    pub plan: &'a str,
    pub attributes: &'a HashMap<String, String>,
}

#[derive(Clone, Debug, Serialize)]
pub struct EvalDecision {
    pub flag_key: String,
    pub variation: String,
    pub enabled: bool,
    pub reason: &'static str,
    pub matched_rule: Option<String>,
    pub bucket: Option<u32>,
}

pub fn evaluate_flag(flag: &SnapshotFlag, ctx: &EvalContext<'_>) -> EvalDecision {
    if !flag.enabled {
        return EvalDecision {
            flag_key: flag.key.clone(),
            variation: flag.default_variation.clone(),
            enabled: false,
            reason: "disabled",
            matched_rule: None,
            bucket: None,
        };
    }

    let bucket = deterministic_bucket(&flag.key, ctx.user_id, 100);

    for rule in &flag.rules {
        if rule_matches(rule, ctx) {
            let rule_rollout = rule.rollout_percent.clamp(0, 100) as u32;
            if bucket < rule_rollout {
                return EvalDecision {
                    flag_key: flag.key.clone(),
                    variation: rule.variation.clone(),
                    enabled: rule.variation != "false",
                    reason: "rule_match",
                    matched_rule: Some(rule.id.clone()),
                    bucket: Some(bucket),
                };
            }
        }
    }

    let global_rollout = flag.rollout_percent.clamp(0, 100) as u32;
    if global_rollout == 0 || bucket >= global_rollout {
        return EvalDecision {
            flag_key: flag.key.clone(),
            variation: flag.default_variation.clone(),
            enabled: flag.default_variation == "true",
            reason: "rollout_miss",
            matched_rule: None,
            bucket: Some(bucket),
        };
    }

    if flag.kind == "multivariate" && !flag.variations.is_empty() {
        let total_weight: u32 = flag
            .variations
            .iter()
            .map(|v| v.weight.max(0) as u32)
            .sum();

        if total_weight > 0 {
            let var_bucket = deterministic_bucket(&format!("{}:var", flag.key), ctx.user_id, total_weight);
            let mut cursor = 0u32;
            for var in &flag.variations {
                cursor += var.weight.max(0) as u32;
                if var_bucket < cursor {
                    return EvalDecision {
                        flag_key: flag.key.clone(),
                        variation: var.key.clone(),
                        enabled: true,
                        reason: "ab_bucket",
                        matched_rule: None,
                        bucket: Some(bucket),
                    };
                }
            }
        }
    }

    EvalDecision {
        flag_key: flag.key.clone(),
        variation: "true".to_owned(),
        enabled: true,
        reason: "rollout_hit",
        matched_rule: None,
        bucket: Some(bucket),
    }
}

pub fn deterministic_bucket(salt: &str, subject: &str, modulo: u32) -> u32 {
    if modulo == 0 {
        return 0;
    }

    let mut hasher = Sha256::new();
    hasher.update(salt.as_bytes());
    hasher.update(b":");
    hasher.update(subject.as_bytes());
    let digest = hasher.finalize();

    let n = u32::from_be_bytes([digest[0], digest[1], digest[2], digest[3]]);
    n % modulo
}

fn rule_matches(rule: &TargetingRule, ctx: &EvalContext<'_>) -> bool {
    let Some(actual) = resolve_attribute(&rule.attribute, ctx) else {
        return false;
    };

    let candidate = actual.trim().to_lowercase();

    match rule.operator.as_str() {
        "eq" => rule
            .values
            .first()
            .is_some_and(|v| candidate == v.trim().to_lowercase()),
        "neq" => rule
            .values
            .first()
            .is_some_and(|v| candidate != v.trim().to_lowercase()),
        "in" => rule
            .values
            .iter()
            .any(|v| candidate == v.trim().to_lowercase()),
        "contains" => rule
            .values
            .iter()
            .any(|v| !v.is_empty() && candidate.contains(&v.trim().to_lowercase())),
        _ => false,
    }
}

fn resolve_attribute<'a>(attr: &str, ctx: &'a EvalContext<'a>) -> Option<&'a str> {
    match attr {
        "plan" => Some(ctx.plan),
        "tenant_id" => Some(ctx.tenant_id),
        "user_id" => Some(ctx.user_id),
        other => ctx.attributes.get(other).map(String::as_str),
    }
}
