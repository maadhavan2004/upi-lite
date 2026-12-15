// src/utils/upiBuilder.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { PAYEE_CONFIG } from '../config/payee';
import {
  buildUpiUri,
  buildAndroidIntentUri,
  buildAppTargetedUri,
  parseRawUpiPayload,
  resolveActiveVariant,
  sanitizeAmount,
  isValidAmountString,
  validateVpa,
  validatePayeeName,
  validateAmount,
  validateNote,
  SUPPORTED_UPI_APPS,
} from './upiBuilder';

const OFFICIAL_QR =
  'upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA';

describe('upiBuilder (official QR cloning & variants)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('V0–V5 variants & official qrPayload cloning', () => {
    it('V0 ("official, no amount") round-trips PAYEE_CONFIG.qrPayload byte-for-byte unchanged', () => {
      const uri = buildUpiUri('V0', { amount: '10' });
      expect(uri).toBe(PAYEE_CONFIG.qrPayload);
      expect(uri).toBe(OFFICIAL_QR);
    });

    it('preserves raw @ in pa, %20 in pn, and aid order', () => {
      const entries = parseRawUpiPayload(OFFICIAL_QR);
      expect(entries).toEqual([
        { key: 'pa', rawValue: 'mohankrishnang29@okhdfcbank' },
        { key: 'pn', rawValue: 'Mohana%20Krishnan%20G' },
        { key: 'aid', rawValue: 'uGICAgIDf0qrALA' },
      ]);
    });

    it('V1 ("official + am") equals official payload + "&am=10.00"', () => {
      const uri = buildUpiUri('V1', { amount: '10' });
      expect(uri).toBe(`${OFFICIAL_QR}&am=10.00`);
      expect(uri).toContain('pa=mohankrishnang29@okhdfcbank');
      expect(uri).not.toContain('%40');
      expect(uri).not.toContain('cu=');
    });

    it('V2 ("official + am + cu") equals V1 + "&cu=INR"', () => {
      const uri = buildUpiUri('V2', { amount: '10' });
      expect(uri).toBe(`${OFFICIAL_QR}&am=10.00&cu=INR`);
    });

    it('V3 ("no aid + am + cu, raw @") omits aid and preserves raw @', () => {
      const uri = buildUpiUri('V3', { amount: '10' });
      expect(uri).toBe(
        'upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&am=10.00&cu=INR'
      );
      expect(uri).not.toContain('aid=');
      expect(uri).not.toContain('%40');
    });

    it('V4 ("legacy") reproduces the old %40 form (pa with %40, pn, cu, am)', () => {
      const uri = buildUpiUri('V4', { amount: '10' });
      expect(uri).toBe(
        'upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&cu=INR&am=10.00'
      );
      expect(uri).not.toContain('aid=');
    });

    it('V5 ("V2 + note") appends tn encoded with %20 spaces (never +)', () => {
      const uri = buildUpiUri('V5', { amount: '50.5', note: 'Coffee and Snacks' });
      expect(uri).toBe(`${OFFICIAL_QR}&am=50.50&cu=INR&tn=Coffee%20and%20Snacks`);
      expect(uri).not.toContain('+');
    });
  });

  describe('resolveActiveVariant (?v=)', () => {
    it('returns DEFAULT_VARIANT when ?v= is absent or invalid', () => {
      expect(resolveActiveVariant('')).toBe('V1');
      expect(resolveActiveVariant('?debug=1')).toBe('V1');
      expect(resolveActiveVariant('?v=INVALID')).toBe('V1');
    });

    it('overrides variant when ?v=V0..V5 is supplied', () => {
      expect(resolveActiveVariant('?v=V0')).toBe('V0');
      expect(resolveActiveVariant('?debug=1&v=v2')).toBe('V2');
      expect(resolveActiveVariant('?v=V4')).toBe('V4');
    });
  });

  describe('amount formatting and validation', () => {
    it('formats valid amounts to 2 decimal places within 0.01–100000', () => {
      expect(sanitizeAmount('50')).toBe('50.00');
      expect(sanitizeAmount('10.5')).toBe('10.50');
      expect(sanitizeAmount('0.01')).toBe('0.01');
      expect(sanitizeAmount('100000')).toBe('100000.00');
      expect(sanitizeAmount(250)).toBe('250.00');
    });

    it('rejects out-of-range, zero, negative, or >2 decimal amounts', () => {
      expect(sanitizeAmount('0')).toBe('');
      expect(sanitizeAmount('-10')).toBe('');
      expect(sanitizeAmount('100000.01')).toBe('');
      expect(sanitizeAmount('10.123')).toBe('');
      expect(() => validateAmount('0')).toThrow();
      expect(() => validateAmount('100001')).toThrow();
      expect(() => validateAmount('12.345')).toThrow();
      expect(() => buildUpiUri('V1', { amount: '10.999' })).toThrow(/Invalid amount/);
    });

    it('validates live keystroke input format', () => {
      expect(isValidAmountString('')).toBe(true);
      expect(isValidAmountString('123.45')).toBe(true);
      expect(isValidAmountString('123.456')).toBe(false);
    });
  });

  describe('input validation (VPA, name, note)', () => {
    it('rejects invalid VPA formats', () => {
      expect(() => validateVpa('invalid-vpa')).toThrow(/Invalid UPI VPA/);
      expect(() => validateVpa('a@okicici')).toThrow(/Invalid UPI VPA/);
      expect(() => validateVpa('user@123')).toThrow(/Invalid UPI VPA/);
      expect(() => buildUpiUri('V3', { payeeVpa: 'bad@vpa1', amount: '10' })).toThrow(/Invalid UPI VPA/);
    });

    it('rejects empty or >99 character payee names and invalid notes', () => {
      expect(() => validatePayeeName('')).toThrow(/Invalid payee name/);
      expect(() => validatePayeeName('A'.repeat(100))).toThrow(/Invalid payee name/);
      expect(() => validateNote('A'.repeat(51))).toThrow(/Invalid note/);
      expect(() => validateNote('Pay & win!')).toThrow(/Invalid note/);
    });
  });

  describe('merchant mode (mc and unique tr)', () => {
    it('logs console.error and falls back to personal behaviour when mode is merchant without merchantCode', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const uri = buildUpiUri('V1', { mode: 'merchant', merchantCode: undefined, amount: '10' });

      expect(errSpy).toHaveBeenCalledTimes(1);
      expect(uri).not.toContain('mc=');
      expect(uri).not.toContain('tr=');
    });

    it('includes mc and unique alphanumeric tr <= 35 chars per attempt in valid merchant mode', () => {
      const uri1 = buildUpiUri('V2', { mode: 'merchant', merchantCode: '5411', amount: '50' });
      const uri2 = buildUpiUri('V2', { mode: 'merchant', merchantCode: '5411', amount: '50' });

      const tr1 = uri1.match(/&tr=([A-Z0-9]+)&mc=5411/)?.[1];
      const tr2 = uri2.match(/&tr=([A-Z0-9]+)&mc=5411/)?.[1];

      expect(tr1).toBeDefined();
      expect(tr2).toBeDefined();
      expect(tr1!.length).toBeLessThanOrEqual(35);
      expect(tr2!.length).toBeLessThanOrEqual(35);
      expect(tr1).not.toBe(tr2);
    });
  });

  describe('app-targeted URIs (Android intent & iOS fallbacks)', () => {
    it('builds exact Android intent URIs for PhonePe, Google Pay, Paytm, and BHIM', () => {
      const gpay = buildAndroidIntentUri('com.google.android.apps.nbu.paisa.user', 'V1', { amount: '10' });
      const phonepe = buildAndroidIntentUri('com.phonepe.app', 'V1', { amount: '10' });
      const paytm = buildAndroidIntentUri('net.one97.paytm', 'V1', { amount: '10' });
      const bhim = buildAndroidIntentUri('in.org.npci.upiapp', 'V1', { amount: '10' });

      expect(gpay).toBe(
        'intent://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA&am=10.00#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end'
      );
      expect(phonepe).toContain('package=com.phonepe.app;end');
      expect(paytm).toContain('package=net.one97.paytm;end');
      expect(bhim).toContain('package=in.org.npci.upiapp;end');
    });

    it('uses best-effort iOS schemes only for PhonePe, GPay, and Paytm, and never emits undocumented schemes', () => {
      expect(buildAppTargetedUri('phonepe', 'ios', 'V1', { amount: '10' })).toMatch(/^phonepe:\/\/pay\?/);
      expect(buildAppTargetedUri('gpay', 'ios', 'V1', { amount: '10' })).toMatch(/^gpay:\/\/upi\/pay\?/);
      expect(buildAppTargetedUri('paytm', 'ios', 'V1', { amount: '10' })).toMatch(/^paytmmp:\/\/pay\?/);
      expect(buildAppTargetedUri('bhim', 'ios', 'V1', { amount: '10' })).toMatch(/^upi:\/\/pay\?/);

      const allSchemes = SUPPORTED_UPI_APPS.map((a) => buildAppTargetedUri(a.id, 'ios', 'V1', { amount: '10' })).join(' ');
      expect(allSchemes).not.toContain('bhim://');
      expect(allSchemes).not.toContain('cred://');
      expect(allSchemes).not.toContain('amazonpay://');
    });
  });
});
