# Testing Protocol — Diagnosing UPI Risk Declines

This document defines the structured testing matrix used to isolate whether a UPI decline (`"Payment to this receiver was declined… due to risk on the network"`) is caused by the **pre-filled `am` parameter** on a personal VPA or by the **payer/payee account pair**.

---

## Pre-Test Rules (CRITICAL)

1. **Wait between failures:** Wait **several hours** (ideally 4–24 hours) after the last risk decline before running this matrix.
2. **Do NOT loop retries:** Repeated declines in a short time raise the payer account's risk score in NPCI and PSP systems.
3. **Test at ₹10 (not ₹1):** Avoid ₹1 probe amounts; ₹1 transfers are often flagged by PSP anti-fraud filters. Run every step below at **₹10**.
4. **Use the same payer account** for Steps 1–4 before testing a second payer account in Step 5.

---

## Test Matrix (₹10 per step)

| Step | Method | Amount Pre-filled? | What It Tests | Expected Record |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Link with `am`** (Primary `"Pay ₹10.00 with UPI"` button, or `?debug=1` → `with am`) | Yes (`am=10.00`) | Pre-filled `upi://pay` intent to this VPA | Pass / Decline + exact message |
| **2** | **Link without `am`** (Fallback Step 2 `"Open my UPI app without an amount"`, or `?debug=1` → `without am`) | No (`am` omitted) | Universal `upi://pay` deep link without pre-filled amount | Pass / Decline + exact message |
| **3** | **Scan the static QR image** (`public/payee-qr-reference.jpg` via Fallback Step 3 / Desktop tab) | No (enter `10` in app) | Baseline PSP-issued static QR trust | Pass / Decline + exact message |
| **4** | **Pay the UPI ID typed manually** (Copy `pa` via Fallback Step 4, paste/type in UPI app) | No (enter `10` in app) | Baseline VPA-to-VPA transfer without any link or QR | Pass / Decline + exact message |
| **5** | **Repeat Steps 1–4 from a second payer account at a different bank** | Same as 1–4 | Isolates whether the first payer's account/bank is risk-flagged | Pass / Decline per step |

---

## Using `?debug=1` During Testing

Append `?debug=1` to the URL (e.g. `https://<host>/?debug=1`) to:
- Inspect the exact built URI and parameter checklist (`pa`, `pn`, `am`, `cu`, `tn`, `tr`, `mc`).
- Switch `[with am | without am] × [universal | intent per package]` live without modifying code.
- Record each step's result (`works`, `declined`, `other`) with a note, copy the diagnostic report, or download results as JSON.

---

## Interpreting Results

- **If Step (3) or Step (4) fails:**
  - **Diagnosis:** The **payer account, payee account, or payer–payee pair is risk-flagged** by the bank/PSP network.
  - **Action:** This is **not a code issue**. Contact the payer's bank or PSP support, or wait for the cool-down period.

- **If Steps (2)–(4) pass and Step (1) fails:**
  - **Diagnosis:** **Pre-filled links (`am`) to this personal VPA are being blocked** by the UPI app or network.
  - **Action:** Keep using the stepped fallback ladder (amount-less link / static QR / manual VPA) for personal mode, or move to a registered **merchant VPA** as documented in [`docs/MERCHANT_VPA.md`](docs/MERCHANT_VPA.md).

- **If Step (5) passes where the first payer fails (on identical steps):**
  - **Diagnosis:** The **first payer's account/bank** is specifically flagged.
  - **Action:** Advise the first payer to wait or contact their bank; do not keep retrying from the flagged account.
