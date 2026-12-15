# Testing Protocol — Diagnosing UPI Risk Declines

This document defines the structured testing matrix used to isolate whether a UPI decline (`"Payment to this receiver was declined… due to risk on the network"`) is caused by the **URI/link pattern** or by the **payer/payee account pair**.

---

## Pre-Test Rules (CRITICAL)

1. **Wait between failures:** Wait **several hours** (ideally 4–24 hours) after the last risk decline before running this matrix.
2. **Do NOT loop retries:** Repeatedly tapping pay after a decline raises the payer account's velocity/risk score in NPCI and PSP systems and will invalidate the test.
3. **Test at ₹10 (not ₹1):** Avoid ₹1 test amounts; ₹1 transfers are frequently flagged as automated/spam probes by PSP anti-fraud filters. Use **₹10** for every step below.
4. **Use the same payer account** for Steps 1–4 before introducing a second payer in Step 5.

---

## Test Matrix (₹10 per step)

| Step | Method | Amount Pre-filled? | What It Tests | Expected Record |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Scan the static QR image** (`public/payee-qr-reference.jpg`) from the UPI app's scanner/gallery | No (enter `10` in app) | Baseline PSP-issued static P2P QR trust | Pass / Decline + exact message |
| **2** | **Pay the UPI ID manually** (`pa` copied via Path C, pasted in UPI app's *Pay UPI ID / Contact*) | No (enter `10` in app) | Baseline P2P VPA-to-VPA trust without any link/QR | Pass / Decline + exact message |
| **3** | **App link without `am`** (Path A default: *"Open my UPI app"*) | No (`am` omitted) | Universal `upi://pay` deep-link invocation without pre-filled amount | Pass / Decline + exact message |
| **4** | **App link with `am`** (Enable *"Pre-fill the amount"* toggle, or use `?debug=1`) | Yes (`am=10.00`) | Whether pre-filling `am` on an unsigned personal VPA triggers risk decline | Pass / Decline + exact message |
| **5** | **Second payer account at a different bank** — repeat Steps 1–4 | Same as 1–4 | Isolates whether the first payer's bank/account is risk-flagged | Pass / Decline per step |

---

## Optional `?debug=1` Variant Logging

Append `?debug=1` to the app URL (e.g. `https://<host>/?debug=1`) to:
- Inspect the exact built URI and parameter presence (`pa`, `pn`, `am`, `cu`, `tn`, `tr`, `mc`).
- Toggle `[no am | am] × [no tn | tn] × [universal upi:// | Android package intent]` without modifying code.
- Record each step's outcome (`works`, `declined`, `other`) with notes, copy the diagnostic report, or download results as JSON.

---

## Interpreting Results

- **If Step (1) or Step (2) fails:**
  - **Diagnosis:** The **payer account, payee account, or payer–payee pair is risk-flagged** by the bank/PSP network.
  - **Action:** This is **not a code issue**. Code cannot override a bank/PSP risk block. Contact the payer's bank or PSP support, or wait for the cool-down period.

- **If Steps (1)–(3) pass and Step (4) fails:**
  - **Diagnosis:** **Pre-filling `am` in an unsigned deep link** is the risk trigger in that UPI app.
  - **Action:** Keep the *"Pre-fill the amount"* toggle **OFF** by default (Path A without `am`, Path B static QR, Path C manual VPA).

- **If Step (5) passes where the first payer fails (on identical steps):**
  - **Diagnosis:** The **first payer's account/bank** is specifically flagged or rate-limited.
  - **Action:** Advise the payer to wait or contact their bank; do not keep retrying from the flagged account.
