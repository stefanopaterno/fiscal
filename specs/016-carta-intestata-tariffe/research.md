# Research: Carta intestata, dati dello studio e listino tariffe

## R1. Dove registrare la preparazione di un documento

- **Decision**: riusare `eventi_consensi` con la nuova azione `documento_preparato` e una colonna facoltativa
  `modello_documento_id`; `cliente_id` vuoto per il foglio libero.
- **Rationale**: è già il registro senza contenuti dei pazienti, a sola aggiunta, mostrato nella scheda del paziente
  e cancellato dall'azzeramento. Il nome `eventi_documenti` è già usato dall'archivio (010).
- **Alternatives**: tabella nuova (duplica regole e UI del registro); nessun evento (perde la traccia richiesta da FR-014).

## R2. Testo compilato: conservarlo o no

- **Decision**: mai conservato (né database né localStorage né indirizzo). L'utente stampa o salva il PDF.
- **Rationale**: vincolo costituzionale sui dati clinici; relazioni e certificati li contengono. Stesso schema dei
  dati di genitori e tutori (005 FR-023).
- **Alternatives**: salvataggio cifrato (fuori dalla costituzione e dal DPA attuale); salvataggio in archivio 010
  (l'archivio vieta contenuti clinici).

## R3. Elenco tariffe nel testo

- **Decision**: segnaposto su una riga propria (`{{tariffe.presenza}}`, `{{tariffe.online}}`, `{{tariffe.tutte}}`)
  sostituito da righe `- Nome: 50 € (50 minuti)`; la compilazione avviene prima dell'impaginazione, quindi le righe
  diventano un elenco puntato. Per le non sanitarie si aggiunge «soggetta a IVA, non detraibile come spesa sanitaria».
- **Rationale**: nessun nuovo linguaggio nei modelli; funziona con `compila` + `blocchi` esistenti.
- **Alternatives**: tabella nel foglio (il markdown leggero non ha tabelle, aggiungerle complica l'impaginazione).

## R4. Intestazione ripetuta su ogni pagina e numeri di pagina

- **Decision**: struttura a tabella con `thead` ripetuto in stampa (i browser ripetono `thead` su ogni pagina);
  numero di pagina con `@page` dove supportato, altrimenti «pagina» omessa a schermo.
- **Rationale**: nessuna libreria PDF; stessa strategia della stampa del browser già usata per fattura e consenso.
- **Alternatives**: PDF generato nel browser con libreria (dipendenza nuova, testo non selezionabile o complessità).
- **Nota**: il numero di pagina via `@page { @bottom-center { content: counter(page) } }` è supportato da Chrome 131+
  e Safari 18.2+; su browser più vecchi manca senza rompere la stampa (accettato).

## R5. Validazione dei contatti

- **Decision**: e-mail `^[^\s@]+@[^\s@]+\.[^\s@]+$`; telefono `^\+?[0-9][0-9 ./-]{5,19}$`; sito `^https?://` oppure
  dominio semplice (si aggiunge `https://` al salvataggio); stessi controlli in database (CHECK) e nel modulo.
- **Rationale**: controlli semplici, comprensibili negli errori, coerenti con CAP e provincia già esistenti.

## R6. Dove mettere le pagine

- **Decision**: `/consensi/tariffe/`, `/consensi/carta-intestata/` (modelli + foglio libero), `/consensi/documento/`
  (preparazione, `?modello=&paziente=`). Dati dello studio in Impostazioni → Attività (profilo esistente).
- **Rationale**: menu già esistente, nessuna voce nuova; le tariffe servono solo al consenso.

## R7. Testi e tariffe iniziali

- **Decision**: script SQL privato in `resources/consenso-informato/carica-016.sql`, rilanciabile, che inserisce le
  tariffe provvisorie, i modelli di carta intestata e la versione 1.1 dei modelli di consenso (tariffe dal listino,
  contatti dal profilo). Lanciato dall'utente con `npx supabase db query --remote --yes -f …`.
- **Rationale**: le tariffe vengono dal fac-simile di una collega e i testi sono scelte dell'utente: non vanno nel
  repository pubblico (stesso criterio del 30/11).
