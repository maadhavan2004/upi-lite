# UPI Lite

A lightweight, zero-backend, client-side UPI deep-link and QR code web app built with Vite 8, React 19, TypeScript 6, and Tailwind CSS 4.

- **On Mobile (Android / iOS):** Offers three low-friction payment paths:
  1. **Open my UPI app** — launches an amount-less `upi://pay` link by default so you enter the amount inside your UPI app (with an optional pre-fill toggle, off by default).
  2. **Scan / save QR** — displays the static Google Pay-issued QR image (`public/payee-qr-reference.jpg`) with a Save image button so you can scan from your app's gallery.
  3. **Copy UPI ID** — one-tap copy of the payee VPA with clear instructions to verify the payee name in your app.
- **On Desktop / PC:** Renders an amount-less QR code (`qrcode.react`) by default, an optional pre-fill toggle (off by default), and a tab for the static QR image.

> **Important:** This app does not integrate any payment gateway or backend, and it cannot verify whether a payment succeeded. UPI apps and banks independently evaluate risk on every transaction.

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

- **Debug Panel:** Append `?debug=1` to the URL to inspect the exact built URI, parameter checklist (`pa`, `pn`, `am`, `cu`, `tn`, `tr`, `mc`), User-Agent, live variant toggles (`[no am | am] × [no tn | tn] × [universal upi:// | Android package intent]`), and a session-only result recorder with JSON/text export.
- **Risk-Decline Testing Matrix:** See [`TESTING.md`](TESTING.md) for the step-by-step protocol to isolate PSP/bank risk declines from URI parameters.

---

## Deployment

Since the app is 100% static (no backend or secrets), build `dist/` with `pnpm build` and deploy to Vercel, Netlify, or Cloudflare Pages. Keep `dist/` out of version control.
