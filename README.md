# UPI Lite

A lightweight, zero-backend, client-side UPI deep-link and QR code web app built with Vite 8, React 19, TypeScript 6, and Tailwind CSS 4.

- **On Mobile (Android / iOS):**
  - Pick a preset amount (`QUICK_AMOUNTS`) or enter a custom amount (`allowCustomAmount` configurable in `src/config/payee.ts`).
  - Tapping **Pay ₹X with UPI** opens a standards-compliant `upi://pay` deep link **with `am` pre-filled by default** (plus a secondary **Pick a specific app** section using Android `intent://` package URIs and iOS best-effort fallbacks).
  - After tapping Pay, **"Did the payment go through?"** lets the payer confirm payment (with optional 12-digit UTR and receipt message copy) or open a **5-step automatic fallback ladder** (wait before retrying, open amount-less `upi://pay`, scan/save static QR, copy UPI ID, or try another app/bank).
- **On Desktop / PC:**
  - Renders a live QR code (`qrcode.react`) encoding the same link as mobile (**with `am` by default**), a **"Without amount"** toggle, and a **Static QR Image** tab (`public/payee-qr-reference.jpg`).

> **Important:** This app has no backend, no payment gateway, and no secrets. UPI apps and banks independently decide whether to accept pre-filled amounts or lock the amount field.

---

## Configured Payee Details

Configured in [`src/config/payee.ts`](src/config/payee.ts) (the only file you need to edit when switching payee):

| Field | Value |
| :--- | :--- |
| **Mode** | `personal` |
| **Payee Name (`pn`)** | `Mohana Krishnan G` |
| **UPI ID (`pa`)** | `mohankrishnang29@okhdfcbank` |
| **Bank / App** | `HDFC Bank` (`Google Pay`) |
| **Currency (`cu`)** | `INR` |
| **Custom Amount / Range** | `allowCustomAmount: true`, `minAmount: 0.01`, `maxAmount: 100000` |

To configure a registered merchant VPA (no gateway required), see [`docs/MERCHANT_VPA.md`](docs/MERCHANT_VPA.md).

---

## Commands

```bash
pnpm install     # Install dependencies
pnpm dev         # Start local dev server (http://localhost:3000)
pnpm lint        # Run oxlint
pnpm test        # Run Vitest unit tests
pnpm build       # Type-check and build production bundle to dist/
pnpm preview     # Preview production build
```

---

## Diagnostics & Testing

- **Debug Panel:** Append `?debug=1` to the URL to inspect the exact built URI, parameter checklist (`pa`, `pn`, `am`, `cu`, `tn`, `tr`, `mc`), User-Agent, variant switcher (`[with am | without am] × [universal | intent per package]`), and a session-only result recorder with diagnostic report copy and JSON export.
- **Risk-Decline Testing Matrix:** See [`TESTING.md`](TESTING.md) for the 5-step matrix to isolate pre-fill blocks from payer/bank risk flags.

---

## Deployment

Since the app is 100% static, run `pnpm build` and deploy `dist/` to Vercel, Netlify, or Render Static Site. Keep `dist/` out of version control.
