// src/utils/upiBuilder.ts
import { DEFAULT_VARIANT, PAYEE_CONFIG } from '../config/payee';
import type {
  PayeeConfig,
  PayeeMode,
  TargetPlatform,
  UpiAppId,
  UpiAppOption,
  UpiVariantFlags,
  VariantId,
} from '../types/payment';

export const VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
export const NOTE_REGEX = /^[a-zA-Z0-9 .,-]{1,50}$/;
export const MCC_REGEX = /^\d{4}$/;

export interface RawQueryEntry {
  key: string;
  rawValue: string;
}

export interface BuildUpiUriOptions {
  amount?: string | number;
  note?: string;
  payeeVpa?: string;
  payeeName?: string;
  qrPayload?: string;
  mode?: PayeeMode;
  merchantCode?: string;
  tr?: string;
}

export interface UpiValidationResult {
  valid: boolean;
  error?: string;
}

export const UPI_VARIANTS: Record<VariantId, UpiVariantFlags> = {
  V0: {
    id: 'V0',
    name: 'official, no amount',
    description: 'Control: exact official QR payload without am or cu',
    useOfficialBase: true,
    rawAt: true,
    keepAid: true,
    includeCu: false,
    includeAmount: false,
    includeNote: false,
  },
  V1: {
    id: 'V1',
    name: 'official + am',
    description: 'Official QR payload with am=<x.xx> appended',
    useOfficialBase: true,
    rawAt: true,
    keepAid: true,
    includeCu: false,
    includeAmount: true,
    includeNote: false,
  },
  V2: {
    id: 'V2',
    name: 'official + am + cu',
    description: 'Official QR payload + am=<x.xx> + cu=INR',
    useOfficialBase: true,
    rawAt: true,
    keepAid: true,
    includeCu: true,
    includeAmount: true,
    includeNote: false,
  },
  V3: {
    id: 'V3',
    name: 'no aid + am + cu, raw @',
    description: 'Rebuilt pa/pn with raw @, no aid, am, cu=INR',
    useOfficialBase: false,
    rawAt: true,
    keepAid: false,
    includeCu: true,
    includeAmount: true,
    includeNote: false,
  },
  V4: {
    id: 'V4',
    name: 'legacy (current behaviour)',
    description: 'Comparison baseline: %40 in pa, pn, cu=INR, am',
    useOfficialBase: false,
    rawAt: false,
    keepAid: false,
    includeCu: true,
    includeAmount: true,
    includeNote: false,
  },
  V5: {
    id: 'V5',
    name: 'V2 + note',
    description: 'Official QR payload + am + cu=INR + tn',
    useOfficialBase: true,
    rawAt: true,
    keepAid: true,
    includeCu: true,
    includeAmount: true,
    includeNote: true,
  },
};

export const VARIANT_IDS: VariantId[] = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5'];

let trSequenceCounter = 0;

/**
 * Resolves the active variant from a URL query string (?v=V0..V5), defaulting to DEFAULT_VARIANT.
 */
export function resolveActiveVariant(search?: string): VariantId {
  const query =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
      ? window.location.search
      : '';
  const raw = new URLSearchParams(query).get('v')?.trim().toUpperCase();
  if (raw && raw in UPI_VARIANTS) {
    return raw as VariantId;
  }
  return DEFAULT_VARIANT;
}

/**
 * Custom query splitter (does NOT use URLSearchParams re-serialization) so original values
 * like raw `@` in `pa`, `%20` in `pn`, and `aid` are preserved byte-for-byte in original order.
 */
export function parseRawUpiPayload(qrPayload: string): RawQueryEntry[] {
  const trimmed = qrPayload.trim();
  if (!trimmed.startsWith('upi://pay?')) {
    throw new Error('Invalid qrPayload: must start with "upi://pay?"');
  }
  const query = trimmed.slice('upi://pay?'.length);
  if (!query) return [];

  const entries: RawQueryEntry[] = [];
  for (const segment of query.split('&')) {
    if (!segment) continue;
    const eqIdx = segment.indexOf('=');
    if (eqIdx === -1) {
      entries.push({ key: segment, rawValue: '' });
    } else {
      entries.push({
        key: segment.slice(0, eqIdx),
        rawValue: segment.slice(eqIdx + 1),
      });
    }
  }
  return entries;
}

/**
 * Checks whether a live keystroke amount string is permissible in the numeric input.
 */
export function isValidAmountString(val: string): boolean {
  if (val === '') return true;
  return /^\d*(\.\d{0,2})?$/.test(val);
}

/**
 * Validates and normalizes an amount to 2-decimal format ("0.01"–"100000.00").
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
 * Checks whether an amount fits both UPI spec bounds (0.01–100000) and configured min/max limits.
 */
export function isAmountWithinConfig(
  val: string | number,
  minAmount: number = PAYEE_CONFIG.minAmount ?? 0.01,
  maxAmount: number = PAYEE_CONFIG.maxAmount ?? 100000
): boolean {
  const normalized = sanitizeAmount(val);
  if (!normalized) return false;
  const num = Number(normalized);
  return num >= minAmount && num <= maxAmount;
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
 * Generates a unique client-side transaction reference per payment attempt (alphanumeric, <= 35 chars).
 */
export function generateClientTr(): string {
  trSequenceCounter = (trSequenceCounter + 1) % 1679616;
  const ts = Date.now().toString(36).toUpperCase();
  const seq = trSequenceCounter.toString(36).toUpperCase().padStart(4, '0');
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()
      : Math.random().toString(36).slice(2, 12).toUpperCase();
  return `UPIL${ts}${seq}${rand}`.replace(/[^A-Z0-9]/g, '').slice(0, 35);
}

/**
 * Resolves effective merchant mode and merchantCode:
 * - In 'merchant' mode, if merchantCode is missing or invalid, logs console.error and falls back to personal behaviour.
 * - Never invents a merchantCode.
 */
export function resolvePayeeModeAndMc(config: Pick<PayeeConfig, 'mode' | 'merchantCode'>): {
  effectiveMode: PayeeMode;
  merchantCode?: string;
} {
  const requestedMode: PayeeMode = config.mode ?? 'personal';
  const rawMc = config.merchantCode?.trim();

  if (requestedMode === 'merchant') {
    if (!rawMc) {
      console.error(
        '[UPI-Lite] PAYEE_CONFIG.mode is set to "merchant" but PAYEE_CONFIG.merchantCode is missing. Falling back to personal UPI behaviour (omitting mc and tr).'
      );
      return { effectiveMode: 'personal', merchantCode: undefined };
    }
    if (!MCC_REGEX.test(rawMc)) {
      console.error(
        `[UPI-Lite] PAYEE_CONFIG.merchantCode "${rawMc}" is not a valid 4-digit MCC. Falling back to personal UPI behaviour (omitting mc and tr).`
      );
      return { effectiveMode: 'personal', merchantCode: undefined };
    }
    return { effectiveMode: 'merchant', merchantCode: rawMc };
  }

  if (rawMc && MCC_REGEX.test(rawMc)) {
    return { effectiveMode: 'personal', merchantCode: rawMc };
  }

  return { effectiveMode: 'personal', merchantCode: undefined };
}

function encodeUpiParam(value: string): string {
  return encodeURIComponent(value).replace(/\+/g, '%20');
}

function encodeVpa(vpa: string, rawAt: boolean): string {
  if (!rawAt) return encodeUpiParam(vpa);
  return vpa
    .split('@')
    .map((part) => encodeUpiParam(part))
    .join('@');
}

function resolveVariantFlags(variant: VariantId | UpiVariantFlags): UpiVariantFlags {
  return typeof variant === 'string' ? UPI_VARIANTS[variant] : variant;
}

/**
 * Builds a UPI payment URI using the specified variant flags/ID and runtime options.
 * Preserves official `qrPayload` byte-for-byte when `useOfficialBase` is true.
 */
export function buildUpiUri(
  variant: VariantId | UpiVariantFlags = DEFAULT_VARIANT,
  options: BuildUpiUriOptions = {}
): string {
  const flags = resolveVariantFlags(variant);
  const currency = PAYEE_CONFIG.currency || 'INR';

  const requestedMode = options.mode ?? PAYEE_CONFIG.mode ?? 'personal';
  const requestedMc =
    options.merchantCode !== undefined ? options.merchantCode : PAYEE_CONFIG.merchantCode;
  const { effectiveMode, merchantCode: effectiveMc } = resolvePayeeModeAndMc({
    mode: requestedMode,
    merchantCode: requestedMc,
  });

  const officialPayload = options.qrPayload !== undefined ? options.qrPayload : PAYEE_CONFIG.qrPayload;
  const useOfficial = flags.useOfficialBase && Boolean(officialPayload?.trim());

  const parts: string[] = [];
  const presentKeys = new Set<string>();

  if (useOfficial && officialPayload) {
    const rawEntries = parseRawUpiPayload(officialPayload);
    for (const entry of rawEntries) {
      if (entry.key === 'aid' && !flags.keepAid) continue;

      if (entry.key === 'pa') {
        const decodedVpa = decodeURIComponent(entry.rawValue);
        const targetVpa = validateVpa(options.payeeVpa ?? decodedVpa);
        // Keep exact raw token when VPA is not overridden and rawAt is enabled
        const paValue =
          !options.payeeVpa && flags.rawAt ? entry.rawValue : encodeVpa(targetVpa, flags.rawAt);
        parts.push(`pa=${paValue}`);
        presentKeys.add('pa');
        continue;
      }

      if (entry.key === 'pn') {
        const decodedName = decodeURIComponent(entry.rawValue);
        const targetName = validatePayeeName(options.payeeName ?? decodedName);
        const pnValue = !options.payeeName ? entry.rawValue : encodeUpiParam(targetName);
        parts.push(`pn=${pnValue}`);
        presentKeys.add('pn');
        continue;
      }

      parts.push(`${entry.key}=${entry.rawValue}`);
      presentKeys.add(entry.key);
    }
  } else {
    const vpa = validateVpa(options.payeeVpa ?? PAYEE_CONFIG.vpa);
    const name = validatePayeeName(options.payeeName ?? PAYEE_CONFIG.payeeName);
    parts.push(`pa=${encodeVpa(vpa, flags.rawAt)}`);
    parts.push(`pn=${encodeUpiParam(name)}`);
    presentKeys.add('pa');
    presentKeys.add('pn');

    if (flags.keepAid && officialPayload) {
      const aidEntry = parseRawUpiPayload(officialPayload).find((e) => e.key === 'aid');
      if (aidEntry) {
        parts.push(`aid=${aidEntry.rawValue}`);
        presentKeys.add('aid');
      }
    }
  }

  // Legacy V4 placed cu before am; official-cloned variants append am after official params then cu
  const isLegacyCuBeforeAm = !flags.useOfficialBase && !flags.rawAt;

  if (isLegacyCuBeforeAm && flags.includeCu && !presentKeys.has('cu')) {
    parts.push(`cu=${encodeUpiParam(currency)}`);
    presentKeys.add('cu');
  }

  if (flags.includeAmount && options.amount !== undefined && String(options.amount).trim() !== '') {
    const formattedAmount = validateAmount(options.amount);
    parts.push(`am=${formattedAmount}`);
    presentKeys.add('am');
  }

  if (!isLegacyCuBeforeAm && flags.includeCu && !presentKeys.has('cu')) {
    parts.push(`cu=${encodeUpiParam(currency)}`);
    presentKeys.add('cu');
  }

  if (flags.includeNote) {
    const rawNote = options.note !== undefined ? options.note : (PAYEE_CONFIG.defaultNote ?? '');
    const validatedNote = validateNote(rawNote);
    if (validatedNote) {
      parts.push(`tn=${encodeUpiParam(validatedNote)}`);
      presentKeys.add('tn');
    }
  }

  if (effectiveMode === 'merchant' && effectiveMc) {
    if (!presentKeys.has('tr')) {
      const trVal = options.tr?.trim() || generateClientTr();
      parts.push(`tr=${encodeUpiParam(trVal)}`);
      presentKeys.add('tr');
    }
    if (!presentKeys.has('mc')) {
      parts.push(`mc=${encodeUpiParam(effectiveMc)}`);
      presentKeys.add('mc');
    }
  }

  return `upi://pay?${parts.join('&')}`;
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
 * Builds an Android `intent://pay?<query>#Intent;scheme=upi;package=<pkg>;end` URI
 * targeting a specific UPI app package.
 */
export function buildAndroidIntentUri(
  packageName: string,
  variant: VariantId | UpiVariantFlags = DEFAULT_VARIANT,
  options: BuildUpiUriOptions = {}
): string {
  const universalUri = buildUpiUri(variant, options);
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
  variant: VariantId | UpiVariantFlags = DEFAULT_VARIANT,
  options: BuildUpiUriOptions = {}
): string {
  const app = SUPPORTED_UPI_APPS.find((item) => item.id === appId);
  if (!app) {
    return buildUpiUri(variant, options);
  }

  const universalUri = buildUpiUri(variant, options);
  const queryString = universalUri.replace(/^upi:\/\/pay\?/, '');

  if (platform === 'android') {
    return `intent://pay?${queryString}#Intent;scheme=upi;package=${app.androidPackage};end`;
  }

  if (platform === 'ios' && app.iosSchemeBase) {
    return `${app.iosSchemeBase}?${queryString}`;
  }

  return universalUri;
}
