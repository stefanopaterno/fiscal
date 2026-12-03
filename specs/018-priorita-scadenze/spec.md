# Feature Specification: Cose da fare con priorità e scadenza

**Feature Branch**: `018-priorita-scadenze`

**Created**: 2026-12-03

**Status**: Implementata e pubblicata (2026-12-03)

**Input**: User description: "allinea e fai piu carino, si aggiungi date scadenza opzionali e anche i colori per urgente, normale e con calma trova nomi migliori"

Estende la specifica [017](../017-cose-da-fare/spec.md): ne cambia l'assunzione «niente date di scadenza»; il resto vale.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Riquadro allineato e più curato (Priority: P1)

In home ogni casella è sulla stessa linea del suo testo, le righe sono separate con chiarezza e una barra mostra l'avanzamento.

**Why this priority**: oggi la casella è più in alto del testo.

**Independent Test**: aprire la home con sei voci su telefono e PC e confrontare il centro di casella e prima riga di testo.

**Acceptance Scenarios**:

1. **Given** voci su una riga, **When** si apre la home, **Then** il centro della casella e del testo distano al massimo 2 px.
2. **Given** una voce su più righe, **When** si apre la home a 360 px, **Then** la casella è allineata alla prima riga.
3. **Given** 2 voci fatte su 6, **When** si apre la home, **Then** la barra è piena per un terzo, accanto a «2 di 6 fatte».

---

### User Story 2 - Priorità a colori (Priority: P1)

A ogni voce si dà una priorità, riconoscibile da colore e nome.

| Nome | Al posto di | Colore |
|---|---|---|
| Subito | urgente | rosso |
| A breve | normale | blu |
| Quando posso | con calma | verde |

**Why this priority**: fa vedere a colpo d'occhio da dove partire.

**Independent Test**: mettere «Subito» a una voce nelle Impostazioni e vederla in rosso, con il nome, in home.

**Acceptance Scenarios**:

1. **Given** una voce nuova, **When** non si sceglie nulla, **Then** è «A breve»; lo stesso vale per le voci già presenti.
2. **Given** una voce, **When** se ne cambia la priorità, **Then** la home mostra colore e nome nuovi.
3. **Given** una voce fatta, **When** si apre la home, **Then** il colore si attenua.

---

### User Story 3 - Scadenza facoltativa (Priority: P1)

A ogni voce si può dare una data di scadenza, o toglierla.

**Why this priority**: richiesta esplicita.

**Independent Test**: dare una scadenza a domani e leggere «Scade domani» in home; toglierla e non vederla più.

**Acceptance Scenarios**:

1. **Given** una voce da fare con scadenza, **When** si apre la home, **Then** si legge «Scade oggi», «Scade domani», «Scade tra N giorni» (da 2 a 7) oppure «Entro il gg/mm/aaaa».
2. **Given** una scadenza passata, **When** si apre la home, **Then** si legge «Scaduta il gg/mm/aaaa» in rosso con un'icona.
3. **Given** una voce fatta, **When** si apre la home, **Then** la scadenza non compare.
4. **Given** nessuna scadenza, **When** si apre la home, **Then** non compare alcun testo di scadenza.

### Edge Cases

- Scadenza nel passato: si può salvare, risulta scaduta.
- Data scritta in modo non valido: non si salva.
- Tema scuro: colori leggibili anche lì.
- Cambio di mezzanotte con la home aperta: il testo si aggiorna alla riapertura.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Casella e prima riga di testo MUST essere allineate (scarto massimo 2 px), su telefono e PC.
- **FR-002**: Il riquadro MUST mostrare una barra di avanzamento oltre al conteggio.
- **FR-003**: Ogni voce MUST avere una priorità tra «Subito», «A breve» e «Quando posso»; predefinita «A breve».
- **FR-004**: La priorità MUST essere indicata sia dal colore sia dal nome.
- **FR-005**: Ogni voce MUST poter avere una scadenza, facoltativa e rimovibile, mostrata come nella US3.
- **FR-006**: Priorità e scadenza MUST impostarsi nelle Impostazioni quando si aggiunge o si modifica una voce; i campi MUST avere l'aiuto «?».
- **FR-007**: L'ordine MUST restare quello scelto dall'utente: priorità e scadenza non spostano le voci.
- **FR-008**: Le scadenze MUST NOT entrare nel calendario fiscale, nei calcoli o nelle notifiche.
- **FR-009**: La pagina delle Impostazioni MUST mostrare priorità e scadenza di ogni voce.

### Key Entities

- **Cosa da fare** (017): si aggiungono priorità e scadenza.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Scarto tra casella e testo non superiore a 2 px su tutte le voci di una riga.
- **SC-002**: Le tre priorità si distinguono anche senza colori.
- **SC-003**: Nessuno scorrimento orizzontale a 360 px, righe toccabili di almeno 44 px, contrasto del testo almeno 4,5:1.
- **SC-004**: Le voci e le spunte già presenti restano invariate al 100%.

## Assumptions

- «Oggi» è il giorno vero, non la data di prova, come per la spunta.
- Niente notifiche né ordinamento automatico.
