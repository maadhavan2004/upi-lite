# UPI Lite

A lightweight, zero-backend, client-side UPI deep-link and QR code web app built with Vite 8, React 19, TypeScript 6, and Tailwind CSS 4.

- **Official QR Payload Cloning:** Clones the payee's decoded static UPI QR (`PAYEE_CONFIG.qrPayload`) byte-for-byte (preserving raw `@` in `pa`, `%20` in `pn`, and `aid`) and appends the selected preset or custom `am` (`DEFAULT_VARIANT = V1`, overrideable via `?v=V0..V5`).
- **On Mobile (Android / iOS):**
  - Pick a preset amount (`QUICK_AMOUNTS`) or type a custom amount (`allowCustomAmount`, `minAmount`, `maxAmount`).
  - Tap **Pay ₹X with UPI** to launch `upi://pay?...`, or expand **Pick a specific app** for Android `intent://` package targeting (and best-effort iOS schemes).
  - After tapping Pay, **"Did the payment go through?"** lets the user confirm payment (optional 12-digit UTR + receipt copy) or open a **5-step fallback ladder** (wait before retrying, open `V0` without amount, save/scan static QR, copy UPI ID, or try another app/bank).
- **On Desktop / PC:**
  - Renders a live QR code (`qrcode.react`) matching the default variant, a **"Without amount"** toggle (`V0`), and a **Static QR Image** tab (`public/payee-qr-reference.jpg`).
- **On-Device Variant Lab (`?debug=1` or `?lab=1`):**
  - Displays all variants (`V0`–`V5`), exact URIs, parameter diffs against the official QR payload, system chooser / Google Pay / PhonePe launch buttons, per-row result recording, diagnostic report copy, JSON export, and injected bundle **Build ID**.

---

## Configured Payee Details

Configured in [`src/config/payee.ts`](src/config/payee.ts) (the only file you need to edit when switching payee):

| Field | Value |
| :--- | :--- |
| **Mode** | `personal` |
| **Payee Name (`pn`)** | `Mohana Krishnan G` |
| **UPI ID (`pa`)** | `mohankrishnang29@okhdfcbank` |
| **Official QR Base (`qrPayload`)** | `upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA` |
| **Default Variant** | `V1` (`official + am`) |
| **Bank / App** | `HDFC Bank` (`Google Pay`) |

To configure a registered merchant VPA (no gateway required), see [`docs/MERCHANT_VPA.md`](docs/MERCHANT_VPA.md). For the on-device testing protocol, see [`TESTING.md`](TESTING.md).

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

## Deployment

Since the app is 100% static (no backend or secrets), run `pnpm build` and deploy `dist/` to Vercel, Netlify, or Render Static Site. Keep `dist/` out of version control.
