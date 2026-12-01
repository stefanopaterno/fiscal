# Quickstart: verificare la 016

## Prerequisiti

Docker, `npx supabase start`, `npx supabase db reset`, `npm run dev` (vedi README).

## Controlli automatici

```sh
npx vitest run tests/unit/consensi-*.test.ts     # motore: segnaposto, tariffe, intestazione
npx supabase test db                              # pgTAP 023: vincoli, RLS, azzeramento
npx playwright test tests/e2e/carta-intestata.spec.ts
```

## Scenari manuali

1. **Studio**: Impostazioni → Attività → «Studio e contatti»: compila titolo, e-mail, telefono, sito. Prepara un
   consenso: l'intestazione non ha righe vuote (SC-003). Svuota l'indirizzo dello studio: compare quello fiscale.
2. **Tariffe**: Consensi → Tariffe: cambia l'importo della seduta individuale, poi prepara un consenso in presenza:
   l'elenco mostra il nuovo importo (SC-002). Archivia una tariffa: sparisce dall'elenco.
3. **Carta intestata**: dalla scheda di un paziente → «Documento su carta intestata» → attestazione di presenza:
   testo compilato, modificabile; Stampa → anteprima A4 con intestazione (SC-001). Testo di 3 pagine: intestazione su
   ogni pagina (SC-005).
4. **Nessuna conservazione**: dopo la stampa, il database contiene solo l'evento `documento_preparato` senza testo
   (SC-004): `select * from eventi_consensi where azione = 'documento_preparato'`.
5. **Azzeramento**: Impostazioni → Prova e produzione → Azzera: tariffe e modelli spariscono; il profilo resta.

## Dati iniziali (solo account dell'utente)

`npx supabase db query --remote --yes -f resources/consenso-informato/carica-016.sql` (script privato, rilanciabile).
