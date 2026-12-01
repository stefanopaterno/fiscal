# Data Model: Carta intestata, dati dello studio e listino tariffe

Migrazione `supabase/migrations/20261201000100_carta_intestata_tariffe.sql`. Le tabelle nuove hanno le colonne
standard (`id`, `owner_id`, `versione`, `creato_il`, `aggiornato_il`) e `private.applica_regole_tabella`
(proprietario + aal2). Nessuna cancellazione da parte dell'utente: si archivia.

## profilo_professionale (colonne nuove, tutte facoltative)

| Colonna | Tipo | Vincolo |
|---|---|---|
| titolo | text | 1–20 caratteri (es. «Dott.ssa», «Dott.») |
| email | text | ≤ 120, formato e-mail |
| telefono | text | `^\+?[0-9][0-9 ./-]{5,19}$` |
| sito | text | ≤ 120, inizia con `http://` o `https://` |
| studio_indirizzo | text | ≤ 120 |
| studio_cap | text | `^[0-9]{5}$` |
| studio_comune | text | ≤ 80 |
| studio_provincia | text | `^[A-Z]{2}$` |

Regola: indirizzo dello studio «usato» = campi `studio_*` se `studio_indirizzo` è compilato, altrimenti l'indirizzo
fiscale (FR-003), calcolato nel motore.

## tariffe (nuova)

| Colonna | Tipo | Vincolo |
|---|---|---|
| nome | text | 1–120, unico per utente tra le attive |
| importo_centesimi | int | > 0, ≤ 10.000.000 |
| durata_minuti | int null | 1–600 |
| modalita | enum `modalita_tariffa` (`presenza`, `online`, `entrambe`) | default `entrambe` |
| sanitaria | boolean | default true (esente IVA); false = con IVA |
| descrizione | text null | ≤ 200 (non «nota»: il test 007 vieta colonne di note) |
| ordine | int | default 0 |
| archiviata | boolean | default false |

Indice unico parziale `(owner_id, lower(nome)) where not archiviata`.

## modelli_documento (nuova)

| Colonna | Tipo | Vincolo |
|---|---|---|
| titolo | text | 1–120 |
| categoria | enum `categoria_documento` (`attestazione`, `certificato`, `relazione`, `indicazioni`, `invio`, `libero`, `altro`) | |
| testo | text | 1–60.000 (testo dell'utente con segnaposto, nessun dato di paziente) |
| con_paziente | boolean | default true; false = utilizzabile senza paziente (foglio libero) |
| ordine | int | default 0 |
| archiviato | boolean | default false |

## eventi_consensi (esistente)

- `azione_consenso` + valore `documento_preparato`.
- Colonna nuova `modello_documento_id uuid references modelli_documento(id)` (facoltativa).
- Nessun testo, nessun titolo copiato: il titolo si legge dal modello.

## Azzeramento dei dati di prova

`azzera_dati_prova` ridefinita: cancella anche `tariffe` e `modelli_documento` (dopo `eventi_consensi`).
I nuovi campi del profilo restano (il profilo non si azzera).
