# SetuPay / OFFNET UPI — Architecture

Single source of truth for module boundaries, SQLite schema, transaction FSM rules, and Expo / Android / Google Play constraints.

## 1. Mission & Non-Negotiable Constraints

SetuPay (OFFNET UPI) is an **offline-first UPI accessibility and orchestration layer** for `*99#` (USSD) and UPI 123PAY (IVR) on Android.

- **No payment processing:** The app never processes or settles payments, never fabricates bank balances, and never hardcodes unverified bank compatibility.
- **Zero credential capture:** The app never prompts for, stores, logs, or autofills UPI PINs, OTPs, or banking passwords.
- **Native dialer handoff only:** `*99#` (`tel:*99%23`) and UPI 123PAY IVR are launched using `Linking.openURL(...)` (`ACTION_DIAL`), which opens the native dialer with **zero `CALL_PHONE` permission** and does not attempt to automate interactive `*99#` menus.
- **No `READ_SMS` permission:** To comply with Google Play policy, `READ_SMS` and `RECEIVE_SMS` are intentionally omitted from `app.json` / `AndroidManifest.xml`. SMS confirmation parsing runs in pure TypeScript over user-pasted / clipboard text only.
- **Platform abstraction for Expo Go:** Standard Expo Go cannot inspect dual-SIM slots directly. `SimManager`, `NetworkMonitor`, `UssdLauncher`, and `IvrLauncher` sit behind TypeScript interfaces in `src/platform/telephony/telephonyContracts.ts`, backed by a configurable `mockSimManager.ts` for development and Jest tests.

## 2. Folder Map

```text
e:\Offline_upi\
├── ARCHITECTURE.md                  # Single source of truth (this file)
├── STATUS.md                        # Living phase checklist + verification tags
├── app.json                         # Expo config (minimal permissions, no READ_SMS)
├── index.ts                         # Expo root registration -> ./src/App
├── package.json
├── tsconfig.json
├── assets/
│   └── banks_compatibility.json     # Externalized bank & channel support matrix
└── src/
    ├── App.tsx                      # Entry point + SafeAreaProvider + (Phase 4: Biometric gate)
    ├── i18n/                        # (Phase 4) i18next setup + en/hi/pa
    ├── data/
    │   ├── db/                      # (Phase 3) expo-sqlite database.ts & transactionDao.ts
    │   ├── prefs/                   # (Phase 3/4) userPrefsStore.ts (SecureStore + AsyncStorage)
    │   └── repo/                    # (Phase 2/3) bankCatalogRepo.ts & transactionRepo.ts
    ├── domain/
    │   ├── model/
    │   │   ├── models.ts            # Core domain types (SimInfo, BankConfig, TxnState, etc.)
    │   │   └── channelDecision.ts   # (Phase 3) Channel selection result types
    │   ├── payment/                 # (Phase 3) selector, FSM, pure-TS SMS parser
    │   └── usecase/                 # (Phase 2) runHealthCheck.ts
    ├── platform/
    │   ├── telephony/               # (Phase 2/3) contracts, mock SIM, netinfo, dialer launchers
    │   ├── security/                # (Phase 4) biometricGate.ts
    │   ├── accessibility/           # (Phase 4) voiceGuideManager.ts (en-IN / hi-IN / pa-IN)
    │   └── export/                  # (Phase 3) statementExporter.ts (PDF + CSV)
    ├── state/
    │   └── useAppStore.ts           # Zustand global store
    └── ui/
        ├── theme/
        │   └── theme.ts             # High-contrast Light/Dark fintech palette
        ├── navigation/
        │   └── AppNavigator.tsx     # 7-screen Native Stack navigator
        ├── components/
        │   ├── CommonComponents.tsx # Status pills, cards, accessible CTAs
        │   └── SimBankPickerSheets.tsx # Modal bottom sheets (SIM + Bank search)
        └── screens/
            ├── OnboardingScreen.tsx # Language (EN/HI/PA), privacy promise, permission rationale
            ├── HomeScreen.tsx       # SIM/Bank chips, readiness, Quick Pay, recent txns
            ├── HealthCheckScreen.tsx# (Phase 2) Independent diagnostic dashboard
            ├── PayFlowScreen.tsx    # (Phase 3) Channel choice + voice steps + dialer launch
            ├── TransactionStatusScreen.tsx # (Phase 3) Post-dial FSM + manual UTR + SMS paste
            ├── HistoryScreen.tsx    # (Phase 3) Filter/search + PDF/CSV export
            └── SettingsScreen.tsx   # (Phase 4) Biometric, language, SIM sim toggle, privacy
```

## 3. Target SQLite Schema (Implemented in Phase 3)

Database name: `setupay.db` (via `expo-sqlite`).

```sql
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  reference_id TEXT UNIQUE,
  utr TEXT,
  channel TEXT NOT NULL,              -- 'USSD_99' | 'IVR_123PAY'
  bank_id TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  sim_slot INTEGER,                   -- 1 | 2 | NULL
  amount_inr REAL,                    -- Optional user-entered amount for record keeping
  payee_hint TEXT,                    -- Optional label/VPA/masked phone (no PIN/OTP)
  state TEXT NOT NULL,                -- FSM state (see Section 4)
  source_evidence TEXT,               -- 'MANUAL' | 'SMS_PASTE' | NULL
  evidence_hash TEXT UNIQUE,          -- SHA-256 / normalized hash to prevent duplicate SMS matching
  notes TEXT,
  created_at INTEGER NOT NULL,        -- Unix epoch ms
  updated_at INTEGER NOT NULL         -- Unix epoch ms
);

CREATE INDEX IF NOT EXISTS idx_transactions_state ON transactions(state);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
```

## 4. Transaction Finite State Machine (Enforced in Phase 3)

States:
`NOT_STARTED` | `INITIATED` | `AWAITING_CONFIRMATION` | `SUCCESS` | `FAILED` | `PENDING` | `REVERSED` | `UNKNOWN`

Rules:
1. Launching the native dialer moves `NOT_STARTED -> INITIATED`.
2. Returning from the native dialer moves `INITIATED -> AWAITING_CONFIRMATION` (**never** directly to `SUCCESS`).
3. Only explicit user confirmation or validated non-OTP SMS evidence can transition `AWAITING_CONFIRMATION` or `PENDING` / `UNKNOWN` into terminal states (`SUCCESS`, `FAILED`, `REVERSED`).
4. Auto-retry is **forbidden** while a transaction is in `UNKNOWN` or `PENDING` state to prevent accidental double debit.
5. Duplicate confirmation matching is prevented via normalized `evidence_hash` and `utr` uniqueness checks.

## 5. Externalized Bank Compatibility Matrix

File: `assets/banks_compatibility.json`

Each bank entry declares per-channel status strictly using:
- `VERIFIED` — Confirmed from an authoritative source (never guessed).
- `UNSUPPORTED` — Known not to support the channel.
- `UNKNOWN` — Default whenever status is unverified or may vary by account/circle.

## 6. Expo, Android & Google Play Constraints

| Constraint | Decision |
| --- | --- |
| `READ_SMS` / `RECEIVE_SMS` | **Excluded.** Pure-TS parser accepts user paste / clipboard only. |
| `CALL_PHONE` | **Excluded.** `Linking.openURL('tel:...')` uses `ACTION_DIAL` (user taps Call). |
| Dual-SIM inspection | **Abstracted.** Mocked via `mockSimManager.ts` in Expo Go; native module can be plugged in via `telephonyContracts.ts` in a custom dev client / EAS build. |
| USSD automation | **Excluded.** No AccessibilityService automation of `*99#` dialogs. |
| Health check disclaimer | Passing local checks does **not** guarantee bank-side or NPCI UPI success. |
| Touch targets & contrast | Minimum 48×48dp press targets, WCAG AA high-contrast Light/Dark palettes, screen-reader labels on interactive elements. |
