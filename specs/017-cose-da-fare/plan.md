# Implementation Plan: Cose da fare in home

**Branch**: `017-cose-da-fare` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Una tabella `cose_da_fare`, un riquadro in home con le caselle e la pagina `/app/impostazioni/cose-da-fare/`.

## Technical Context

**Language/Version**: TypeScript 5 (strict), SQL PostgreSQL (Supabase)

**Primary Dependencies**: Next.js (export statico), React, Fluent UI 9; nessuna nuova

**Storage**: Supabase con RLS proprietario + aal2

**Testing**: Vitest (validazione), pgTAP (database), Playwright (percorso su telefono e PC)

**Target Platform**: browser, telefono e PC

**Constraints**: 360 px, aree di 44 px, solo online

**Scale/Scope**: un utente, decine di voci

## Constitution Check

| Principio | Esito | Note |
|---|---|---|
| I, II, III. Motore e calcoli | ✅ | Nessuna logica fiscale; la validazione pura ha i test prima del codice |
| IV. Modello dati prima | ✅ | [data-model.md](data-model.md), approvato; sostiene il modulo Dashboard |
| V. Configurabilità | ✅ | Voci scelte dall'utente |
| VI. UI | ✅ | Fluent UI 9, aiuti «?», riquadro compatto, con invito se vuoto |
| VII. Supabase, 2FA, RLS | ✅ | Regole standard con test |

Nessuna deroga e nessun emendamento.

## Decisioni

- Database e non memoria del dispositivo (come le spunte della 015): serve lo stesso elenco su PC e telefono.
- Lettura separata dal cruscotto: un errore non blocca la home.
- Voci proposte generiche nel codice: nessun dato personale nel repository pubblico.

## Project Structure

```text
supabase/migrations/20261203000100_cose_da_fare.sql
supabase/tests/database/024_cose_da_fare.test.sql
src/features/cose-da-fare/elenco.ts         # voci proposte e validazione (pure)
src/features/cose-da-fare/dati.ts           # lettura e scrittura
src/features/cose-da-fare/BoxCoseDaFare.tsx # riquadro in home
src/features/cose-da-fare/GestioneCoseDaFare.tsx
app/impostazioni/cose-da-fare/page.tsx
tests/unit/cose-da-fare.test.ts
tests/e2e/cose-da-fare.spec.ts
```
