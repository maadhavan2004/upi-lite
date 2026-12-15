# AGENTS.md — UPI Lite

## Project Purpose
**UPI Lite** is a zero-backend, client-side static web application (Vite 8 + React 19 + TypeScript 6 + Tailwind CSS 4) that builds standard `upi://pay` deep links with a pre-filled amount (`am`) for mobile devices and renders a scannable UPI QR code on desktop browsers. When a pre-filled personal-VPA payment is declined by a UPI app or bank, it provides a stepped, actionable fallback ladder and supports a registered merchant VPA mode without any payment gateway or backend.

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
├── TESTING.md                 # Manual Android/iOS & multi-payer risk testing matrix
├── README.md                  # Project overview & setup
├── docs/
│   └── MERCHANT_VPA.md        # Guide for obtaining & configuring a real merchant VPA
├── index.html                 # Entry HTML
├── public/
│   └── payee-qr-reference.jpg # Static GPay-issued QR image for the configured VPA
├── src/
│   ├── App.tsx                # Top-level state, device routing, and ?debug=1 gate
│   ├── main.tsx               # React entry point
│   ├── index.css              # Tailwind CSS 4 entry & base styles
│   ├── config/
│   │   └── payee.ts           # Single file to edit when switching payee & amount limits
│   ├── types/
│   │   └── payment.ts         # TypeScript interfaces for payee & URI options
│   ├── utils/
│   │   ├── upiBuilder.ts      # Validated `upi://pay` & Android intent URI builder (`buildUpiUri`)
│   │   ├── upiBuilder.test.ts # Vitest unit tests for URI construction & validation
│   │   └── deviceDetect.ts    # Client-side OS / mobile / desktop heuristics
│   └── components/
│       ├── AmountInput.tsx            # Preset chips + optional custom numeric amount & note
│       ├── DebugPanel.tsx             # Diagnostic overlay (rendered only when ?debug=1)
│       ├── DesktopQrPlaceholder.tsx   # Desktop QR (with `am` by default, "Without amount" toggle)
│       ├── DeviceModeToggle.tsx       # Auto / Mobile / Desktop view toggle
│       ├── MobilePayDialog.tsx        # Primary pre-filled "Pay ₹X with UPI" + app picker
│       ├── PayeeHeader.tsx            # Payee avatar, name, copyable VPA, honest mode copy
│       ├── PayeeInfoModal.tsx         # Modal inspecting PAYEE_CONFIG & active URI
│       ├── PaymentOutcomeFeedback.tsx # "Did the payment go through?" + stepped fallback ladder
│       └── UpiBrandIcons.tsx          # Inline SVG icons for UPI apps
└── vite.config.ts
```

## Coding Conventions
- **TypeScript strict:** Strict mode enabled (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`). **Never use `any`.**
- **Components:** Functional React components only, with explicit typed props.
- **Styling:** Tailwind CSS 4 utility classes only (no ad-hoc CSS-in-JS or external UI libraries).
- **Formatting / Linting:** Must pass `oxlint` with 0 errors and 0 warnings (`react/only-export-components` enabled).

## HARD RULES
1. **Never invent or hardcode `mc`, `sign`, `orgid` or `url`.** Emit `mc` *only* if `PAYEE_CONFIG.merchantCode` is set to a real code registered for the payee's VPA; it must match exactly.
2. **Never claim "verified", "NPCI verified", "merchant", "direct NPCI routing", "zero gateway fees" or "amount locked" in UI copy** unless true for the configured payee.
3. **Never show success UI or confetti until the user explicitly confirms they paid;** a browser cannot know the UPI result.
4. **No backend, no gateway SDKs, no secrets in client code.** Only `src/config/payee.ts` changes when switching payee. Keep `dist/` out of version control.
5. **Do not loop retries while testing;** repeated declines raise the payer's risk score.

## Known Issue Summary (PSP / UPI Risk Decline)
When tested on Android, payments with a pre-filled amount were declined in both **PhonePe** and **Google Pay** with:
> *"Payment to this receiver was declined… due to risk on the network."*

This reproduced across two different payees while the payee name resolved correctly in-app, proving the URI parses cleanly and that this is a **PSP/UPI network risk decline**, not a code crash. Because it reproduces across two apps and two payees, the cause is shared: the payer's account/bank risk scoring and/or unsigned personal-VPA intent links with pre-filled `am`. **Code cannot override a PSP/bank risk decision** — whether the UPI app locks `am` or accepts a pre-filled personal-VPA link is decided by the UPI app and UPI network. This app keeps pre-fill enabled by default, makes URIs strictly standards-compliant, supports merchant VPAs when available, and gives the payer an automatic stepped fallback ladder on decline.

## Testing Protocol (Summary — see `TESTING.md`)
Run from the same payer account at **₹10** (never ₹1), hours after the last failure:
1. Link with `am`.
2. Link without `am`.
3. Scan the static QR image (`public/payee-qr-reference.jpg`).
4. Pay the UPI ID (`pa`) typed manually.
5. Repeat 1–4 from a second payer account at a different bank.

## Definition of Done
- `pnpm lint` passes with 0 errors and 0 warnings.
- `pnpm test` passes all unit tests.
- `pnpm build` succeeds cleanly.
- No browser console errors at runtime (note: `console.error` is only expected intentionally if `mode === 'merchant'` is misconfigured without `merchantCode`).
- UI verified cleanly at **375px** mobile width with no horizontal overflow.
