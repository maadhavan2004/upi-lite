// src/types/payment.ts

export type PayeeMode = 'personal' | 'merchant';

export type VariantId = 'V0' | 'V1' | 'V2' | 'V3' | 'V4' | 'V5';

export interface UpiVariantFlags {
  id: VariantId;
  name: string;
  description: string;
  useOfficialBase: boolean; // Start from PAYEE_CONFIG.qrPayload
  rawAt: boolean;           // Leave '@' unencoded in pa
  keepAid: boolean;         // Preserve official QR 'aid' parameter
  includeCu: boolean;       // Append cu=INR
  includeAmount: boolean;   // Append am=<x.xx>
  includeNote: boolean;     // Append tn=<encoded>
}

export interface PayeeConfig {
  mode: PayeeMode;           // 'personal' (default) | 'merchant'
  vpa: string;               // e.g., "mohankrishnang29@okhdfcbank"
  payeeName: string;         // e.g., "Mohana Krishnan G" (must match bank/PSP record)
  qrPayload?: string;        // Exact decoded string from the payee's official static UPI QR
  merchantCode?: string;     // Optional registered 4-digit MCC (only for real merchant VPAs)
  currency: 'INR';           // Enforced per NPCI spec
  defaultNote?: string;      // Optional transaction note (tn)
  bankName?: string;         // e.g., "HDFC Bank"
  provider?: string;         // e.g., "Google Pay"
  profileImage?: string;     // Optional static QR / reference image path
  allowCustomAmount: boolean;// Default true; when false, only QUICK_AMOUNTS presets are selectable
  minAmount: number;         // Minimum allowed amount in INR
  maxAmount: number;         // Maximum allowed amount in INR
}

export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'bhim';

export type TargetPlatform = 'android' | 'ios' | 'desktop';

export interface UpiAppOption {
  id: UpiAppId;
  name: string;
  androidPackage: string;
  iosSchemeBase?: string;
  color: string;
  textColor: string;
  iconBg: string;
  accentBorder: string;
  description: string;
}
