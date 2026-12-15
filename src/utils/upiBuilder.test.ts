// src/utils/upiBuilder.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildUpiUri,
  buildAndroidIntentUri,
  buildAppTargetedUri,
  sanitizeAmount,
  isValidAmountString,
  validateVpa,
  validatePayeeName,
  validateAmount,
  validateNote,
  SUPPORTED_UPI_APPS,
} from './upiBuilder';

describe('upiBuilder', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('encoding and parameter order', () => {
    it('encodes spaces as %20 (never +) and escapes @ in pa', () => {
      const uri = buildUpiUri({
        payeeVpa: 'mohankrishnang29@okhdfcbank',
        payeeName: 'Mohana Krishnan G',
        amount: '50',
        note: 'Coffee and Snacks',
        includeNote: true,
      });

      expect(uri).toBe(
        'upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&am=50.00&cu=INR&tn=Coffee%20and%20Snacks'
      );
      expect(uri).not.toContain('+');
    });

    it('enforces exact parameter order: pa, pn, am, cu, tn?, tr?, mc?', () => {
      const uri = buildUpiUri({
        payeeVpa: 'shop@okicici',
        payeeName: 'Test Shop',
        amount: '250.5',
        note: 'Order 42',
        tr: 'TXN123456',
        merchantCode: '5411',
        mode: 'merchant',
        includeNote: true,
      });

      const query = uri.replace('upi://pay?', '');
      const keys = query.split('&').map((pair) => pair.split('=')[0]);
      expect(keys).toEqual(['pa', 'pn', 'am', 'cu', 'tn', 'tr', 'mc']);
      expect(uri).toBe(
        'upi://pay?pa=shop%40okicici&pn=Test%20Shop&am=250.50&cu=INR&tn=Order%2042&tr=TXN123456&mc=5411'
      );
    });
  });

  describe('default options and omitted params', () => {
    it('includes am by default (includeAmount=true) and omits tn, tr, mc in personal mode', () => {
      const uri = buildUpiUri({
        payeeVpa: 'mohankrishnang29@okhdfcbank',
        payeeName: 'Mohana Krishnan G',
        amount: '50',
        note: 'Dinner',
      });

      expect(uri).toBe(
        'upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&am=50.00&cu=INR'
      );
      expect(uri).not.toContain('tn=');
      expect(uri).not.toContain('tr=');
      expect(uri).not.toContain('mc=');
    });

    it('omits am when includeAmount is false', () => {
      const uri = buildUpiUri({
        payeeVpa: 'mohankrishnang29@okhdfcbank',
        payeeName: 'Mohana Krishnan G',
        amount: '50',
        includeAmount: false,
      });

      expect(uri).toBe('upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&cu=INR');
      expect(uri).not.toContain('am=');
    });
  });

  describe('amount formatting and validation', () => {
    it('formats valid amounts to 2 decimal places within 0.01–100000', () => {
      expect(sanitizeAmount('50')).toBe('50.00');
      expect(sanitizeAmount('10.5')).toBe('10.50');
      expect(sanitizeAmount('0.01')).toBe('0.01');
      expect(sanitizeAmount('100000')).toBe('100000.00');
      expect(sanitizeAmount(250)).toBe('250.00');
      expect(sanitizeAmount('10.')).toBe('10.00');
    });

    it('rejects out-of-range, zero, negative, or >2 decimal amounts', () => {
      expect(sanitizeAmount('')).toBe('');
      expect(sanitizeAmount('.')).toBe('');
      expect(sanitizeAmount('0')).toBe('');
      expect(sanitizeAmount('0.00')).toBe('');
      expect(sanitizeAmount('-10')).toBe('');
      expect(sanitizeAmount('100000.01')).toBe('');
      expect(sanitizeAmount('10.123')).toBe('');
      expect(sanitizeAmount('abc')).toBe('');

      expect(() => validateAmount('0')).toThrow();
      expect(() => validateAmount('100001')).toThrow();
      expect(() => validateAmount('12.345')).toThrow();
      expect(() => buildUpiUri({ amount: '10.999' })).toThrow(/Invalid amount/);
    });

    it('validates live keystroke input format', () => {
      expect(isValidAmountString('')).toBe(true);
      expect(isValidAmountString('123')).toBe(true);
      expect(isValidAmountString('123.4')).toBe(true);
      expect(isValidAmountString('123.45')).toBe(true);
      expect(isValidAmountString('123.')).toBe(true);
      expect(isValidAmountString('123.456')).toBe(false);
      expect(isValidAmountString('12a')).toBe(false);
    });
  });

  describe('input validation (VPA, name, note)', () => {
    it('rejects invalid VPA formats', () => {
      expect(() => validateVpa('invalid-vpa')).toThrow(/Invalid UPI VPA/);
      expect(() => validateVpa('a@okicici')).toThrow(/Invalid UPI VPA/);
      expect(() => validateVpa('user@123')).toThrow(/Invalid UPI VPA/);
      expect(() => validateVpa('user name@okicici')).toThrow(/Invalid UPI VPA/);
      expect(() => buildUpiUri({ payeeVpa: 'bad@vpa1' })).toThrow(/Invalid UPI VPA/);
    });

    it('accepts valid VPA formats', () => {
      expect(validateVpa('mohankrishnang29@okhdfcbank')).toBe('mohankrishnang29@okhdfcbank');
      expect(validateVpa('john.doe_99-test@ybl')).toBe('john.doe_99-test@ybl');
    });

    it('rejects empty or >99 character payee names', () => {
      expect(() => validatePayeeName('')).toThrow(/Invalid payee name/);
      expect(() => validatePayeeName('A'.repeat(100))).toThrow(/Invalid payee name/);
      expect(validatePayeeName('A'.repeat(99))).toBe('A'.repeat(99));
    });

    it('validates note length and allowed character set', () => {
      expect(validateNote('Rent - Jan, 2026.')).toBe('Rent - Jan, 2026.');
      expect(() => validateNote('A'.repeat(51))).toThrow(/Invalid note/);
      expect(() => validateNote('Pay & win!')).toThrow(/Invalid note/);
      expect(() => buildUpiUri({ includeNote: true, note: 'Bad@Note!' })).toThrow(/Invalid note/);
    });
  });

  describe('mc and tr behaviour (personal vs merchant mode)', () => {
    it('omits mc and tr in personal mode by default', () => {
      const uri = buildUpiUri({ mode: 'personal', amount: '10' });
      expect(uri).not.toContain('mc=');
      expect(uri).not.toContain('tr=');
    });

    it('logs console.error and falls back to personal behaviour when mode is merchant without merchantCode', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const uri = buildUpiUri({ mode: 'merchant', merchantCode: undefined, amount: '10' });

      expect(errSpy).toHaveBeenCalledTimes(1);
      expect(uri).not.toContain('mc=');
      expect(uri).not.toContain('tr=');
    });

    it('includes mc and generates a unique alphanumeric tr <= 35 chars in merchant mode when merchantCode is configured', () => {
      const uri1 = buildUpiUri({ mode: 'merchant', merchantCode: '5411', amount: '50' });
      const uri2 = buildUpiUri({ mode: 'merchant', merchantCode: '5411', amount: '50' });

      const tr1 = uri1.match(/&tr=([A-Z0-9]+)&mc=5411/)?.[1];
      const tr2 = uri2.match(/&tr=([A-Z0-9]+)&mc=5411/)?.[1];

      expect(tr1).toBeDefined();
      expect(tr2).toBeDefined();
      expect(tr1!.length).toBeLessThanOrEqual(35);
      expect(tr2!.length).toBeLessThanOrEqual(35);
      expect(tr1).not.toBe(tr2);
    });

    it('generates unique tr values across consecutive calls when includeTr is true', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 20; i += 1) {
        const uri = buildUpiUri({ amount: '10', includeTr: true });
        const tr = uri.match(/&tr=([A-Z0-9]+)/)?.[1];
        expect(tr).toBeDefined();
        expect(tr!.length).toBeLessThanOrEqual(35);
        seen.add(tr!);
      }
      expect(seen.size).toBe(20);
    });
  });

  describe('app-targeted URIs (Android intent & iOS fallbacks)', () => {
    it('builds exact Android intent URIs for PhonePe, Google Pay, Paytm, and BHIM', () => {
      const gpay = buildAndroidIntentUri('com.google.android.apps.nbu.paisa.user', { amount: '50' });
      const phonepe = buildAndroidIntentUri('com.phonepe.app', { amount: '50' });
      const paytm = buildAndroidIntentUri('net.one97.paytm', { amount: '50' });
      const bhim = buildAndroidIntentUri('in.org.npci.upiapp', { amount: '50' });

      expect(gpay).toBe(
        'intent://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&am=50.00&cu=INR#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end'
      );
      expect(phonepe).toContain('package=com.phonepe.app;end');
      expect(paytm).toContain('package=net.one97.paytm;end');
      expect(bhim).toContain('package=in.org.npci.upiapp;end');
    });

    it('uses best-effort iOS schemes only for PhonePe, GPay, and Paytm, and never emits undocumented schemes', () => {
      expect(buildAppTargetedUri('phonepe', 'ios', { amount: '10' })).toMatch(/^phonepe:\/\/pay\?/);
      expect(buildAppTargetedUri('gpay', 'ios', { amount: '10' })).toMatch(/^gpay:\/\/upi\/pay\?/);
      expect(buildAppTargetedUri('paytm', 'ios', { amount: '10' })).toMatch(/^paytmmp:\/\/pay\?/);
      expect(buildAppTargetedUri('bhim', 'ios', { amount: '10' })).toMatch(/^upi:\/\/pay\?/);

      const allSchemes = SUPPORTED_UPI_APPS.map((a) => buildAppTargetedUri(a.id, 'ios', { amount: '10' })).join(' ');
      expect(allSchemes).not.toContain('bhim://');
      expect(allSchemes).not.toContain('cred://');
      expect(allSchemes).not.toContain('amazonpay://');
    });
  });
});
