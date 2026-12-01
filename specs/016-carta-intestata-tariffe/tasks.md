# Tasks: Carta intestata, dati dello studio e listino tariffe

**Input**: Design documents from `specs/016-carta-intestata-tariffe/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/)

**Tests**: richiesti dalla costituzione (principio III, test-first sul motore) e pgTAP per i dati.

## Phase 1: Setup

- [ ] T001 Emendamento della costituzione 2.11.0 (eccezione dei consensi estesa ai documenti su carta intestata: si conservano modelli generici ed eventi senza contenuti, mai il testo compilato; tariffe dell'utente) in `.specify/memory/constitution.md`, con Sync Impact Report

## Phase 2: Foundational (blocca tutte le storie)

- [ ] T002 Test pgTAP prima della migrazione in `supabase/tests/database/023_carta_intestata_tariffe.test.sql`: vincoli di data-model.md `profilo_professionale.titolo`, `.email`, `.telefono`, `.sito`, `.studio_cap`, `.studio_provincia`; `tariffe.nome` (unico tra le attive), `tariffe.importo_centesimi`, `tariffe.durata_minuti`, `tariffe.modalita`; `modelli_documento.titolo`, `.categoria`, `.testo`; RLS proprietario + aal2; niente DELETE per l'utente; `eventi_consensi.modello_documento_id` e azione `documento_preparato`; `azzera_dati_prova` cancella tariffe e modelli
- [ ] T003 Migrazione `supabase/migrations/20261201000100_carta_intestata_tariffe.sql` secondo data-model.md (`profilo_professionale.*` nuove colonne, tabella `tariffe`, tabella `modelli_documento`, enum `modalita_tariffa` e `categoria_documento`, `eventi_consensi.modello_documento_id`, valore `documento_preparato`, ridefinizione di `azzera_dati_prova`); `npx supabase db reset` e pgTAP verde
- [ ] T004 Test Vitest prima del codice in `tests/unit/consensi-modulo.test.ts`: nuovi segnaposto `professionista.titolo/nome_con_titolo/email/telefono/sito/studio_completo` (studio vuoto → indirizzo fiscale) e `documento.data/luogo` come da contracts/segnaposto.md
- [ ] T005 Estendere `Professionista`, `CATALOGO` e `valoriModulo` in `src/engine/consensi/modulo.ts` (campi di data-model.md `profilo_professionale.*`), con `valoriDocumento` per la carta intestata

**Checkpoint**: database e motore pronti.

## Phase 3: User Story 1 — Dati dello studio (P1) 🎯 MVP

**Goal**: titolo, contatti e studio nel profilo e nei moduli. **Independent test**: consenso preparato senza righe vuote nei dati del professionista.

- [ ] T006 [US1] Campi nuovi in `src/features/fatturazione/dati.ts` (tipo `Profilo`, lettura, salvataggio, validazione: data-model.md `profilo_professionale.email`, `.telefono`, `.sito` con `https://` aggiunto se manca, `.studio_cap`, `.studio_provincia`)
- [ ] T007 [US1] Sezione «Studio e contatti» con aiuti «?» in `src/features/fatturazione/ConfigurazioneAttivita.tsx`
- [ ] T008 [US1] Passare i campi nuovi al motore in `src/features/consensi/PreparaModulo.tsx`

## Phase 4: User Story 2 — Listino tariffe nel consenso (P1)

**Goal**: tariffe gestite in un posto solo e scritte nel consenso. **Independent test**: cambio importo → nuovo consenso aggiornato.

- [ ] T009 [P] [US2] Test Vitest in `tests/unit/consensi-tariffe.test.ts`: filtro per modalità, archiviate escluse, ordine, formato riga (importo italiano, durata, nota non sanitaria), nessuna tariffa → riga vuota
- [ ] T010 [US2] Motore `src/engine/consensi/tariffe.ts` (`righeTariffe`, `valoriTariffe` → `tariffe.presenza/online/tutte`) e catalogo esteso in `src/engine/consensi/modulo.ts`
- [ ] T011 [US2] Accesso ai dati delle tariffe in `src/features/consensi/dati.ts` (leggi, salva, archivia, riordina; data-model.md `tariffe.*`)
- [ ] T012 [US2] Pagina `app/consensi/tariffe/page.tsx` e componente `src/features/consensi/Tariffe.tsx` (attive ordinabili, archiviate, importi oscurati con l'occhio, aiuto sul segnaposto)
- [ ] T013 [US2] Tariffe nel modulo di consenso in `src/features/consensi/PreparaModulo.tsx` e collegamento «Tariffe» in `src/features/consensi/Consensi.tsx`

## Phase 5: User Story 3 — Documenti su carta intestata (P2)

**Goal**: documento compilato, modificabile e stampato. **Independent test**: attestazione per un paziente, nessun testo salvato.

- [ ] T014 [P] [US3] Test Vitest in `tests/unit/consensi-intestazione.test.ts`: righe dell'intestazione (nome con titolo, Albo, studio, contatti, P.IVA) con campi mancanti omessi
- [ ] T015 [US3] Motore `src/engine/consensi/intestazione.ts`
- [ ] T016 [US3] Estrarre il foglio A4 in `src/features/consensi/FoglioA4.tsx` (intestazione ripetuta in stampa con `thead`, numero di pagina con `@page`) e usarlo in `src/features/consensi/PreparaModulo.tsx`
- [ ] T017 [US3] Pagina `app/consensi/documento/page.tsx` e `src/features/consensi/PreparaDocumento.tsx` (scelta modello, data e luogo, testo modificabile solo in memoria, evento `documento_preparato` alla stampa)
- [ ] T018 [US3] Pulsante «Documento su carta intestata» (solo persone fisiche) ed etichetta evento con titolo del modello in `src/features/consensi/SchedaConsensi.tsx`; funzione evento in `src/features/consensi/dati.ts`

## Phase 6: User Story 4 — Modelli di carta intestata (P3)

**Goal**: creare e archiviare modelli. **Independent test**: segnaposto sconosciuto segnalato.

- [ ] T019 [US4] Accesso ai dati dei modelli in `src/features/consensi/dati.ts` (data-model.md `modelli_documento.titolo`, `.categoria`, `.testo`, `.con_paziente`)
- [ ] T020 [US4] Pagina `app/consensi/carta-intestata/page.tsx` e `src/features/consensi/ModelliDocumento.tsx` (per categoria, editor con catalogo, segnaposto non disponibili segnalati, foglio libero) e collegamento in `src/features/consensi/Consensi.tsx`

## Phase 7: Polish

- [ ] T021 [P] Test e2e `tests/e2e/carta-intestata.spec.ts` (studio, tariffe, documento senza conservazione)
- [ ] T022 [P] Tappa nel tour `src/features/tour/Tour.tsx` e guida in `src/features/aiuto/guide.ts`
- [ ] T023 Script privato `resources/consenso-informato/carica-016.sql` (tariffe provvisorie, modelli iniziali di carta intestata, consensi v1.1 con `{{tariffe.*}}` e contatti), provato in locale; NON nel repository
- [ ] T024 Verifica finale: `npx tsc --noEmit`, Vitest, pgTAP, e2e; aggiornare stato della spec

## Dependencies

- T001 → T002 → T003 (database); T004 → T005 (motore). Phase 2 blocca tutto.
- US1 (T006–T008) e US2 (T009–T013) indipendenti tra loro dopo Phase 2.
- US3 dipende da US1 (intestazione con i dati dello studio); US4 dipende da US3 (pagina di preparazione).
- T023 dopo US2 e US4.

## Parallel examples

- Dopo Phase 2: T006 (US1) e T009 (US2) insieme.
- In US3: T014 insieme a T016.
- Polish: T021 e T022 insieme.

## Implementation strategy

MVP = Phase 1–2 + US1 + US2 (dati dello studio e tariffe nel consenso: risolvono subito le righe vuote e le tariffe scritte a mano). Poi US3 e US4 (carta intestata), quindi lo script privato e la pubblicazione con `db push` + «unisci e pubblica».
