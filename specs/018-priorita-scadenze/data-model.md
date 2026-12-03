# Data Model: Priorità e scadenza

Migrazione `supabase/migrations/20261203000200_cose_da_fare_priorita.sql`. Approvato dall’utente il 2026-12-03.

## cose_da_fare (due colonne nuove)

| Colonna | Tipo | Vincolo |
|---|---|---|
| priorita | text not null | `subito`, `breve`, `calma`; default `breve` (anche per le voci già presenti) |
| scadenza | date null | vuota = nessuna scadenza |

Regole di accesso, versione e azzeramento invariati (017). Migrazione solo additiva: l'app già pubblicata continua a
funzionare. Va lanciata prima di pubblicare il codice nuovo.
