// src/utils/upiBuilder.ts
import { PAYEE_CONFIG } from '../config/payee';
import type { PayeeConfig, PayeeMode, TargetPlatform, UpiAppId, UpiAppOption } from '../types/payment';

export const VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
export const NOTE_REGEX = /^[a-zA-Z0-9 .,-]{1,50}$/;
export const MCC_REGEX = /^\d{4}$/;

export interface UpiUriParams {
  amount?: string | number;
  note?: string;
  includeAmount?: boolean; // default FALSE
  includeNote?: boolean;   // default FALSE
  includeTr?: boolean;     // default FALSE
  tr?: string;
  payeeVpa?: string;
  payeeName?: string;
  merchantCode?: string;
  mode?: PayeeMode;
}

export interface UpiValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Checks whether a live keystroke amount string is permissible in the numeric input.
 * Allows empty string and intermediate decimal typing (e.g. "10.").
 */
export function isValidAmountString(val: string): boolean {
  if (val === '') return true;
  return /^\d*(\.\d{0,2})?$/.test(val);
}

/**
 * Validates and normalizes an amount to NPCI 2-decimal format ("0.01"–"100000.00").
 * Returns empty string for invalid, out-of-range, or >2 decimal inputs.
 */
export function sanitizeAmount(val: string | number): string {
  const raw = typeof val === 'number' ? val.toString() : val;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '.') return '';
  if (!/^\d+(\.\d{0,2})?$/.test(trimmed)) return '';

  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0.01 || num > 100000) {
    return '';
  }
  return num.toFixed(2);
}

/**
 * Validates VPA format. Throws an Error if invalid.
 */
export function validateVpa(vpa: string): string {
  const trimmed = vpa.trim();
  if (!VPA_REGEX.test(trimmed)) {
    throw new Error('Invalid UPI VPA format. Expected <handle>@<bank> (2-256 chars @ 2-64 letters).');
  }
  return trimmed;
}

/**
 * Validates payee name (1 to 99 characters). Throws an Error if invalid.
 */
export function validatePayeeName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.length > 99) {
    throw new Error('Invalid payee name. Must be between 1 and 99 characters.');
  }
  return trimmed;
}

/**
 * Validates amount strictly (0.01 to 100000, max 2 decimal places). Throws an Error if invalid.
 */
export function validateAmount(amount: string | number): string {
  const normalized = sanitizeAmount(amount);
  if (!normalized) {
    throw new Error('Invalid amount. Must be between 0.01 and 100000 with at most 2 decimal places.');
  }
  return normalized;
}

/**
 * Validates transaction note (<= 50 chars, letters/digits/space/-.,). Throws an Error if invalid.
 */
export function validateNote(note: string): string {
  const trimmed = note.trim();
  if (!trimmed) return '';
  if (trimmed.length > 50 || !NOTE_REGEX.test(trimmed)) {
    throw new Error('Invalid note. Max 50 chars using only letters, digits, spaces, -, ., and ,.');
  }
  return trimmed;
}

/**
 * Non-throwing note validation helper for UI inputs.
 */
export function checkNoteValidity(note: string): UpiValidationResult {
  const trimmed = note.trim();
  if (!trimmed) return { valid: true };
  if (trimmed.length > 50) {
    return { valid: false, error: 'Note must be 50 characters or fewer.' };
  }
  if (!NOTE_REGEX.test(trimmed)) {
    return { valid: false, error: 'Only letters, digits, spaces, "-", ".", and "," are allowed.' };
  }
  return { valid: true };
}

/**
 * Generates a client-side unique transaction reference (alphanumeric, <= 35 chars).
 */
export function generateClientTr(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()
      : Math.random().toString(36).slice(2, 14).toUpperCase();
  return `UPIL${ts}${rand}`.slice(0, 35);
}

/**
 * Resolves effective merchantCode respecting PayeeConfig mode rules:
 * - In 'merchant' mode, if merchantCode is missing, logs console.error and falls back to personal behaviour (undefined).
 * - Never invents a merchantCode.
 */
export function resolveEffectiveMerchantCode(config: Pick<PayeeConfig, 'mode' | 'merchantCode'>): string | undefined {
  const mode: PayeeMode = config.mode ?? 'personal';
  const rawMc = config.merchantCode?.trim();

  if (mode === 'merchant') {
    if (!rawMc) {
      console.error(
        '[UPI-Lite] PAYEE_CONFIG.mode is set to "merchant" but PAYEE_CONFIG.merchantCode is missing. Falling back to personal UPI behaviour (omitting mc).'
      );
      return undefined;
    }
    if (!MCC_REGEX.test(rawMc)) {
      console.error(
        `[UPI-Lite] PAYEE_CONFIG.merchantCode "${rawMc}" is not a valid 4-digit MCC. Falling back to personal UPI behaviour (omitting mc).`
      );
      return undefined;
    }
    return rawMc;
  }

  // Personal mode: emit mc only if explicitly configured with a valid 4-digit MCC
  if (rawMc && MCC_REGEX.test(rawMc)) {
    return rawMc;
  }

  return undefined;
}

/**
 * Encodes a URI component and guarantees spaces become %20 (never +).
 */
function encodeUpiParam(value: string): string {
  return encodeURIComponent(value).replace(/\+/g, '%20');
}

/**
 * Constructs a validated `upi://pay` URI string.
 *
 * Defaults:
 * - includeAmount = false
 * - includeNote = false
 * - includeTr = false
 *
 * Parameter order: pa, pn, am?, cu, tn?, tr?, mc?
 */
export function buildUniversalUpiUri(params: UpiUriParams = {}): string {
  const includeAmount = params.includeAmount ?? false;
  const includeNote = params.includeNote ?? false;
  const includeTr = params.includeTr ?? false;

  const vpa = validateVpa(params.payeeVpa ?? PAYEE_CONFIG.vpa);
  const name = validatePayeeName(params.payeeName ?? PAYEE_CONFIG.payeeName);
  const currency = PAYEE_CONFIG.currency || 'INR';

  const effectiveMode = params.mode ?? PAYEE_CONFIG.mode ?? 'personal';
  const effectiveMc = resolveEffectiveMerchantCode({
    mode: effectiveMode,
    merchantCode: params.merchantCode !== undefined ? params.merchantCode : PAYEE_CONFIG.merchantCode,
  });

  const queryParts: string[] = [
    `pa=${encodeUpiParam(vpa)}`,
    `pn=${encodeUpiParam(name)}`,
  ];

  if (includeAmount && params.amount !== undefined && String(params.amount).trim() !== '') {
    const validatedAmount = validateAmount(params.amount);
    queryParts.push(`am=${validatedAmount}`);
  }

  queryParts.push(`cu=${encodeUpiParam(currency)}`);

  if (includeNote) {
    const rawNote = params.note !== undefined ? params.note : (PAYEE_CONFIG.defaultNote ?? '');
    const validatedNote = validateNote(rawNote);
    if (validatedNote) {
      queryParts.push(`tn=${encodeUpiParam(validatedNote)}`);
    }
  }

  if (includeTr) {
    const trValue = params.tr?.trim() || generateClientTr();
    queryParts.push(`tr=${encodeUpiParam(trValue)}`);
  }

  if (effectiveMc) {
    queryParts.push(`mc=${encodeUpiParam(effectiveMc)}`);
  }

  return `upi://pay?${queryParts.join('&')}`;
}

/**
 * Supported UPI apps with verified Android package names and iOS best-effort schemes.
 * Undocumented schemes (bhim://, cred://, amazonpay://) are intentionally excluded.
 */
export const SUPPORTED_UPI_APPS: UpiAppOption[] = [
  {
    id: 'gpay',
    name: 'Google Pay',
    androidPackage: 'com.google.android.apps.nbu.paisa.user',
    iosSchemeBase: 'gpay://upi/pay',
    color: '#1a73e8',
    textColor: '#ffffff',
    iconBg: 'bg-white',
    accentBorder: 'border-blue-500/30',
    description: 'Google Pay app',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    androidPackage: 'com.phonepe.app',
    iosSchemeBase: 'phonepe://pay',
    color: '#5f259f',
    textColor: '#ffffff',
    iconBg: 'bg-purple-900/40',
    accentBorder: 'border-purple-500/30',
    description: 'PhonePe app',
  },
  {
    id: 'paytm',
    name: 'Paytm',
    androidPackage: 'net.one97.paytm',
    iosSchemeBase: 'paytmmp://pay',
    color: '#002e6e',
    textColor: '#ffffff',
    iconBg: 'bg-sky-900/40',
    accentBorder: 'border-sky-500/30',
    description: 'Paytm app',
  },
  {
    id: 'bhim',
    name: 'BHIM',
    androidPackage: 'in.org.npci.upiapp',
    color: '#00843d',
    textColor: '#ffffff',
    iconBg: 'bg-emerald-950/40',
    accentBorder: 'border-emerald-500/30',
    description: 'BHIM app (Android)',
  },
];

/**
 * Builds an Android `intent://pay?...#Intent;scheme=upi;package=<pkg>;end` URI
 * targeting a specific UPI app package.
 */
export function buildAndroidIntentUri(packageName: string, params: UpiUriParams = {}): string {
  const universalUri = buildUniversalUpiUri(params);
  const queryString = universalUri.replace(/^upi:\/\/pay\?/, '');
  return `intent://pay?${queryString}#Intent;scheme=upi;package=${packageName};end`;
}

/**
 * Builds a platform-appropriate app-targeted URI:
 * - On Android: `intent://pay?<query>#Intent;scheme=upi;package=<pkg>;end`
 * - On iOS: best-effort custom schemes (`phonepe://pay`, `gpay://upi/pay`, `paytmmp://pay`), or universal `upi://pay` if unsupported
 * - Otherwise: universal `upi://pay?...`
 */
export function buildAppTargetedUri(
  appId: UpiAppId,
  platform: TargetPlatform,
  params: UpiUriParams = {}
): string {
  const app = SUPPORTED_UPI_APPS.find((item) => item.id === appId);
  if (!app) {
    return buildUniversalUpiUri(params);
  }

  const universalUri = buildUniversalUpiUri(params);
  const queryString = universalUri.replace(/^upi:\/\/pay\?/, '');

  if (platform === 'android') {
    return `intent://pay?${queryString}#Intent;scheme=upi;package=${app.androidPackage};end`;
  }

  if (platform === 'ios' && app.iosSchemeBase) {
    return `${app.iosSchemeBase}?${queryString}`;
  }

  return universalUri;
}
