# Data Model: Cose da fare in home

Migrazione `supabase/migrations/20261203000100_cose_da_fare.sql`. Approvato dall'utente il 2026-12-03.

## cose_da_fare (nuova)

Colonne standard (`id`, `owner_id`, `versione`, `creato_il`, `aggiornato_il`) e `private.applica_regole_tabella`
(proprietario + aal2).

| Colonna | Tipo | Vincolo |
|---|---|---|
| testo | text | 1–120 caratteri senza spazi esterni; unico per utente senza distinguere le maiuscole |
| ordine | int | default 0 |
| fatta_il | date null | vuota = da fare; altrimenti giorno vero della spunta (non la «data di prova») |

- Cancellazione consentita al proprietario; a cascata con l'account.
- `azzera_dati_prova` e `cancella_dati_prova` non toccano la tabella (FR-010).
- Scritture con controllo di `versione`: se la riga è cambiata altrove non si sovrascrive.
