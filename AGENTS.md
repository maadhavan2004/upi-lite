# AGENTS.md — UPI Lite

## Project Purpose
**UPI Lite** is a zero-backend, client-side static web application (Vite 8 + React 19 + TypeScript 6 + Tailwind CSS 4) that clones the payee's official static UPI QR payload (`qrPayload`), appends the preset/entered amount (`am`), and provides an on-device **Variant Lab** (`?debug=1` / `?lab=1`) plus an actionable fallback ladder when a pre-filled personal-VPA payment is declined.

## Tech Stack & Exact Commands
- **Runtime / Bundler:** Vite 8 (`vite`), React 19, TypeScript 6 (`~6.0.2`), Tailwind CSS 4 (`@tailwindcss/vite`), `qrcode.react`, `lucide-react`, `canvas-confetti`
- **Package Manager:** `pnpm`
- **Linter:** `oxlint`
- **Tests:** `vitest` (`@vitest/ui`)

Commands (verified against `package.json`):
- `pnpm install` — Install dependencies
- `pnpm dev` — Start Vite dev server (`http://localhost:3000`, `host: true`)
- `pnpm build` — Type-check and build production bundle (`tsc -b && vite build` → `dist/`)
- `pnpm lint` — Run `oxlint`
- `pnpm test` — Run Vitest unit tests (`vitest run`)
- `pnpm test:ui` — Run Vitest UI (`vitest --ui`)
- `pnpm preview` — Preview production build

## Directory Map
```text
.
├── AGENTS.md                  # Agent rules, stack, and workflow
├── TESTING.md                 # Manual Android/iOS & multi-payer V0–V4 testing matrix
├── README.md                  # Project overview & setup
├── docs/
│   └── MERCHANT_VPA.md        # Guide for obtaining & configuring a real merchant VPA
├── index.html                 # Entry HTML
├── public/
│   └── payee-qr-reference.jpg # Static GPay-issued QR image for the configured VPA
├── src/
│   ├── App.tsx                # Top-level state, device routing, ?v= & ?debug=1/?lab=1 gates
│   ├── main.tsx               # React entry point
│   ├── index.css              # Tailwind CSS 4 entry & base styles
│   ├── vite-env.d.ts          # Vite client & build-id global types
│   ├── config/
│   │   └── payee.ts           # Single file to edit when switching payee & DEFAULT_VARIANT
│   ├── types/
│   │   └── payment.ts         # TypeScript interfaces for payee, variants & URI flags
│   ├── utils/
│   │   ├── upiBuilder.ts      # Official-QR-cloning UPI URI builder (`buildUpiUri`, V0–V5)
│   │   ├── upiBuilder.test.ts # Vitest unit tests for cloning, variants & validation
│   │   └── deviceDetect.ts    # Client-side OS / mobile / desktop heuristics
│   └── components/
│       ├── AmountInput.tsx            # Preset chips + custom numeric amount & note
│       ├── DesktopQrPlaceholder.tsx   # Desktop QR (default variant + "Without amount" toggle)
│       ├── DeviceModeToggle.tsx       # Auto / Mobile / Desktop view toggle
│       ├── LabPanel.tsx               # Variant Lab (V0–V5 diff, openers, recorder, build id)
│       ├── MobilePayDialog.tsx        # Primary pre-filled "Pay ₹X with UPI" + app picker
│       ├── PayeeHeader.tsx            # Payee avatar, name, copyable VPA, honest mode copy
│       ├── PayeeInfoModal.tsx         # Modal inspecting PAYEE_CONFIG & active URI
│       ├── PaymentOutcomeFeedback.tsx # "Did the payment go through?" + 5-step fallback ladder
│       └── UpiBrandIcons.tsx          # Inline SVG icons for UPI apps
└── vite.config.ts
```

## Coding Conventions
- **TypeScript strict:** Strict mode enabled (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`). **Never use `any`.**
- **Components:** Functional React components only, with explicit typed props.
- **Styling:** Tailwind CSS 4 utility classes only (no ad-hoc CSS-in-JS or external UI libraries).
- **Formatting / Linting:** Must pass `oxlint` with 0 errors and 0 warnings (`react/only-export-components` enabled).

## HARD RULES
1. **Never invent or hardcode `mc`, `tr` signatures, `sign`, `orgid`, `url` or `aid`.** Only reuse parameters that appear verbatim in the payee's own official QR payload, stored in `PAYEE_CONFIG.qrPayload`. Emit `mc` *only* if `PAYEE_CONFIG.merchantCode` is set to a real code registered for the payee's VPA.
2. **Never claim "verified", "NPCI verified", "merchant", "direct NPCI routing", "zero gateway fees" or "amount locked" in UI copy** unless true for the configured payee.
3. **Never show success UI or confetti until the user explicitly confirms they paid.**
4. **No backend, no gateway SDKs, no secrets, no network calls.** Only `src/config/payee.ts` changes when switching payee. Keep `dist/` out of version control.
5. **Do not auto-retry payments;** repeated declines raise the payer's risk score.

## Known Issue Summary (Official QR Cloning & Risk/Limit Declines)
On Android, payments started from this site with a pre-filled amount were declined in both **PhonePe** (*"declined due to risk on the network"*) and **Google Pay** (*"your money has not been debited, you have exceeded the bank limit for this payment"* even at ₹1). At ₹1 this is not a literal limit: UPI raw response codes for per-transaction limit, daily limit, and risk/velocity are surfaced with limit-style wording. The payee name resolved in-app, proving the URI parsed cleanly.

Decoding the static Google Pay QR (`public/payee-qr-reference.jpg`) revealed the official payload:
`upi://pay?pa=mohankrishnang29@okhdfcbank&pn=Mohana%20Krishnan%20G&aid=uGICAgIDf0qrALA`

Our previous generated link differed in three ways:
1. `pa` had `%40` instead of a raw `@`.
2. The Google-issued `aid` token was missing.
3. `cu=INR` and `am=...` were added alongside the encoded `pa`.

**No backend or code logic can override a UPI/bank risk decision.** The app preserves the existing preset-first UI, clones the official QR payload with `am` (`DEFAULT_VARIANT = V1`, overrideable via `?v=V0..V5`), provides an on-device Variant Lab (`?debug=1` or `?lab=1`), and falls back cleanly on decline.

## Testing Protocol (Summary — see `TESTING.md`)
Use a payer account that is **NOT** the payee's own, at **₹10** (never ₹1), hours after the last decline, max ~3 attempts/hour:
1. Scan the static QR image directly.
2. Pay the UPI ID typed manually.
3. Lab `V0` (official payload, no `am`).
4. Lab `V1` (official payload + `am`).
5. Lab `V2` (official payload + `am` + `cu=INR`).
6. Lab `V3` (no `aid` + `am` + `cu=INR`, raw `@`).
7. Lab `V4` (legacy `%40` form).
Repeat from a second payer at a different bank to rule out the first payer's account.

## Definition of Done
- `pnpm lint` passes with 0 errors and 0 warnings.
- `pnpm test` passes all unit tests.
- `pnpm build` succeeds cleanly.
- No browser console errors at runtime (note: `console.error` is only expected intentionally if `mode === 'merchant'` is misconfigured without `merchantCode`).
- UI verified cleanly at **375px** mobile width with no horizontal overflow.
