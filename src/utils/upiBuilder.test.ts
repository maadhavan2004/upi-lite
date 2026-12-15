// src/utils/upiBuilder.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildUniversalUpiUri,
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
      const uri = buildUniversalUpiUri({
        payeeVpa: 'mohankrishnang29@okhdfcbank',
        payeeName: 'Mohana Krishnan G',
        amount: '10',
        note: 'Coffee and Snacks',
        includeAmount: true,
        includeNote: true,
      });

      expect(uri).toBe(
        'upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&am=10.00&cu=INR&tn=Coffee%20and%20Snacks'
      );
      expect(uri).not.toContain('+');
    });

    it('enforces exact parameter order: pa, pn, am?, cu, tn?, tr?, mc?', () => {
      const uri = buildUniversalUpiUri({
        payeeVpa: 'shop@okicici',
        payeeName: 'Test Shop',
        amount: '250.5',
        note: 'Order 42',
        tr: 'TXN123456',
        merchantCode: '5411',
        mode: 'merchant',
        includeAmount: true,
        includeNote: true,
        includeTr: true,
      });

      const query = uri.replace('upi://pay?', '');
      const keys = query.split('&').map((pair) => pair.split('=')[0]);
      expect(keys).toEqual(['pa', 'pn', 'am', 'cu', 'tn', 'tr', 'mc']);
      expect(uri).toBe(
        'upi://pay?pa=shop%40okicici&pn=Test%20Shop&am=250.50&cu=INR&tn=Order%2042&tr=TXN123456&mc=5411'
      );
    });
  });

  describe('omitted params by default', () => {
    it('omits am, tn, tr, and mc by default even if amount and note are passed', () => {
      const uri = buildUniversalUpiUri({
        payeeVpa: 'mohankrishnang29@okhdfcbank',
        payeeName: 'Mohana Krishnan G',
        amount: '100',
        note: 'Dinner',
      });

      expect(uri).toBe('upi://pay?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&cu=INR');
      expect(uri).not.toContain('am=');
      expect(uri).not.toContain('tn=');
      expect(uri).not.toContain('tr=');
      expect(uri).not.toContain('mc=');
    });

    it('generates a client-side tr only when includeTr is true', () => {
      const uri = buildUniversalUpiUri({
        includeTr: true,
      });

      const match = uri.match(/&tr=([A-Z0-9]+)/);
      expect(match).not.toBeNull();
      expect(match?.[1].length).toBeGreaterThanOrEqual(8);
      expect(match?.[1].length).toBeLessThanOrEqual(35);
    });
  });

  describe('amount sanitising and validation', () => {
    it('sanitizes valid amounts to 2 decimal places within 0.01–100000', () => {
      expect(sanitizeAmount('10')).toBe('10.00');
      expect(sanitizeAmount('10.5')).toBe('10.50');
      expect(sanitizeAmount('0.01')).toBe('0.01');
      expect(sanitizeAmount('100000')).toBe('100000.00');
      expect(sanitizeAmount(250)).toBe('250.00');
      expect(sanitizeAmount('10.')).toBe('10.00');
    });

    it('rejects out-of-range, negative, zero, or >2 decimal amounts in sanitizeAmount and validateAmount', () => {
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
    });

    it('throws when includeAmount is true and an invalid non-empty amount is supplied', () => {
      expect(() =>
        buildUniversalUpiUri({
          includeAmount: true,
          amount: '0',
        })
      ).toThrow(/Invalid amount/);

      expect(() =>
        buildUniversalUpiUri({
          includeAmount: true,
          amount: '10.999',
        })
      ).toThrow(/Invalid amount/);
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
      expect(() => validateVpa('a@okicici')).toThrow(/Invalid UPI VPA/); // handle < 2 chars
      expect(() => validateVpa('user@123')).toThrow(/Invalid UPI VPA/); // bank handle must be letters
      expect(() => validateVpa('user name@okicici')).toThrow(/Invalid UPI VPA/);
      expect(() =>
        buildUniversalUpiUri({ payeeVpa: 'bad@vpa1' })
      ).toThrow(/Invalid UPI VPA/);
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
      expect(() =>
        buildUniversalUpiUri({ includeNote: true, note: 'Bad@Note!' })
      ).toThrow(/Invalid note/);
    });
  });

  describe('mc (merchantCode) behaviour', () => {
    it('omits mc when in personal mode without merchantCode', () => {
      const uri = buildUniversalUpiUri({ mode: 'personal' });
      expect(uri).not.toContain('mc=');
    });

    it('logs console.error and falls back to omitting mc when mode is merchant without merchantCode', () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const uri = buildUniversalUpiUri({ mode: 'merchant', merchantCode: undefined });

      expect(errSpy).toHaveBeenCalledTimes(1);
      expect(uri).not.toContain('mc=');
    });

    it('emits mc only when merchantCode is configured', () => {
      const uri = buildUniversalUpiUri({
        mode: 'merchant',
        merchantCode: '5411',
      });
      expect(uri).toContain('&mc=5411');
    });
  });

  describe('app-targeted URIs (Android intent & iOS fallbacks)', () => {
    it('builds exact Android intent URIs for PhonePe, Google Pay, Paytm, and BHIM', () => {
      const gpay = buildAndroidIntentUri('com.google.android.apps.nbu.paisa.user');
      const phonepe = buildAndroidIntentUri('com.phonepe.app');
      const paytm = buildAndroidIntentUri('net.one97.paytm');
      const bhim = buildAndroidIntentUri('in.org.npci.upiapp');

      expect(gpay).toMatch(
        /^intent:\/\/pay\?pa=mohankrishnang29%40okhdfcbank&pn=Mohana%20Krishnan%20G&cu=INR#Intent;scheme=upi;package=com\.google\.android\.apps\.nbu\.paisa\.user;end$/
      );
      expect(phonepe).toContain('package=com.phonepe.app;end');
      expect(paytm).toContain('package=net.one97.paytm;end');
      expect(bhim).toContain('package=in.org.npci.upiapp;end');
    });

    it('uses best-effort iOS schemes only for PhonePe, GPay, and Paytm, and never emits undocumented schemes', () => {
      expect(buildAppTargetedUri('phonepe', 'ios')).toMatch(/^phonepe:\/\/pay\?/);
      expect(buildAppTargetedUri('gpay', 'ios')).toMatch(/^gpay:\/\/upi\/pay\?/);
      expect(buildAppTargetedUri('paytm', 'ios')).toMatch(/^paytmmp:\/\/pay\?/);
      // BHIM falls back to universal upi:// on iOS (no undocumented bhim://)
      expect(buildAppTargetedUri('bhim', 'ios')).toMatch(/^upi:\/\/pay\?/);

      const allSchemes = SUPPORTED_UPI_APPS.map((a) => buildAppTargetedUri(a.id, 'ios')).join(' ');
      expect(allSchemes).not.toContain('bhim://');
      expect(allSchemes).not.toContain('cred://');
      expect(allSchemes).not.toContain('amazonpay://');
    });
  });
});
