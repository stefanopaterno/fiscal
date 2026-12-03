# Tasks: Cose da fare con priorità e scadenza

**Input**: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md)

- [X] T001 pgTAP: valori ammessi, predefinito, scadenza facoltativa (`supabase/tests/database/024_cose_da_fare.test.sql`)
- [X] T002 Migrazione `20261203000200_cose_da_fare_priorita.sql`
- [X] T003 Test Vitest dei testi di scadenza (oggi, domani, 2, 7, 8 giorni, passata, fatta, assente)
- [X] T004 `elenco.ts` (priorità, testo scadenza) e `dati.ts` (lettura e scrittura)
- [X] T005 [US1] [US2] [US3] `BoxCoseDaFare.tsx`: allineamento, barra, priorità, scadenza
- [X] T006 [US2] [US3] `GestioneCoseDaFare.tsx`: campi e righe
- [X] T007 Playwright: scarto ≤ 2 px, priorità, scadenza messa e tolta, 360 px, telefono e PC
- [X] T008 Tipi, lint, test, build, segreti; stato della spec
