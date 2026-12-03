# Implementation Plan: Cose da fare con priorità e scadenza

**Branch**: `018-priorita-scadenze` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Due colonne in `cose_da_fare`, campi nella pagina delle Impostazioni, riquadro in home ridisegnato.

## Technical Context

Come la [017](../017-cose-da-fare/plan.md): TypeScript, Fluent UI 9, Supabase; nessuna dipendenza nuova.

## Constitution Check

| Principio | Esito | Note |
|---|---|---|
| I, II, III. Motore e calcoli | ✅ | Nessuna logica fiscale; testi delle scadenze in funzione pura con test prima |
| IV. Modello dati prima | ⏳ | [data-model.md](data-model.md), da approvare prima del codice |
| V. Configurabilità | ✅ | Priorità e scadenza scelte dall'utente |
| VI. UI | ✅ | Fluent UI 9, aiuti «?», colori dai token del tema |
| VII. Supabase, 2FA, RLS | ✅ | Regole invariate |

## Decisioni

- Casella disallineata: il riquadro impone `alignItems: center` alla sola radice; si toglie e si allineano casella ed etichetta alla prima riga.
- Colori dai token di Fluent, con etichetta scritta: validi nel tema chiaro e scuro.
- `rinomina` diventa `aggiorna` (testo, priorità, scadenza), con lo stesso controllo di versione.
