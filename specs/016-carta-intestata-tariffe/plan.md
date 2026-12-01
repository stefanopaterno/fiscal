# Implementation Plan: Carta intestata, dati dello studio e listino tariffe

**Branch**: `016-carta-intestata-tariffe` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/016-carta-intestata-tariffe/spec.md`

## Summary

Tre aggiunte che riusano il motore dei segnaposto e il foglio A4 della 005 (US6):

1. **Dati dello studio** nel profilo professionale (titolo, e-mail, telefono, sito, indirizzo dello studio) e nuovi
   segnaposto `professionista.*`.
2. **Listino tariffe** (`tariffe`), usato solo dal modulo di consenso con i segnaposto `{{tariffe.presenza}}`,
   `{{tariffe.online}}`, `{{tariffe.tutte}}` che diventano un elenco puntato.
3. **Carta intestata**: modelli di documento dell'utente (`modelli_documento`) e una pagina che compila il testo,
   lo lascia modificare e stampa un A4 con intestazione su ogni pagina. Il testo compilato vive solo in memoria;
   resta un evento senza contenuti in `eventi_consensi` (nuova azione `documento_preparato`).

Testi iniziali e tariffe provvisorie: solo nel database dell'utente con uno script privato (`resources/`, fuori dal
repository), come i modelli di consenso del 30/11.

## Technical Context

**Language/Version**: TypeScript 5 (strict), SQL PostgreSQL 15 (Supabase)

**Primary Dependencies**: Next.js (export statico), React, Fluent UI 9; nessuna dipendenza nuova

**Storage**: Supabase Postgres con RLS proprietario + aal2 (`private.applica_regole_tabella`)

**Testing**: Vitest (motore), pgTAP (database), Playwright (e2e)

**Target Platform**: browser (PC e telefono), stampa A4 dal browser

**Project Type**: web app a più pagine, export statico, nessun server proprio

**Performance Goals**: compilazione del documento istantanea (< 50 ms per testi di 60.000 caratteri)

**Constraints**: nessun dato clinico conservato (testo compilato solo in memoria); niente HTML dal testo dell'utente;
importi in centesimi; iniziali + anno per i pazienti nell'interfaccia

**Scale/Scope**: un utente; decine di tariffe e modelli

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Esito | Note |
|---|---|---|
| I. Motore separato e per anno | ✅ | Segnaposto, elenco tariffe e intestazione nel motore puro `src/engine/consensi/` (`modulo.ts`, `tariffe.ts`, `intestazione.ts`). Le aliquote restano da `regolePerAnno`. Le tariffe non sono regole fiscali: dati dell'utente. |
| II. Calcoli spiegabili | ✅ | Nessun calcolo fiscale nuovo; le tariffe non entrano in fattura (FR-008). |
| III. Test-first | ✅ | Test Vitest del motore prima del codice; pgTAP per tabelle, vincoli e azzeramento. |
| IV. Modello dati prima | ✅ | [data-model.md](data-model.md) in questo piano. |
| V. Configurabilità | ✅ | Tariffe con natura sanitaria/non sanitaria; nessuna aliquota fissa nel codice UI. |
| VI. UI minimalista e responsiva | ✅ | Fluent UI 9, aiuti «?» su ogni sezione, importi oscurati con l'occhio. |
| VII. Supabase, 2FA, RLS | ✅ | Tabelle nuove con regole standard (proprietario + aal2). |
| Vincolo «Dati dei pazienti» | ⚠️ → emendamento | I documenti su carta intestata possono contenere dati clinici: si conservano solo modelli generici ed eventi senza contenuti, mai il testo compilato. Serve un emendamento **2.11.0** che estenda l'eccezione del consenso alla carta intestata con questo limite (task T001). |

Esito: **passa** con l'emendamento 2.11.0 come primo task. Ricontrollato dopo la Fase 1: nessuna nuova violazione.

## Project Structure

### Documentation (this feature)

```text
specs/016-carta-intestata-tariffe/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── segnaposto.md      # catalogo esteso e formato dell'elenco tariffe
│   └── pagine.md          # pagine, indirizzi e comportamento
├── checklists/requirements.md
└── tasks.md               # /speckit-tasks
```

### Source Code (repository root)

```text
supabase/migrations/20261201000100_carta_intestata_tariffe.sql   # profilo, tariffe, modelli_documento, azione, azzeramento
supabase/tests/database/023_carta_intestata_tariffe.test.sql

src/engine/consensi/
├── modulo.ts          # + campi professionista, + segnaposto tariffe.*, + elenco
├── tariffe.ts         # nuovo: validazione e testo dell'elenco (puro)
└── intestazione.ts    # nuovo: righe dell'intestazione dal profilo (puro)

src/features/fatturazione/
├── dati.ts                    # + campi profilo
└── ConfigurazioneAttivita.tsx # + sezione «Studio e contatti»

src/features/consensi/
├── dati.ts                    # + tariffe, modelli_documento, evento documento_preparato
├── Tariffe.tsx                # nuovo: area Tariffe
├── ModelliDocumento.tsx       # nuovo: modelli di carta intestata
├── PreparaDocumento.tsx       # nuovo: compila, modifica, stampa
├── FoglioA4.tsx               # nuovo: foglio estratto da PreparaModulo (intestazione ripetuta, numeri di pagina)
├── PreparaModulo.tsx          # usa FoglioA4 e le tariffe
└── SchedaConsensi.tsx         # + pulsante «Documento su carta intestata», etichetta evento

app/consensi/tariffe/page.tsx
app/consensi/carta-intestata/page.tsx
app/consensi/documento/page.tsx

tests/unit/consensi-tariffe.test.ts, consensi-intestazione.test.ts, consensi-modulo.test.ts (esteso)
tests/e2e/carta-intestata.spec.ts

resources/consenso-informato/carica-016.sql   # PRIVATO, fuori dal repository
```

**Structure Decision**: tutto dentro la sezione Consensi (menu esistente), perché tariffe e carta intestata servono
al rapporto con il paziente, non alla fatturazione. I dati dello studio restano nel profilo della P.IVA.

## Complexity Tracking

Nessuna violazione da giustificare oltre all'emendamento della costituzione.
