# Merchant VPA Readiness Guide (No Payment Gateway Required)

This guide explains why a **merchant-registered payee** is the standards-based way to get reliable pre-filled amounts in UPI intent links, how to request one without a payment gateway, and how to configure `src/config/payee.ts`.

---

## 1. Why Merchant VPAs Are Needed for Reliable Pre-Filled Amounts

When a deep link includes `am=...` for a **personal (P2P)** UPI ID, PSP apps and issuing banks apply stricter risk and velocity checks—and may surface generic *"risk on the network"* or *"exceeded the bank limit"* declines even for tiny amounts like ₹1 or ₹10.

A **merchant-registered (P2M)** payee is the standards-based way to get reliable pre-filled amounts because the business identity, Merchant Category Code (`mc`), and transaction reference (`tr`) follow UPI P2M specifications.

---

## 2. How to Request a Merchant UPI ID Without a Payment Gateway

You do **not** need a payment gateway or backend server. You can request a merchant UPI ID directly from a bank or a PSP's business app:
- **PhonePe Business**
- **Google Pay for Business**
- **Paytm for Business**
- **Your bank's merchant QR / UPI business onboarding**

### KYC & Approval Caveats
- Merchant onboarding requires **KYC** (identity, business, and bank account verification).
- **Approval is not guaranteed** and depends on the bank or PSP's onboarding review.

---

## 3. Configuring `src/config/payee.ts`

`src/config/payee.ts` is the **only** file you need to edit when switching to a merchant VPA:

```ts
export const PAYEE_CONFIG: PayeeConfig = {
  mode: 'merchant',
  vpa: 'yourmerchant@okaxis',                // Registered merchant VPA
  payeeName: 'Exact Registered Business Name', // Must match bank/PSP registered name EXACTLY
  merchantCode: '5411',                      // Exact 4-digit MCC assigned to this VPA
  qrPayload: 'upi://pay?...',                // Decoded static merchant QR payload (optional if rebuilt)
  currency: 'INR',
  defaultNote: 'Order Payment',
  bankName: 'Axis Bank',
  provider: 'Google Pay for Business',
  profileImage: '/payee-qr-reference.jpg',   // Replace with your static merchant QR image
  allowCustomAmount: true,
  minAmount: 1,
  maxAmount: 100000,
};
```

### Key Rules
- **`payeeName` (`pn`) must match the exact registered business name** on file with the bank/PSP.
- **`merchantCode` (`mc`) must match the exact 4-digit MCC** issued for that VPA (never invent or guess an `mc`).
- In `'merchant'` mode with a valid `merchantCode`, `buildUpiUri` automatically includes `mc` and generates a unique alphanumeric `tr` (`<= 35` chars) per attempt.
- If `mode: 'merchant'` is set without a valid `merchantCode`, `buildUpiUri` logs a `console.error` and falls back to `'personal'` behaviour (omitting `mc` and `tr`).
