// src/config/payee.ts
import type { PayeeConfig } from '../types/payment';

/**
 * Payee Configuration — this is the ONLY file to edit when switching payee.
 *
 * Extracted from the static QR card in public/payee-qr-reference.jpg:
 * - Payee: Mohana Krishnan G
 * - UPI ID: mohankrishnang29@okhdfcbank
 * - Bank / App: HDFC Bank (Google Pay handle)
 *
 * Keep `mode: 'personal'` and omit `merchantCode` for personal UPI IDs.
 * See docs/MERCHANT_VPA.md before switching to `mode: 'merchant'`.
 */
export const PAYEE_CONFIG: PayeeConfig = {
  mode: 'personal',
  vpa: 'mohankrishnang29@okhdfcbank',
  payeeName: 'Mohana Krishnan G',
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
 * Preset quick amounts (in INR) for one-tap selection.
 */
export const QUICK_AMOUNTS: number[] = [10, 50, 100, 200, 500, 1000];
