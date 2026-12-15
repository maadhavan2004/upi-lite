// src/config/payee.ts
import type { PayeeConfig, VariantId } from '../types/payment';

/**
 * Payee Configuration — this is the ONLY file to edit when switching payee.
 *
 * How to obtain `qrPayload` for another payee:
 * 1. Ask the payee for their official static QR image issued by Google Pay, PhonePe, Paytm, or their bank.
 * 2. Decode that QR image with any QR scanner app or decoder.
 * 3. Paste the exact decoded `upi://pay?...` string below without altering parameter encoding or order.
 *
 * Current payload decoded from public/payee-qr-reference.jpg:
 * upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA
 */
export const PAYEE_CONFIG: PayeeConfig = {
  mode: 'personal',
  vpa: 'mohankrishnang29@okhdfcbank',
  payeeName: 'Mohana Krishnan G',
  qrPayload: 'upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA',
  currency: 'INR',
  defaultNote: 'UPI Payment',
  bankName: 'HDFC Bank',
  provider: 'Google Pay',
  profileImage: '/payee-qr-reference.jpg',
  allowCustomAmount: true,
  minAmount: 0.01,
  maxAmount: 100000,
};

/**
 * Default UPI link variant used by Pay buttons and Desktop QR (can be overridden via ?v=V0..V5).
 */
export const DEFAULT_VARIANT: VariantId = 'V1';

/**
 * Preset quick amounts (in INR) for one-tap selection.
 */
export const QUICK_AMOUNTS: number[] = [10, 50, 100, 200, 500, 1000];
