import http from 'k6/http';
import { check } from 'k6';

export const options = {
    scenarios: {
        steady_eval: {
            executor: 'constant-vus',
            vus: Number(__ENV.VUS || 25),
            duration: __ENV.DURATION || '15s',
        },
    },
    thresholds: {
        http_req_duration: ['p(95)<25', 'p(99)<50'],
    },
};

const BASE_URL = __ENV.EVAL_ENGINE_URL || 'http://127.0.0.1:8001';
const API_KEY = __ENV.API_KEY || '';
const FLAG_KEY = __ENV.FLAG_KEY || 'ai-checkout';

export default function () {
    if (!API_KEY) {
        throw new Error('Set API_KEY env var before running k6 (e.g. API_KEY=ff_prod_...)');
    }

    const vu = __VU;
    const iter = __ITER;
    const payload = JSON.stringify({
        flag_key: FLAG_KEY,
        user_id: `user-${(vu * 1000 + iter) % 200}`,
        tenant_id: `tenant-ent-${vu % 10}`,
        plan: 'enterprise',
        attributes: { region: 'br' },
    });

    const res = http.post(`${BASE_URL}/api/v1/evaluate`, payload, {
        headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
        },
    });

    check(res, {
        'status is 200': (r) => r.status === 200,
        'has snapshot header': (r) => Boolean(r.headers['X-Snapshot-Version']),
    });
}
