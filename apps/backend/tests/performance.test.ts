/**
 * Level 9 — Performance Benchmark Suite
 *
 * Measures in-process latency. Redis is mocked so tests run without infrastructure.
 */

import { describe, it, expect, vi } from 'vitest';

// ── Mock Redis before any module that imports it is loaded ──
vi.mock('../src/services/redis.js', () => ({
  redisClient: {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue('OK'),
    del: vi.fn().mockResolvedValue(1),
    on: vi.fn(),
  },
}));

import { SessionManager } from '../src/modules/auth/SessionManager.js';
import { parseKeeperHubError } from '../../../packages/keeperhub/src/errors/KeeperHubAuthErrors.js';
import { ExecutionRetryEngine } from '../src/modules/execution/ExecutionRetryEngine.js';
import { ExecutionValidator } from '../src/modules/execution/ExecutionValidator.js';
import { classifyAuthScope } from '../src/middleware/authClassifier.js';

const TEST_WALLET = '0x1234567890123456789012345678901234567890';
const RUNS = 10;

const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
const p95 = (arr: number[]) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length * 0.95)];

function bench(label: string, avgMs: number, p95Ms: number, budget: number) {
  const ok = avgMs < budget ? '✅' : '❌';
  console.log(`  ${ok} ${label}: avg=${avgMs.toFixed(3)}ms p95=${p95Ms.toFixed(3)}ms budget=${budget}ms`);
}

// ───────────────────────────────────────────────────────────
// PERF-001: Session retrieval (mocked Redis, always returns null instantly)
// ───────────────────────────────────────────────────────────
describe('PERF-001: Session Retrieval Latency', () => {
  it('should resolve in under 20ms avg (mocked Redis miss)', async () => {
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const t = performance.now();
      await SessionManager.getSession('fake.jwt.token');
      times.push(performance.now() - t);
    }
    const a = avg(times), p = p95(times);
    bench('Session Retrieval (mocked Redis miss)', a, p, 20);
    expect(a).toBeLessThan(20);
  });
});

// ───────────────────────────────────────────────────────────
// PERF-002: Execution Input Validation
// ───────────────────────────────────────────────────────────
describe('PERF-002: Execution Input Validation', () => {
  it('should validate in under 5ms avg', () => {
    const req: any = { executionId: 'exec_p', wallet: TEST_WALLET, chain: 'ethereum', action: 'SWAP', parameters: {}, idempotencyKey: 'k1' };
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const t = performance.now();
      try { ExecutionValidator.validate(req); } catch { /* measuring speed */ }
      times.push(performance.now() - t);
    }
    const a = avg(times), p = p95(times);
    bench('Execution Input Validation', a, p, 5);
    expect(a).toBeLessThan(5);
  });
});

// ───────────────────────────────────────────────────────────
// PERF-003: Error Parsing
// ───────────────────────────────────────────────────────────
describe('PERF-003: KeeperHub Error Parsing', () => {
  it('should parse 4 domain errors in under 2ms avg', () => {
    const errs = [
      { response: { status: 401, data: { message: 'invalid api key', code: 'ERR_INVALID_API_KEY' } } },
      { response: { status: 403, data: { message: 'org mismatch', code: 'ERR_ORG_MISMATCH' } } },
      { response: { status: 401, data: { message: 'session expired', code: 'ERR_SESSION_EXPIRED' } } },
      { response: { status: 403, data: { message: 'key revoked', code: 'ERR_REVOKED_API_KEY' } } },
    ];
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const t = performance.now();
      for (const e of errs) parseKeeperHubError(e);
      times.push(performance.now() - t);
    }
    const a = avg(times), p = p95(times);
    bench('Error Parsing (4 types)', a, p, 2);
    expect(a).toBeLessThan(2);
  });
});

// ───────────────────────────────────────────────────────────
// PERF-004: Retry Engine Decision
// ───────────────────────────────────────────────────────────
describe('PERF-004: Retry Engine Decision', () => {
  it('should decide for 4 error types in under 2ms avg', () => {
    const errs = [
      new Error('timeout: RPC unreachable'),
      new Error('User rejected transaction'),
      new Error('Gas too low'),
      new Error('Validation failed'),
    ];
    const req: any = { executionId: 'e', wallet: TEST_WALLET, action: 'SWAP', parameters: {} };
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const t = performance.now();
      for (const e of errs) ExecutionRetryEngine.evaluate(e, req, 0);
      times.push(performance.now() - t);
    }
    const a = avg(times), p = p95(times);
    bench('Retry Engine Decision (4 errors)', a, p, 2);
    expect(a).toBeLessThan(2);
  });
});

// ───────────────────────────────────────────────────────────
// PERF-005: Auth Scope Classification
// ───────────────────────────────────────────────────────────
describe('PERF-005: Auth Scope Classification', () => {
  it('should classify 6 paths in under 1ms avg', () => {
    const paths = ['/workflows/a', '/executions/b', '/billing/c', '/wallet/d', '/user/e', '/webhooks/f'];
    const times: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      const t = performance.now();
      for (const path of paths) classifyAuthScope({ path, cookies: {}, headers: {} } as any, {} as any, () => {});
      times.push(performance.now() - t);
    }
    const a = avg(times), p = p95(times);
    bench('Auth Scope Classification (6 paths)', a, p, 1);
    expect(a).toBeLessThan(1);
  });
});

// ───────────────────────────────────────────────────────────
// PERF-006: Network Budget Reference
// ───────────────────────────────────────────────────────────
describe('PERF-006: Network SLO Budget Reference', () => {
  it('prints documented network operation budgets', () => {
    console.log('\n══════════════════════════════════════════════');
    console.log('  Network SLO Targets (measured live):');
    console.log('    MCP SSE Connection:     < 2,000ms');
    console.log('    Tool Discovery:         < 1,000ms');
    console.log('    Workflow Submission:    < 3,000ms');
    console.log('    Blockchain Finality:   < 30,000ms');
    console.log('    SSE Dashboard Push:      < 500ms');
    console.log('══════════════════════════════════════════════');
    expect(true).toBe(true);
  });
});
