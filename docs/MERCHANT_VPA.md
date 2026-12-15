# Merchant VPA Readiness Guide (No Payment Gateway Required)

This guide explains how to obtain and configure a registered **UPI Merchant VPA** if you want to transition **UPI Lite** from a personal (P2P) UPI ID to a merchant (P2M) UPI ID—without integrating any payment gateway or backend server.

> **Important:** Obtaining a merchant VPA or configuring `mc` does **not** guarantee payment approval. Banks and PSP apps always apply their own independent risk checks.

---

## 1. Obtaining a Merchant VPA Without a Payment Gateway

You do **not** need a payment aggregator (like Razorpay or Cashfree) to receive UPI payments as a merchant. You can apply for a merchant VPA directly through a bank or a PSP's business app:

- **Google Pay for Business**
- **PhonePe Business**
- **Paytm for Business**
- **Your bank's official merchant / BharatQR / UPI QR onboarding**

When onboarded as a merchant through one of these apps or banks, you are issued:
1. A merchant VPA (`pa`).
2. A registered **Merchant Category Code (`mc`)**—a 4-digit code (e.g., `5411`, `5999`, etc.) assigned by your bank/PSP based on your business category.
3. A **static merchant QR code** tied to your business account.

---

## 2. Rules for `mc` and `pn`

1. **Exact `mc` Match Only:**
   - Never guess, copy from online examples, or hardcode a synthetic `mc`.
   - Set `merchantCode` in `src/config/payee.ts` **only** to the exact 4-digit MCC assigned to your VPA by your bank or PSP.
   - Sending a mismatched or unverified `mc` on a personal VPA is a known risk signal and can trigger declines.

2. **Exact Business Name (`pn`):**
   - `payeeName` (`pn`) in `src/config/payee.ts` **must match the registered business name** on file with your bank/PSP.
   - Mismatches between `pn` and the bank-resolved account/business name can confuse payers or raise risk flags.

---

## 3. How to Configure `src/config/payee.ts`

`src/config/payee.ts` is the **only** file you need to edit when switching payees or switching to merchant mode:

```ts
export const PAYEE_CONFIG: PayeeConfig = {
  mode: 'merchant', // 'personal' | 'merchant'
  vpa: 'yourbusiness@okicici', // Registered merchant VPA
  payeeName: 'Your Registered Business Name', // Must match bank/PSP record
  merchantCode: '5411', // Exact 4-digit MCC issued by your bank/PSP
  currency: 'INR',
  defaultNote: 'Order Payment',
  bankName: 'ICICI Bank',
  provider: 'Google Pay for Business',
  profileImage: '/payee-qr-reference.jpg', // Replace with your static merchant QR image
};
```

### Fallback Safety
If `mode` is set to `'merchant'` but `merchantCode` is omitted or empty, the application logs a `console.error` and automatically falls back to `'personal'` behaviour (omitting `mc` from generated URIs).

---

## 4. Lowest-Risk Setup Recommendation

Even with a registered merchant VPA, **unsigned intent links with pre-filled amounts (`am`)** can still be treated more strictly by some PSP apps than QR scans.

- **Lowest-risk setup:** Display your **static merchant QR** (issued by your bank/PSP's business app) and ask the payer to **enter the amount inside their UPI app**.
- Keep the **"Pre-fill the amount"** toggle **OFF** by default so payers use either an amount-less intent, the static QR image, or manual VPA entry.
