# AGENTS.md — UPI Lite

## Project Purpose
**UPI Lite** is a zero-backend, client-side static web application that builds standard `upi://pay` deep links for mobile devices and renders a scannable UPI QR code on desktop browsers. It is designed for normal personal-UPI (P2P) flows (or optionally a real, bank-registered merchant VPA) without any payment gateway, backend server, or synthetic merchant parameters.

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
│   │   └── payee.ts           # Single file to edit when switching payee
│   ├── types/
│   │   └── payment.ts         # TypeScript interfaces for payee & URI options
│   ├── utils/
│   │   ├── upiBuilder.ts      # Validated `upi://pay` & Android intent URI builder
│   │   ├── upiBuilder.test.ts # Vitest unit tests for URI construction & validation
│   │   └── deviceDetect.ts    # Client-side OS / mobile / desktop heuristics
│   └── components/
│       ├── AmountInput.tsx    # Numeric amount & optional note input
│       ├── DebugPanel.tsx     # Diagnostic overlay (rendered only when ?debug=1)
│       ├── DesktopQrPlaceholder.tsx # Desktop QR & static QR fallback
│       ├── DeviceModeToggle.tsx     # Auto / Mobile / Desktop view toggle
│       ├── MobilePayDialog.tsx      # 3 trusted mobile payment paths + outcome confirmation
│       ├── PayeeHeader.tsx          # Payee avatar, name, copyable VPA, bank info
│       ├── PayeeInfoModal.tsx       # Modal inspecting PAYEE_CONFIG & active URI
│       └── UpiBrandIcons.tsx        # Inline SVG icons for UPI apps
└── vite.config.ts
```

## Coding Conventions
- **TypeScript strict:** Strict mode enabled (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`). **Never use `any`.**
- **Components:** Functional React components only, with explicit typed props.
- **Styling:** Tailwind CSS 4 utility classes only (no ad-hoc CSS-in-JS or external UI libraries).
- **Formatting / Linting:** Must pass `oxlint` with 0 errors and 0 warnings (`react/only-export-components` enabled).

## HARD RULES
1. **Never invent or hardcode `mc`, `tr` signatures, `sign`, `orgid` or `url`.** Emit `mc` *only* if `PAYEE_CONFIG.merchantCode` is set to a real value registered with the payee's bank/PSP; it must match exactly.
2. **Never claim "verified", "merchant", "NPCI verified", "direct NPCI routing" or "zero gateway fees" in UI copy** unless true for the configured payee.
3. **Never show success UI or confetti until the user explicitly confirms they paid;** a browser cannot know the UPI result.
4. **No backend, no gateway SDKs, no secrets in client code.** Payee config is public.
5. **Only `src/config/payee.ts` changes when switching payee.** Keep `dist/` out of version control.
6. **Do not loop retries while testing;** repeated declines raise the payer's risk score.

## Known Issue Summary (PSP / UPI Risk Decline)
When tested on Android, payments were declined in both **PhonePe** and **Google Pay** with:
> *"Payment to this receiver was declined… due to risk on the network."*

This reproduced across two different payees while the payee name resolved correctly in-app, proving the URI parses cleanly and that this is a **PSP/UPI network risk decline**, not a code crash. Because it reproduces across two apps and two payees, the cause is shared: the payer's account/bank risk scoring and/or the link pattern (an unsigned personal-VPA intent with pre-filled `am`, missing `mc`/`tr`, paired with misleading UI copy claiming "NPCI Verified Merchant"). **Code cannot override a PSP/bank risk decision** — instead, the app must avoid code-side risk triggers (defaulting to amount-less `upi://pay` links, offering static QR and manual VPA copy paths) and make outcomes diagnosable.

## Testing Protocol (Summary — see `TESTING.md`)
Run from the same payer account at **₹10** (never ₹1), hours after any previous decline:
1. Scan the static QR image (`public/payee-qr-reference.jpg`).
2. Pay the UPI ID (`pa`) typed manually in the UPI app.
3. Open the app link **without `am`** (default path A).
4. Open the app link **with `am`** (pre-fill toggle ON or `?debug=1`).
5. Repeat steps 1–4 from a second payer account at a different bank.

## Definition of Done
- `pnpm lint` passes with 0 errors and 0 warnings.
- `pnpm test` passes all unit tests.
- `pnpm build` succeeds cleanly.
- No browser console errors at runtime (note: `console.error` is only expected intentionally if `mode === 'merchant'` is misconfigured without `merchantCode`).
- UI verified cleanly at **375px** mobile width with no horizontal overflow.
