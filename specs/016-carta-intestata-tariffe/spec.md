# Feature Specification: Carta intestata, dati dello studio e listino tariffe

**Feature Branch**: `016-carta-intestata-tariffe`

**Created**: 2026-12-01

**Status**: Implementata (2026-12-01)

**Input**: User description: "I miei dati puoi aggiungerli nel sistema, tipo nei dati della partita IVA, perché poi mi servirà anche il modulo per fare le ricette su carta intestata; e poi fammi un'area per la gestione delle tariffe."

## Clarifications

### Session 2026-12-01

- Q: Quali documenti su carta intestata? → A: Foglio libero, certificati e attestazioni (presenza alla seduta, frequenza del percorso), relazioni psicologiche, indicazioni al paziente (invio ad altro specialista, esercizi) e gli altri documenti tipici dello psicologo. Lo psicologo non prescrive farmaci: niente ricette mediche.
- Q: Dove si usano le tariffe? → A: Solo nel modulo di consenso informato (elenco aggiornato da solo). Non in fattura.
- Q: Quali dati nuovi nel profilo? → A: Titolo (Dott./Dott.ssa), e-mail, telefono, indirizzo dello studio se diverso da quello fiscale, sito web. Niente logo.
- Q: Il testo dei documenti preparati si conserva? → A: No. Certificati, relazioni e indicazioni possono contenere dati clinici, che la costituzione vieta di conservare: Fiscal compone il foglio, l'utente lo stampa o lo salva in PDF sul proprio dispositivo; in Fiscal resta solo l'evento «documento preparato» senza contenuti. Si conservano soltanto i **modelli** di testo, che sono generici e scritti dall'utente.
- Q: Testi e tariffe pronti da subito? → A: Sì, ma caricati solo nel database dell'utente (come i modelli di consenso del 30/11), non nel repository pubblico: le tariffe attuali vengono dal fac-simile di una collega e restano provvisorie.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Completare i dati dello studio (Priority: P1)

L'utente apre i dati della P.IVA e aggiunge titolo, e-mail, telefono, sito web e, se lo studio non coincide con l'indirizzo fiscale, l'indirizzo dello studio. Questi dati compaiono da soli nell'intestazione di consensi e carta intestata.

**Why this priority**: è la base delle altre due parti; senza questi dati l'intestazione resta incompleta e i moduli escono con righe vuote.

**Independent Test**: compilati i nuovi campi, il modulo di consenso preparato per un paziente mostra titolo, e-mail, telefono e indirizzo dello studio al posto delle righe vuote.

**Acceptance Scenarios**:

1. **Given** un profilo senza indirizzo dello studio, **When** si prepara un documento, **Then** come indirizzo dello studio si usa l'indirizzo fiscale.
2. **Given** un indirizzo dello studio compilato, **When** si prepara un documento, **Then** l'intestazione mostra quello dello studio e la P.IVA resta con l'indirizzo fiscale solo dove serve (fattura).
3. **Given** un'e-mail o un telefono scritti male, **When** l'utente salva, **Then** il campo viene segnalato e non si salva.

---

### User Story 2 - Listino tariffe nel consenso (Priority: P1)

L'utente ha un'area «Tariffe» dove elenca le prestazioni con importo, durata indicativa, modalità (in presenza, online o entrambe) e natura (sanitaria esente IVA, oppure non sanitaria con IVA). Nel modello di consenso scrive un segnaposto e il modulo preparato riporta l'elenco aggiornato delle tariffe attive per quella modalità.

**Why this priority**: oggi le tariffe sono scritte a mano dentro ogni modello di consenso e vanno corrette in più punti; l'utente vuole cambiarle in un posto solo.

**Independent Test**: si cambia l'importo di una tariffa e si prepara di nuovo il consenso online: l'elenco mostra il nuovo importo senza toccare il modello.

**Acceptance Scenarios**:

1. **Given** tariffe attive in presenza e online, **When** si prepara un consenso da un modello con il segnaposto dell'elenco online, **Then** compaiono solo le tariffe valide online, nell'ordine scelto dall'utente.
2. **Given** una tariffa archiviata, **When** si prepara un consenso, **Then** la tariffa non compare, ma resta visibile nell'area Tariffe tra le archiviate.
3. **Given** una tariffa non sanitaria, **When** compare nell'elenco, **Then** porta la nota che è soggetta a IVA e non è detraibile come spesa sanitaria.
4. **Given** nessuna tariffa attiva per la modalità, **When** si prepara il consenso, **Then** al posto dell'elenco c'è una riga vuota da compilare a mano.

---

### User Story 3 - Documenti su carta intestata (Priority: P2)

Dalla scheda di un paziente, o da una voce dedicata per il foglio libero, l'utente sceglie un modello (attestazione di presenza, certificato di frequenza, relazione, invio a specialista, indicazioni, foglio libero...), vede il testo già compilato con i dati del paziente e i propri, lo modifica se serve e lo stampa o lo salva in PDF su carta intestata.

**Why this priority**: richiesta esplicita, ma dipende dai dati dello studio (US1).

**Independent Test**: dalla scheda di un paziente di prova si prepara un'attestazione di presenza: il foglio A4 ha l'intestazione completa, nome e codice fiscale del paziente, data e firma; dopo la chiusura in Fiscal non resta il testo, solo l'evento.

**Acceptance Scenarios**:

1. **Given** un modello con segnaposto del paziente, **When** l'utente lo prepara dalla scheda del paziente, **Then** i segnaposto sono sostituiti e quelli senza dato diventano righe vuote.
2. **Given** il testo compilato, **When** l'utente lo modifica prima di stampare, **Then** la stampa riporta il testo modificato e il modello resta invariato.
3. **Given** un foglio libero, **When** l'utente lo prepara senza paziente, **Then** il foglio ha solo l'intestazione, la data e lo spazio per il testo.
4. **Given** un documento preparato e chiuso, **When** l'utente riapre la scheda del paziente, **Then** vede solo «documento preparato il …» con il nome del modello, senza testo.

---

### User Story 4 - Gestire i modelli di carta intestata (Priority: P3)

L'utente crea, modifica, ordina e archivia i propri modelli di documento con titolo, categoria (attestazione, certificato, relazione, indicazioni, invio, libero, altro) e testo con segnaposto, come per i modelli di consenso.

**Why this priority**: i modelli iniziali vengono precaricati; la gestione serve per aggiungerne o correggerli.

**Independent Test**: si crea un modello con un segnaposto inesistente: viene segnalato prima del salvataggio.

**Acceptance Scenarios**:

1. **Given** un modello nuovo, **When** l'utente usa un segnaposto non del catalogo, **Then** il sistema lo segnala.
2. **Given** un modello già usato, **When** l'utente lo archivia, **Then** non compare più nella scelta ma resta il nome negli eventi passati.

---

### Edge Cases

- Profilo senza nome o senza iscrizione all'Albo: l'intestazione mostra righe vuote e un avviso invita a completare il profilo.
- Nascondi importi (occhio) attivo: nell'area Tariffe gli importi sono oscurati come altrove; il foglio stampato li riporta (serve al paziente).
- Paziente ente (non persona fisica): i documenti su carta intestata con dati del paziente non sono disponibili; resta il foglio libero.
- Testo molto lungo (relazione): il foglio continua su più pagine A4, con l'intestazione su ogni pagina e il numero di pagina.
- Importo con centesimi (es. 52,50 €): mostrato in formato italiano.
- Modalità prova: tariffe e modelli si cancellano con l'azzeramento come gli altri dati dei consensi.

## Requirements *(mandatory)*

### Functional Requirements

**Dati dello studio**

- **FR-001**: Il profilo professionale MUST avere i campi facoltativi titolo (testo breve, es. «Dott.ssa»), e-mail, telefono, sito web e indirizzo dello studio (indirizzo, CAP, comune, provincia).
- **FR-002**: Il sistema MUST validare il formato di e-mail, telefono, sito, CAP e provincia prima del salvataggio.
- **FR-003**: Se l'indirizzo dello studio è vuoto, documenti e consensi MUST usare l'indirizzo fiscale.
- **FR-004**: Il catalogo dei segnaposto MUST includere titolo, e-mail, telefono, sito, indirizzo dello studio completo e nome con titolo; i segnaposto valgono sia per i consensi sia per la carta intestata.

**Listino tariffe**

- **FR-005**: Il sistema MUST permettere di creare, modificare, ordinare e archiviare tariffe con: nome della prestazione, importo, durata indicativa in minuti (facoltativa), modalità (in presenza, online, entrambe), natura (sanitaria esente IVA o non sanitaria con IVA), nota facoltativa.
- **FR-006**: Il catalogo dei segnaposto MUST includere l'elenco delle tariffe attive, completo e filtrato per modalità (in presenza, online).
- **FR-007**: L'elenco MUST riportare per ogni tariffa nome, importo ed eventuale durata e, per le non sanitarie, la nota «soggetta a IVA, non detraibile come spesa sanitaria».
- **FR-008**: Le tariffe MUST NOT essere usate in fattura né in altri calcoli fiscali.
- **FR-009**: Le tariffe archiviate MUST restare consultabili ma MUST NOT comparire negli elenchi.

**Carta intestata**

- **FR-010**: Il sistema MUST permettere di salvare modelli di documento con titolo, categoria e testo con segnaposto, con lo stesso editor e lo stesso catalogo dei consensi (FR-019/FR-020 della 005, esteso da FR-004 e FR-006).
- **FR-011**: Il sistema MUST permettere di preparare un documento dalla scheda di un paziente persona fisica, oppure senza paziente (foglio libero).
- **FR-012**: Il testo compilato MUST essere modificabile prima della stampa senza modificare il modello.
- **FR-013**: Il foglio MUST essere A4 con intestazione (nome con titolo, professione e iscrizione all'Albo, indirizzo dello studio, contatti, P.IVA) su ogni pagina, data e spazio per la firma, numero di pagina, stampabile o salvabile in PDF dal browser.
- **FR-014**: Il testo compilato o modificato MUST NOT essere salvato nel database, nel dispositivo o nell'indirizzo della pagina; la preparazione MUST essere registrata solo come evento senza contenuti (modello, paziente, data).
- **FR-015**: Il sistema MUST NOT proporre ricette di farmaci né testi presentati come prescrizioni mediche.
- **FR-016**: Il sistema MUST NOT inventare dati: un segnaposto senza dato diventa una riga vuota (come FR-022 della 005).

**Protezioni**

- **FR-017**: Tariffe, modelli ed eventi MUST avere le stesse protezioni degli altri dati (accesso dell'utente proprietario con il secondo fattore).
- **FR-018**: Nell'interfaccia il paziente MUST comparire con iniziali e anno di nascita, come nel resto dell'app; il nome completo compare solo sul foglio stampato.
- **FR-019**: L'azzeramento dei dati di prova MUST cancellare tariffe, modelli di carta intestata ed eventi, come per i consensi.

### Key Entities

- **Profilo professionale** (esistente): si aggiungono titolo, e-mail, telefono, sito web, indirizzo dello studio.
- **Tariffa**: prestazione, importo, durata indicativa, modalità, natura (sanitaria/non sanitaria), nota, ordine, archiviata.
- **Modello di documento**: titolo, categoria, testo con segnaposto, ordine, archiviato.
- **Evento documento preparato**: modello, paziente (facoltativo), data; nessun contenuto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un'attestazione di presenza per un paziente esistente si prepara e si stampa in meno di 1 minuto, senza riscrivere dati già presenti in Fiscal.
- **SC-002**: Cambiare una tariffa richiede una sola modifica e si riflette nel 100% dei consensi preparati dopo.
- **SC-003**: Con il profilo completo, il modulo di consenso preparato non ha nessuna riga vuota nei dati del professionista.
- **SC-004**: Dopo la preparazione di un documento, in Fiscal non resta alcun testo del documento (verificabile controllando i dati salvati).
- **SC-005**: Il foglio stampato rientra nei margini A4 e riporta l'intestazione su ogni pagina anche per testi di 3 o più pagine.

## Assumptions

- Le tariffe attuali (individuale 50 €, coppia 70 €, parent training 60 €, counseling sessuologico individuale 55 € e di coppia 75 €, coaching 45 €, potenziamento cognitivo 45 €, tutoraggio specialistico per gli apprendimenti 30 € non sanitario) sono provvisorie e vengono caricate solo nel database dell'utente con uno script privato, non nel repository.
- Anche i modelli iniziali di carta intestata e le nuove versioni dei modelli di consenso (con il segnaposto delle tariffe e i nuovi dati dello studio) si caricano con lo script privato.
- Coaching e potenziamento cognitivo sono prestazioni sanitarie, come deciso il 30/11; il tutoraggio per gli apprendimenti non lo è.
- Il PDF si ottiene con la stampa del browser, come per il modulo di consenso (005 US6).
- Serve un emendamento della costituzione (eccezione dei consensi estesa ai documenti su carta intestata: si conservano solo modelli ed eventi, mai il testo compilato).
