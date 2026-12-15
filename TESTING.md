# Testing Protocol — Variant Lab & Risk Isolation

Follow this exact protocol on a physical phone to determine whether a decline is caused by the **link format (`V0`–`V4`)** or by a **payer/bank risk flag**.

---

## Pre-Test Rules (CRITICAL)

1. **Use a different payer account:** Use a payer account that is **NOT** the payee's own account.
2. **Wait after declines:** Wait **at least a few hours** after the last decline before testing.
3. **Rate limit your tests:** Run **at most ~3 attempts per hour**. Repeated declines raise the payer's risk score.
4. **Use ₹10 (never ₹1):** Always test at **₹10**; ₹1 probe transfers are commonly blocked by anti-fraud filters.

---

## Exact Test Order (at ₹10)

Open `https://<your-domain>/?debug=1&v=V1` (or `?lab=1`) to run Steps 3–7 cleanly and record outcomes in the **Variant Lab**:

1. **Scan the static QR image directly** (`public/payee-qr-reference.jpg`) inside your UPI app (enter `10` in app).
2. **Pay the UPI ID typed manually** (`mohankrishnang29@okhdfcbank`) inside your UPI app (enter `10` in app).
3. **Lab `V0`** (`official, no amount` — exact official QR payload without `am` or `cu`).
4. **Lab `V1`** (`official + am` — exact official QR payload + `&am=10.00`).
5. **Lab `V2`** (`official + am + cu` — exact official QR payload + `&am=10.00&cu=INR`).
6. **Lab `V3`** (`no aid + am + cu, raw @` — rebuilt without `aid`, raw `@` preserved).
7. **Lab `V4`** (`legacy` — old `%40`-encoded `pa` with `cu=INR` and `am=10.00`).

Then **repeat from a second payer account at a different bank** to rule out the first payer account.

---

## Interpreting Results

- **If (1) or (2) fails:**
  - The **payer account, payee account, or payer–payee pair is risk-flagged** by the bank/PSP.
  - Contact the bank or PSP; **no code change will fix it**.

- **If (1)–(3) pass and `V1` / `V2` / `V3` pass while `V4` fails:**
  - The **link format** (`%40` encoding / missing `aid` / missing official payload structure) was the cause.
  - Set `DEFAULT_VARIANT` in [`src/config/payee.ts`](src/config/payee.ts) to the passing variant.

- **If all pre-filled variants (`V1`–`V4`) fail while (1)–(3) pass:**
  - Pre-filled intent links to this **personal VPA** are being blocked by the UPI app/network.
  - Keep using the fallback ladder for personal mode, or move to a registered **merchant VPA** per [`docs/MERCHANT_VPA.md`](docs/MERCHANT_VPA.md).

- **If the second payer passes where the first payer fails:**
  - The **first payer's account/bank** is flagged (likely from velocity or earlier declines).
