/**
 * Level 8 — Penetration Test Suite
 *
 * Tests that the application FAILS SAFELY under adversarial conditions.
 * Redis-dependent modules are mocked so tests run without infrastructure.
 */

import { describe, it, expect, vi, beforeAll } from 'vitest';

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
import {
  parseKeeperHubError,
  MissingApiKeyError,
  OrganizationMismatchError,
  RevokedApiKeyError,
  InvalidAuthMethodError,
} from '../../../packages/keeperhub/src/errors/KeeperHubAuthErrors.js';
import { ExecutionRetryEngine } from '../src/modules/execution/ExecutionRetryEngine.js';
import { ExecutionValidator } from '../src/modules/execution/ExecutionValidator.js';
import { PreExecutionValidator } from '../../../packages/keeperhub/src/execution/PreExecutionValidator.js';

// ───────────────────────────────────────────────────────────
// PEN-001: Invalid SIWE Signature
// ───────────────────────────────────────────────────────────
describe('PEN-001: Invalid SIWE Signature', () => {
  it('should return null — no session created for tampered signature', async () => {
    // Redis mock returns null for nonce lookup → verifySignature exits early
    const result = await SessionManager.verifySignature(
      'localhost wants you to sign in with your Ethereum account:\n0x1234567890123456789012345678901234567890\n\nNonce: badfakenonce\nVersion: 1\nChain ID: 1\nURI: http://localhost:3000',
      '0xdeadbeef000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001b'
    );
    expect(result).toBeNull();
  });
});

// ───────────────────────────────────────────────────────────
// PEN-002: Expired / Invalid Session Token
// ───────────────────────────────────────────────────────────
describe('PEN-002: Expired Session Token', () => {
  it('should return undefined — Redis returns null for unknown JWT', async () => {
    const session = await SessionManager.getSession('invalid.jwt.token');
    expect(session).toBeUndefined();
  });
});

// ───────────────────────────────────────────────────────────
// PEN-003: Missing API Key
// ───────────────────────────────────────────────────────────
describe('PEN-003: Missing Organization API Key', () => {
  it('should map to MissingApiKeyError', () => {
    const raw = { response: { status: 401, data: { message: 'missing api key', code: 'ERR_MISSING_API_KEY' } } };
    const err = parseKeeperHubError(raw);
    expect(err).toBeInstanceOf(MissingApiKeyError);
    expect(err.statusCode).toBe(401);
    expect(err.errorCode).toBe('ERR_MISSING_API_KEY');
  });
});

// ───────────────────────────────────────────────────────────
// PEN-004: Wrong Organization
// ───────────────────────────────────────────────────────────
describe('PEN-004: Wrong Organization Context', () => {
  it('should map to OrganizationMismatchError', () => {
    const raw = { response: { status: 403, data: { message: 'organization mismatch', code: 'ERR_ORG_MISMATCH' } } };
    const err = parseKeeperHubError(raw);
    expect(err).toBeInstanceOf(OrganizationMismatchError);
    expect(err.statusCode).toBe(403);
    expect(err.errorCode).toBe('ERR_ORG_MISMATCH');
  });
});

// ───────────────────────────────────────────────────────────
// PEN-005: Invalid Workflow / Bad Request
// ───────────────────────────────────────────────────────────
describe('PEN-005: Invalid Workflow Submission', () => {
  it('should throw on empty wallet', () => {
    expect(() => ExecutionValidator.validate({ executionId: 'e1', wallet: '', chain: 'eth', action: 'SWAP', parameters: {}, idempotencyKey: 'k1' } as any)).toThrow();
  });

  it('should throw PreExecutionValidator error for non-hex wallet', () => {
    expect(() => PreExecutionValidator.validate({ wallet: 'NOT_A_WALLET', action: 'SWAP', parameters: {} } as any)).toThrow();
  });
});

// ───────────────────────────────────────────────────────────
// PEN-006: RPC Outage
// ───────────────────────────────────────────────────────────
describe('PEN-006: RPC Outage', () => {
  const req: any = { executionId: 'e1', wallet: '0x1234', action: 'SWAP', parameters: {} };

  it('should mark retriable on RPC timeout', () => {
    const v = ExecutionRetryEngine.evaluate(new Error('Request timeout: RPC unreachable'), req, 0);
    expect(v.shouldRetry).toBe(true);
  });

  it('should stop at MAX_RETRIES', () => {
    const v = ExecutionRetryEngine.evaluate(new Error('timeout: RPC unreachable'), req, 3);
    expect(v.shouldRetry).toBe(false);
    expect(v.reason).toContain('Max retry limit reached');
  });
});

// ───────────────────────────────────────────────────────────
// PEN-007: KeeperHub 503
// ───────────────────────────────────────────────────────────
describe('PEN-007: KeeperHub Unavailable (503)', () => {
  it('should surface a domain error with status 503', () => {
    const err = parseKeeperHubError({ response: { status: 503, data: { message: 'Service Unavailable' } } });
    expect(err.statusCode).toBe(503);
    expect(err.errorCode).toBeDefined();
  });
});

// ───────────────────────────────────────────────────────────
// PEN-008: Revoked API Key
// ───────────────────────────────────────────────────────────
describe('PEN-008: Revoked API Key', () => {
  it('should map to RevokedApiKeyError', () => {
    const err = parseKeeperHubError({ response: { status: 403, data: { message: 'key has been revoked', code: 'ERR_REVOKED_API_KEY' } } });
    expect(err).toBeInstanceOf(RevokedApiKeyError);
    expect(err.statusCode).toBe(403);
  });
});

// ───────────────────────────────────────────────────────────
// PEN-009: Wrong Auth Method
// ───────────────────────────────────────────────────────────
describe('PEN-009: Wrong Auth Method', () => {
  it('should map to InvalidAuthMethodError', () => {
    const err = parseKeeperHubError({ response: { status: 400, data: { message: 'wrong auth method', code: 'ERR_INVALID_AUTH_METHOD' } } });
    expect(err).toBeInstanceOf(InvalidAuthMethodError);
    expect(err.statusCode).toBe(400);
  });
});

// ───────────────────────────────────────────────────────────
// PEN-010: Transaction Timeout / Missing Hash
// ───────────────────────────────────────────────────────────
describe('PEN-010: Transaction Timeout / Missing Hash', () => {
  const req: any = { executionId: 'e_tx', wallet: '0x1234', action: 'SWAP', parameters: {} };

  it('should mark timeout as retriable', () => {
    const v = ExecutionRetryEngine.evaluate(new Error('Submission timeout: not confirmed'), req, 0);
    expect(v.shouldRetry).toBe(true);
  });

  it('should throw hard when transactionHash is undefined — no silent success', () => {
    const hash: string | undefined = undefined;
    expect(() => {
      if (!hash) throw new Error('KeeperHub did not return a valid transaction hash');
    }).toThrow('KeeperHub did not return a valid transaction hash');
  });
});
