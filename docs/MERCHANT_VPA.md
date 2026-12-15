# Merchant VPA Readiness Guide (No Payment Gateway Required)

This guide explains why a **registered Merchant VPA** is the standards-based path for pre-filled UPI intent links, how to obtain one directly from a bank or PSP without a payment gateway, and how to configure it in **UPI Lite**.

---

## 1. Why Merchant-Registered Payees Matter for Pre-Filled Amounts

When a website opens a `upi://pay?...&am=50.00` deep link to a **personal (P2P)** UPI ID:
- There is no registered Merchant Category Code (`mc`) or merchant onboarding record behind the VPA.
- UPI apps (Google Pay, PhonePe, Paytm, BHIM) and issuing banks independently decide whether to accept pre-filled intent links, make `am` editable, or decline them with a network risk error.

Registering a **merchant (P2M)** VPA with a bank or PSP is the standards-based way to support pre-filled, non-editable amounts in UPI intent flows—because the payee identity, business category (`mc`), and merchant risk profile are verified during onboarding. *(Note: Even for merchant VPAs, individual PSP apps and banks still enforce their own risk policies.)*

---

## 2. Obtaining a Merchant VPA Without a Payment Gateway

You do **not** need a payment gateway or backend server to get a merchant VPA. You can apply directly through a bank or a PSP's business app:
- **PhonePe Business**
- **Google Pay for Business**
- **Paytm for Business**
- **A bank's own merchant QR / UPI business onboarding**

### KYC & Approval Caveats
- Merchant onboarding requires **KYC** (identity/business verification and bank account checks).
- **Approval is not guaranteed** and depends on the bank/PSP's eligibility criteria.

---

## 3. Configuring `src/config/payee.ts` for Merchant Mode

`src/config/payee.ts` is the **only** file you edit when switching payees or enabling merchant mode:

```ts
export const PAYEE_CONFIG: PayeeConfig = {
  mode: 'merchant',
  vpa: 'yourmerchant@okaxis',               // Registered merchant VPA from bank/PSP
  payeeName: 'Your Registered Business Name', // Must match the registered business name EXACTLY
  merchantCode: '5411',                     // Real 4-digit MCC issued for this VPA
  currency: 'INR',
  defaultNote: 'Order Payment',
  bankName: 'Axis Bank',
  provider: 'Google Pay for Business',
  profileImage: '/payee-qr-reference.jpg',  // Update with your static merchant QR image
  allowCustomAmount: true,
  minAmount: 1,
  maxAmount: 100000,
};
```

### Rules & Runtime Behaviour in `'merchant'` Mode
1. **`payeeName` (`pn`) must match the registered business name exactly** so payers see the exact name returned by their UPI app.
2. **`merchantCode` (`mc`) must be the real 4-digit MCC** issued for that specific VPA. Never invent or guess an `mc`.
3. When `mode: 'merchant'` and a valid `merchantCode` is present:
   - `buildUpiUri` **always includes `mc`** and **automatically generates a unique alphanumeric `tr`** (≤ 35 chars) per payment attempt.
4. If `mode: 'merchant'` is set **without** a valid `merchantCode`, `buildUpiUri` logs a `console.error` and automatically falls back to `'personal'` behaviour (omitting `mc` and auto-`tr`).
