# Feature Specification: Cose da fare in home

**Feature Branch**: `017-cose-da-fare`

**Created**: 2026-12-03

**Status**: Implementata e pubblicata (2026-12-03)

**Input**: User description: "mi serve da mettere sulla home una specie di todo list con i check box che mi indicano che ho fatto, tipo apertura partita iva, affitto stanza, esim telefono, modifica sito per mettere esim e partita iva e indirizzo stanza, queste cose qui e me la fai gestire nelle impostazioni"

## Clarifications

### Session 2026-12-03

- Q: Con l'elenco vuoto il riquadro non compare e l'utente non lo trova: cosa mostrare? → A: il riquadro compare sempre; da vuoto invita a creare l'elenco (FR-004 cambiato).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Vedere e spuntare le cose da fare in home (Priority: P1)

L'utente apre la home, vede l'elenco delle cose da fare con una casella accanto a ognuna e il conteggio («2 di 4 fatte»). Tocca la casella quando ha finito una cosa; la ritocca se ha sbagliato.

**Why this priority**: è lo scopo della richiesta: sapere a colpo d'occhio cosa è fatto e cosa manca per partire con l'attività.

**Independent Test**: con quattro voci già presenti, spuntarne una in home e ritrovarla spuntata dopo aver ricaricato e da un altro dispositivo.

**Acceptance Scenarios**:

1. **Given** quattro voci da fare, **When** l'utente ne spunta una, **Then** la voce appare barrata, resta al suo posto e il conteggio diventa «1 di 4 fatte».
2. **Given** una voce spuntata, **When** l'utente toglie la spunta, **Then** la voce torna da fare e il conteggio scende.
3. **Given** una spunta messa dal telefono, **When** l'utente apre la home dal PC, **Then** la trova spuntata.
4. **Given** tutte le voci spuntate, **When** si apre la home, **Then** il riquadro si riduce a una riga «Tutto fatto» con il modo di rivedere l'elenco.
5. **Given** nessuna voce nell'elenco, **When** si apre la home, **Then** il riquadro invita a creare l'elenco e porta alla pagina delle Impostazioni.

---

### User Story 2 - Gestire l'elenco nelle Impostazioni (Priority: P1)

In Impostazioni → «Cose da fare» l'utente aggiunge, rinomina, riordina ed elimina le voci.

**Why this priority**: senza gestione l'elenco non si può riempire.

**Independent Test**: aggiungere due voci, cambiarne l'ordine e rinominarne una; la home mostra il risultato.

**Acceptance Scenarios**:

1. **Given** l'elenco in Impostazioni, **When** l'utente scrive un testo e conferma, **Then** la voce si aggiunge in fondo e compare in home.
2. **Given** una voce, **When** l'utente ne cambia il testo o la sposta su o giù, **Then** la home mostra testo e ordine nuovi e la spunta non cambia.
3. **Given** una voce, **When** l'utente la elimina e conferma, **Then** sparisce definitivamente da Impostazioni e home.
4. **Given** un testo vuoto o già presente, **When** l'utente conferma, **Then** la voce non si salva e un messaggio spiega perché.

---

### User Story 3 - Partire dalle voci proposte (Priority: P2)

Con l'elenco vuoto, l'utente aggiunge con un tocco le quattro voci della sua richiesta: «Apertura partita IVA», «Affitto stanza», «eSIM per il telefono», «Modifica del sito: numero eSIM, partita IVA e indirizzo della stanza».

**Why this priority**: evita di scrivere a mano le prime voci; non è indispensabile.

**Independent Test**: con l'elenco vuoto, toccare «Aggiungi le voci proposte» e trovarne quattro in home.

**Acceptance Scenarios**:

1. **Given** l'elenco vuoto, **When** l'utente tocca «Aggiungi le voci proposte», **Then** le quattro voci compaiono, da fare e nell'ordine indicato.
2. **Given** almeno una voce, **When** l'utente apre la pagina, **Then** la proposta non compare.

### Edge Cases

- Connessione assente durante la spunta: la casella torna com'era e un messaggio invita a riprovare.
- Lettura dell'elenco non riuscita: il riquadro lo segnala, il resto della home funziona.
- Stessa voce modificata su due dispositivi: se la versione letta è superata non si sovrascrive; l'elenco si ricarica e l'utente riprova.
- Testo lungo: va a capo, senza scorrimento orizzontale a 360 px.
- «Azzera i dati» e «Cancella i dati di prova»: l'elenco resta, perché riguarda cose vere e non dati di prova.
- Eliminazione dell'account: l'elenco si cancella insieme al resto.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La home MUST mostrare le voci nell'ordine scelto, ognuna con la sua casella, e il conteggio delle fatte sul totale.
- **FR-002**: L'utente MUST poter mettere e togliere la spunta direttamente in home con un solo tocco, senza conferma.
- **FR-003**: Le voci fatte MUST restare visibili, barrate e nella stessa posizione.
- **FR-004**: Con tutte le voci fatte il riquadro MUST ridursi a una riga riapribile; senza voci MUST comparire con l'invito a creare l'elenco.
- **FR-005**: Il riquadro MUST avere il collegamento «Gestisci» alla pagina delle Impostazioni.
- **FR-006**: Le Impostazioni MUST avere la voce «Cose da fare», dove si aggiungono, rinominano, riordinano ed eliminano le voci; l'eliminazione MUST chiedere conferma.
- **FR-007**: Il testo di una voce MUST avere da 1 a 120 caratteri e MUST NOT ripetere quello di un'altra voce (senza distinguere maiuscole e spazi iniziali o finali).
- **FR-008**: Con l'elenco vuoto la pagina MUST offrire le quattro voci proposte della US3; nessuna voce MUST aggiungersi da sola.
- **FR-009**: Elenco e spunte MUST essere uguali su tutti i dispositivi e accessibili solo al proprietario con accesso completo (secondo fattore).
- **FR-010**: L'elenco MUST restare dopo l'azzeramento dei dati di prova e nel passaggio a produzione.
- **FR-011**: Spuntare una voce MUST NOT cambiare calcoli, scadenze, configurazione o altre spunte (guide della specifica 015).
- **FR-012**: La pagina e il riquadro MUST avere l'aiuto «?», e l'aiuto MUST avvertire di non scrivere dati di pazienti.
- **FR-013**: Di ogni voce fatta MUST essere registrata la data della spunta, mostrata nella pagina delle Impostazioni.

### Key Entities

- **Cosa da fare**: testo, posizione nell'elenco, data in cui è stata spuntata (assente = da fare), proprietario.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Dalla home si spunta una voce con un solo tocco.
- **SC-002**: Partendo dall'elenco vuoto, le quattro voci proposte sono in home in meno di 30 secondi.
- **SC-003**: Una spunta messa su un dispositivo si vede sull'altro alla successiva apertura della home nel 100% dei casi.
- **SC-004**: Nessuno scorrimento orizzontale a 360 px e caselle toccabili di almeno 44 px.
- **SC-005**: Utente diverso, anonimo o senza secondo fattore: zero voci lette o scritte.

## Assumptions

- Elenco unico e semplice: niente date di scadenza, notifiche, sottovoci, categorie o voci ripetute (le scadenze fiscali sono già nel calendario).
- Il riquadro sta in home sotto quello delle tasse in evidenza, prima del calendario fiscale.
- La spunta è manuale: «Apertura partita IVA» non si spunta da sola quando si compila il profilo.
- Le voci si eliminano davvero (non si archiviano): non hanno valore fiscale.
- Serve la connessione, come per consensi e tariffe; nessuna copia nella coda sul dispositivo.
