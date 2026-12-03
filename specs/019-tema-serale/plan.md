# Implementation Plan: Tema scuro la sera

**Branch**: `019-tema-serale` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Funzione pura dell'ora in `src/ui/tema.ts`; `Providers.tsx` la rilegge ogni 30 secondi e al ritorno in primo piano.

## Constitution Check

- Principi I–V, VII: non toccati; nessun dato, nessuna migrazione.
- Principio VI: «tema secondo il dispositivo» diventa «secondo l'ora», per richiesta dell'utente (PATCH 2.11.1).

## Decisioni

- La scelta a mano si salva con la sua scadenza (`scuro|millisecondi`); i valori vecchi senza scadenza si ignorano.
- In stampa `beforeprint` passa al tema chiaro prima di generare il foglio.
- La pagina esportata nasce chiara: di sera, all'avvio, può vedersi chiara per un istante, come già oggi con il tema scuro scelto.
