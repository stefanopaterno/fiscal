# Tasks: Cose da fare in home

**Input**: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md)

## Phase 1: Foundational

- [X] T001 Test pgTAP in `supabase/tests/database/024_cose_da_fare.test.sql`: vincoli, RLS, aal2, anonimo, azzeramento
- [X] T002 Migrazione `supabase/migrations/20261203000100_cose_da_fare.sql`
- [X] T003 Test Vitest in `tests/unit/cose-da-fare.test.ts` (testo vuoto, lungo, doppione)
- [X] T004 `src/features/cose-da-fare/elenco.ts` e `dati.ts`

## Phase 2: User Story 1 — Home (P1)

- [X] T005 [US1] `BoxCoseDaFare.tsx` e aggancio in `src/features/home/Cruscotto.tsx`

## Phase 3: User Story 2 e 3 — Impostazioni (P1, P2)

- [X] T006 [US2] `GestioneCoseDaFare.tsx`, pagina e voce in `app/impostazioni/page.tsx`
- [X] T007 [US3] Pulsante «Aggiungi le voci proposte» con elenco vuoto

## Phase 4: Verifica

- [X] T008 Percorso Playwright `tests/e2e/cose-da-fare.spec.ts` su telefono e PC, compresi 360 px e connessione assente
- [X] T010 [US1] Riquadro visibile anche con l'elenco vuoto, con l'invito a crearlo (FR-004 del 3/12)
- [X] T009 Tappa Impostazioni del tour aggiornata; tipi, lint, test, build, segreti
