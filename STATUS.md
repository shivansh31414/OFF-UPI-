# SetuPay / OFFNET UPI — Project Status

Status tags: `[IMPLEMENTED]` | `[PARTIAL]` | `[DEVICE_TEST_REQUIRED]` | `[EXTERNAL_AUTH_REQUIRED]` | `[SIMULATED]`

## Phase Gate Summary

| Phase | Scope | Status | Gate (`tsc` + `jest`) |
| --- | --- | --- | --- |
| Phase 1 | Scaffold, theme, 7-screen nav, Onboarding, Home, SimBankPickerSheets, docs | `[IMPLEMENTED]` | PASS (`tsc --noEmit` exit 0, `jest` 3/3 passed) |
| Phase 2 | Telephony contracts, mock SIM manager, network monitor, bank catalog repo, health check, HealthCheckScreen | `[PARTIAL]` (placeholder screen only) | Not started |
| Phase 3 | Channel selector, USSD/IVR dialer launchers, FSM, SMS parser, SQLite DB, PayFlow, TransactionStatus, History + export | `[PARTIAL]` (placeholder screens only) | Not started |
| Phase 4 | Biometric gate, voice guide (EN/HI/PA), i18n JSONs, SettingsScreen, full Jest test suite | `[PARTIAL]` (placeholder screen only) | Not started |

## Feature Matrix

| Area | Feature | Tag | Notes |
| --- | --- | --- | --- |
| Scaffold | Expo SDK 58 + TypeScript strict config | `[IMPLEMENTED]` | `app.json` excludes `READ_SMS` and `CALL_PHONE` |
| Docs | `ARCHITECTURE.md` & `STATUS.md` | `[IMPLEMENTED]` | Maintained as the only 2 documentation files |
| Data | `assets/banks_compatibility.json` | `[IMPLEMENTED]` | Seeded with `UNKNOWN` states (no fabricated `VERIFIED` entries) |
| State | `src/state/useAppStore.ts` (Zustand) | `[IMPLEMENTED]` | Holds theme, language, onboarding, selected SIM/bank, mock defaults |
| UI Theme | `src/ui/theme/theme.ts` (Light/Dark) | `[IMPLEMENTED]` | High-contrast accessible fintech palette |
| Navigation | 7-screen `AppNavigator` (Native Stack) | `[IMPLEMENTED]` | Onboarding, Home, HealthCheck, PayFlow, TransactionStatus, History, Settings |
| UI | `OnboardingScreen` | `[IMPLEMENTED]` | Language (EN/HI/PA), privacy promise, minimal permission rationale |
| UI | `HomeScreen` | `[IMPLEMENTED]` | SIM/Bank chips, connectivity badge, offline readiness, Quick Pay, recent list |
| UI | `SimBankPickerSheets` | `[IMPLEMENTED]` | Modal bottom sheets for SIM selection (simulated) & bank search |
| UI | `HealthCheckScreen` | `[PARTIAL]` | Phase 1 placeholder route; Phase 2 implements diagnostics |
| UI | `PayFlowScreen` | `[PARTIAL]` | Phase 1 placeholder route; Phase 3 implements orchestration |
| UI | `TransactionStatusScreen` | `[PARTIAL]` | Phase 1 placeholder route; Phase 3 implements FSM & SMS paste |
| UI | `HistoryScreen` | `[PARTIAL]` | Phase 1 placeholder route; Phase 3 implements SQLite & export |
| UI | `SettingsScreen` | `[PARTIAL]` | Phase 1 placeholder route; Phase 4 implements prefs & biometric gate |
| Platform | Dual-SIM slot detection | `[SIMULATED]` | Expo Go limitation; real SIM slots require native module `[DEVICE_TEST_REQUIRED]` |
| Platform | `*99#` & 123PAY dialer handoff | `[DEVICE_TEST_REQUIRED]` | Planned for Phase 3 via `Linking.openURL('tel:...')` |
| Platform | Biometric app lock | `[DEVICE_TEST_REQUIRED]` | Planned for Phase 4 via `expo-local-authentication` |

## Constraints Checklist

- [x] No payment processing or fabricated bank balances
- [x] Zero credential capture (no UPI PIN / OTP / banking password fields)
- [x] No `READ_SMS`, `RECEIVE_SMS`, or `CALL_PHONE` in `app.json`
- [x] Externalized bank compatibility uses `UNKNOWN` where unverified
- [ ] Full Jest test suite across dual-SIM, missing SIM, offline mode, dialer failures, duplicate prevention, delayed/unknown confirmations (Phase 4)
