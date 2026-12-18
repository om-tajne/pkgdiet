/**
 * PkgDiet Core — Policy Unit Tests
 *
 * Deterministic, offline — no network calls, no live npm data.
 *
 * Run: node --test packages/core/tests/policy.unit.test.js
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validatePolicy, evaluatePolicy, applyEnvironment, DEFAULT_POLICY, POLICY_DIAGNOSTIC_CODES } from '../src/policy.js';

// ── validatePolicy ─────────────────────────────────────────────────────────────

test('validatePolicy — valid balanced policy produces no errors or warnings', () => {
  const policy = {
    ...DEFAULT_POLICY,
    minHealthScore:      40,
    warnHealthScore:     60,
    maxPackageSizeBytes: 15_728_640,
    failOn:              'BLOCK',
    securityMode:        'fail-open',
    blockDeprecated:     true,
  };
  const { errors, warnings } = validatePolicy(policy);
  assert.deepEqual(errors,   [], 'Expected no errors');
  assert.deepEqual(warnings, [], 'Expected no warnings');
});

test('validatePolicy — inverted health thresholds is an error', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 70, warnHealthScore: 40 };
  const { errors } = validatePolicy(policy);
  assert.ok(errors.length > 0, 'Expected an error for inverted thresholds');
  assert.ok(errors.some(e => e.includes('warnHealthScore') && e.includes('minHealthScore')));
});

test('validatePolicy — invalid failOn value is an error', () => {
  const policy = { ...DEFAULT_POLICY, failOn: 'INVALID' };
  const { errors } = validatePolicy(policy);
  assert.ok(errors.some(e => e.includes('failOn')));
});

test('validatePolicy — invalid securityMode is an error', () => {
  const policy = { ...DEFAULT_POLICY, securityMode: 'unknown-mode' };
  const { errors } = validatePolicy(policy);
  assert.ok(errors.some(e => e.includes('securityMode')));
});

test('validatePolicy — same package in blocked and allowed is an error', () => {
  const policy = {
    ...DEFAULT_POLICY,
    blockedPackages: ['bad-pkg'],
    allowedPackages: ['bad-pkg'],
  };
  const { errors } = validatePolicy(policy);
  assert.ok(errors.some(e => e.includes('bad-pkg') && e.includes('allowedPackages')));
});

test('starter policy template validates against the runtime schema', () => {
  const template = JSON.parse(readFileSync(new URL('../../../templates/policies/pkgdietrc-default.json', import.meta.url), 'utf8'));
  const { errors } = validatePolicy({ ...DEFAULT_POLICY, ...template });
  assert.deepEqual(errors, []);
});

test('validatePolicy — very low minHealthScore produces a warning', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 5 };
  const { warnings } = validatePolicy(policy);
  assert.ok(warnings.some(w => w.includes('minHealthScore')));
});

test('validatePolicy — blockDeprecated false produces a warning', () => {
  const policy = { ...DEFAULT_POLICY, blockDeprecated: false };
  const { warnings } = validatePolicy(policy);
  assert.ok(warnings.some(w => w.includes('blockDeprecated')));
});

test('validatePolicy — unknown environment key produces a warning', () => {
  const policy = { ...DEFAULT_POLICY, environments: { typo: { minHealthScore: 80 } } };
  const { warnings } = validatePolicy(policy);
  assert.ok(warnings.some(w => w.includes('typo')));
});

// ── evaluatePolicy ─────────────────────────────────────────────────────────────

const HEALTHY_PKG = {
  score: 85,
  flags: [],
  installScripts: [],
  deprecated: false,
};

const DEPRECATED_PKG = {
  score: 15,
  flags: [{ type: 'critical', label: 'Deprecated: use something-else instead' }],
  installScripts: [],
  deprecated: true,
};

const LARGE_SIZE = { unpackedSize: 50_000_000 }; // 50MB
const SMALL_SIZE = { unpackedSize: 1_000_000 };  // 1MB

test('evaluatePolicy — healthy package is ALLOW', () => {
  const { verdict } = evaluatePolicy('react', HEALTHY_PKG, SMALL_SIZE, DEFAULT_POLICY);
  assert.equal(verdict, 'ALLOW');
});

test('evaluatePolicy — explicitly blocked package is BLOCK regardless of health', () => {
  const policy = { ...DEFAULT_POLICY, blockedPackages: ['bad-pkg'] };
  const { verdict, reasons } = evaluatePolicy('bad-pkg', HEALTHY_PKG, SMALL_SIZE, policy);
  assert.equal(verdict, 'BLOCK');
  assert.ok(reasons.some(r => r.message.includes('explicitly blocked')));
});

test('evaluatePolicy — explicitly allowed package bypasses all checks', () => {
  const policy = { ...DEFAULT_POLICY, allowedPackages: ['old-but-ok'] };
  // Even if the health score is terrible, allowed packages bypass
  const badHealth = { score: 5, flags: [{ type: 'critical', label: 'Deprecated: yes' }], installScripts: [], deprecated: true };
  const { verdict, ignored } = evaluatePolicy('old-but-ok', badHealth, SMALL_SIZE, policy);
  assert.equal(verdict, 'ALLOW');
  assert.equal(ignored, true);
});

test('evaluatePolicy — an explicit block wins an invalid allow/block conflict', () => {
  const policy = { ...DEFAULT_POLICY, blockedPackages: ['conflicted-pkg'], allowedPackages: ['conflicted-pkg'] };
  const { verdict } = evaluatePolicy('conflicted-pkg', HEALTHY_PKG, SMALL_SIZE, policy);
  assert.equal(verdict, 'BLOCK');
});

test('evaluatePolicy — package below minHealthScore is WARN by default', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 50 };
  const lowHealth = { ...HEALTHY_PKG, score: 30 };
  const { verdict } = evaluatePolicy('some-pkg', lowHealth, SMALL_SIZE, policy);
  assert.equal(verdict, 'WARN');
});

test('evaluatePolicy — package below minHealthScore is BLOCK if blockOnLowHealth=true', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 50, blockOnLowHealth: true };
  const lowHealth = { ...HEALTHY_PKG, score: 30 };
  const { verdict } = evaluatePolicy('some-pkg', lowHealth, SMALL_SIZE, policy);
  assert.equal(verdict, 'BLOCK');
});

test('evaluatePolicy — package below warnHealthScore but above min is WARN', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 20, warnHealthScore: 60 };
  const medHealth = { ...HEALTHY_PKG, score: 45 };
  const { verdict } = evaluatePolicy('some-pkg', medHealth, SMALL_SIZE, policy);
  assert.equal(verdict, 'WARN');
});

test('evaluatePolicy — deprecated package with blockDeprecated=true is BLOCK', () => {
  const policy = { ...DEFAULT_POLICY, blockDeprecated: true };
  const { verdict } = evaluatePolicy('request', DEPRECATED_PKG, SMALL_SIZE, policy);
  assert.equal(verdict, 'BLOCK');
});

test('evaluatePolicy — oversized package is WARN when not exceeding block threshold', () => {
  const policy = { ...DEFAULT_POLICY, maxPackageSizeBytes: 10_000_000 }; // 10MB limit
  const { verdict, reasons } = evaluatePolicy('big-pkg', HEALTHY_PKG, LARGE_SIZE, policy);
  assert.equal(verdict, 'WARN');
  assert.ok(reasons.some(r => r.message.includes('size')));
});

test('evaluatePolicy — install scripts warn when blockInstallScripts=false', () => {
  const policy = { ...DEFAULT_POLICY, blockInstallScripts: false };
  const pkgWithScripts = { ...HEALTHY_PKG, installScripts: ['postinstall'] };
  const { verdict, reasons } = evaluatePolicy('scripted-pkg', pkgWithScripts, SMALL_SIZE, policy);
  assert.equal(verdict, 'WARN');
  assert.ok(reasons.some(r => r.message.includes('install scripts')));
});

test('evaluatePolicy — install scripts block when blockInstallScripts=true', () => {
  const policy = { ...DEFAULT_POLICY, blockInstallScripts: true };
  const pkgWithScripts = { ...HEALTHY_PKG, installScripts: ['postinstall'] };
  const { verdict } = evaluatePolicy('scripted-pkg', pkgWithScripts, SMALL_SIZE, policy);
  assert.equal(verdict, 'BLOCK');
});

test('evaluatePolicy — ignoreRules override a BLOCK to ALLOW', () => {
  const policy = { ...DEFAULT_POLICY, minHealthScore: 80, ignoreRules: ['grandfathered-pkg'] };
  const lowHealth = { ...HEALTHY_PKG, score: 20 };
  const { verdict, ignored } = evaluatePolicy('grandfathered-pkg', lowHealth, SMALL_SIZE, policy);
  assert.equal(verdict, 'ALLOW');
  assert.equal(ignored, true);
});

// ── applyEnvironment ───────────────────────────────────────────────────────────

test('applyEnvironment — returns base policy when no environments defined', () => {
  const policy = { ...DEFAULT_POLICY };
  const result = applyEnvironment(policy, 'ci');
  assert.equal(result.minHealthScore, DEFAULT_POLICY.minHealthScore);
});

test('applyEnvironment — merges ci overlay correctly', () => {
  const policy = {
    ...DEFAULT_POLICY,
    environments: {
      ci: { minHealthScore: 80, securityMode: 'fail-closed', failOn: 'WARN' },
    },
  };
  const result = applyEnvironment(policy, 'ci');
  assert.equal(result.minHealthScore, 80);
  assert.equal(result.securityMode,   'fail-closed');
  assert.equal(result.failOn,         'WARN');
  // Non-overridden fields should keep base values
  assert.equal(result.blockDeprecated, DEFAULT_POLICY.blockDeprecated);
});

test('applyEnvironment — environment-specific blockedPackages replace base when provided', () => {
  const policy = {
    ...DEFAULT_POLICY,
    blockedPackages: ['base-blocked'],
    environments: {
      ci: { blockedPackages: ['ci-blocked'] },
    },
  };
  const result = applyEnvironment(policy, 'ci');
  assert.deepEqual(result.blockedPackages, ['ci-blocked']);
});

test('allowedPackages — supports object format with reason and active expiry', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: [
      { package: 'legacy-pkg', reason: 'migration in progress', expiresAt: '2099-01-01' }
    ]
  };
  const res = evaluatePolicy('legacy-pkg', { score: 10, flags: [] }, null, policy);
  assert.equal(res.verdict, 'ALLOW');
  assert.equal(res.ignored, true);
  assert.ok(res.reasons[0].message.includes('migration in progress'));
});

test('allowedPackages — expired entry no longer allows low health package', () => {
  const policy = {
    ...DEFAULT_POLICY,
    blockOnLowHealth: true,
    minHealthScore: 60,
    allowedPackages: [
      { package: 'expired-pkg', reason: 'temporary exception', expiresAt: '2020-01-01' }
    ]
  };
  const validation = validatePolicy(policy);
  assert.ok(validation.warnings.some(w => w.includes('expired on 2020-01-01')));

  const res = evaluatePolicy('expired-pkg', { score: 10, flags: [] }, null, policy);
  assert.equal(res.verdict, 'BLOCK');
  assert.ok(res.reasons.some(r => r.code === 'ALLOW_EXCEPTION_EXPIRED'));
});

// ── Audit traceability for allowedPackages exemptions ─────────────────────────

test('validatePolicy — expiring exemption without reason produces an audit warning', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: [
      { package: 'audit-pkg', expiresAt: '2099-01-01' } // active expiry, missing reason
    ]
  };
  const { warnings } = validatePolicy(policy);
  const reasonWarns = warnings.filter(w => w.includes('has no documented reason'));
  assert.equal(reasonWarns.length, 1, 'Expected exactly one audit warning for missing reason');
  assert.ok(reasonWarns[0].includes('audit-pkg'));
});

test('validatePolicy — empty or whitespace-only reason produces an audit warning', () => {
  for (const invalidReason of ['', '   ', null, undefined, 123]) {
    const policy = {
      ...DEFAULT_POLICY,
      allowedPackages: [
        { package: 'test-pkg', reason: invalidReason }
      ]
    };
    const { warnings } = validatePolicy(policy);
    assert.ok(
      warnings.some(w => w.includes('has no documented reason') && w.includes('test-pkg')),
      `Expected reason warning for invalid reason: ${JSON.stringify(invalidReason)}`
    );
  }
});

test('validatePolicy — bare string exemption produces an audit warning', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: ['bare-string-pkg']
  };
  const { warnings } = validatePolicy(policy);
  assert.ok(warnings.some(w => w.includes('bare-string-pkg') && w.includes('has no documented reason')));
});

test('validatePolicy — valid exemption with reason produces no exemption warnings', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: [
      { package: 'valid-pkg', reason: 'SEC-104: Approved legacy exception', expiresAt: '2099-01-01' }
    ]
  };
  const { warnings } = validatePolicy(policy);
  assert.equal(warnings.filter(w => w.includes('allowedPackages')).length, 0);
});

test('validatePolicy — issues array provides structured objects with code, severity, and metadata', () => {
  const policy = {
    ...DEFAULT_POLICY,
    minHealthScore: 80,
    warnHealthScore: 50, // inverted thresholds error
    allowedPackages: [
      { package: 'unreasoned-pkg' }, // missing reason warning
      { package: 'expired-pkg', expiresAt: '2020-01-01', reason: 'Legacy' } // expired warning
    ]
  };
  const { errors, warnings, issues, structuredErrors, structuredWarnings } = validatePolicy(policy);

  assert.ok(Array.isArray(issues), 'issues must be an array');
  assert.equal(issues.length, errors.length + warnings.length);

  const invertedIssue = issues.find(i => i.code === 'INVALID_HEALTH_THRESHOLDS');
  assert.ok(invertedIssue);
  assert.equal(invertedIssue.severity, 'error');
  assert.equal(invertedIssue.field, 'minHealthScore');

  const missingReasonIssue = issues.find(i => i.code === 'EXEMPTION_MISSING_REASON');
  assert.ok(missingReasonIssue);
  assert.equal(missingReasonIssue.severity, 'warning');
  assert.equal(missingReasonIssue.package, 'unreasoned-pkg');

  const expiredIssue = issues.find(i => i.code === 'EXEMPTION_EXPIRED');
  assert.ok(expiredIssue);
  assert.equal(expiredIssue.severity, 'warning');
  assert.equal(expiredIssue.package, 'expired-pkg');

  assert.equal(structuredErrors.length, 1);
  assert.equal(structuredWarnings.length, 2);
});

test('validatePolicy — options.structured=true returns structured errors and warnings', () => {
  const policy = {
    ...DEFAULT_POLICY,
    minHealthScore: 10, // lax threshold
    allowedPackages: ['bare-pkg'] // missing reason
  };
  const { errors, warnings } = validatePolicy(policy, { structured: true });
  assert.equal(errors.length, 0);
  assert.ok(warnings.some(w => w.code === 'EXEMPTION_MISSING_REASON' && w.package === 'bare-pkg'));
  assert.ok(warnings.some(w => w.code === 'LAX_HEALTH_THRESHOLD' && w.field === 'minHealthScore'));
});

test('evaluatePolicy — trims whitespace from exemption reasons', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: [
      { package: 'padded-pkg', reason: '   SEC-104: Approved exception   ' }
    ]
  };
  const res = evaluatePolicy('padded-pkg', { score: 10 }, null, policy);
  assert.equal(res.verdict, 'ALLOW');
  assert.equal(res.reasons[0].reason, 'SEC-104: Approved exception');
  assert.ok(res.reasons[0].message.includes('Package is explicitly allowed in policy (SEC-104: Approved exception).'));
});

test('evaluatePolicy — whitespace-only exemption reason normalizes to null', () => {
  const policy = {
    ...DEFAULT_POLICY,
    allowedPackages: [
      { package: 'blank-reason-pkg', reason: '    ' }
    ]
  };
  const res = evaluatePolicy('blank-reason-pkg', { score: 10 }, null, policy);
  assert.equal(res.verdict, 'ALLOW');
  assert.equal(res.reasons[0].reason, null);
  assert.equal(res.reasons[0].message, 'Package is explicitly allowed in policy.');
});

test('POLICY_DIAGNOSTIC_CODES — contract surface is frozen and matches known schema', () => {
  assert.ok(Object.isFrozen(POLICY_DIAGNOSTIC_CODES), 'POLICY_DIAGNOSTIC_CODES must be frozen');
  const expectedCodes = {
    INVALID_HEALTH_THRESHOLDS: 'INVALID_HEALTH_THRESHOLDS',
    INVALID_FAIL_ON: 'INVALID_FAIL_ON',
    INVALID_SECURITY_MODE: 'INVALID_SECURITY_MODE',
    PACKAGE_RULE_CONFLICT: 'PACKAGE_RULE_CONFLICT',
    EXEMPTION_MISSING_REASON: 'EXEMPTION_MISSING_REASON',
    EXEMPTION_EXPIRED: 'EXEMPTION_EXPIRED',
    LAX_HEALTH_THRESHOLD: 'LAX_HEALTH_THRESHOLD',
    HIGH_SIZE_LIMIT: 'HIGH_SIZE_LIMIT',
    DEPRECATED_ALLOWED: 'DEPRECATED_ALLOWED',
    UNKNOWN_ENVIRONMENT_KEY: 'UNKNOWN_ENVIRONMENT_KEY',
  };
  assert.deepEqual({ ...POLICY_DIAGNOSTIC_CODES }, expectedCodes);
});
