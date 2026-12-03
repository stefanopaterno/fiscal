# Feature Specification: Tema scuro la sera

**Feature Branch**: `019-tema-serale`

**Created**: 2026-12-03

**Status**: Implementata, da pubblicare (2026-12-03)

**Input**: User description: "imposti che dalle 18 della sera fino alla mattina delle 9 si vede in dark mode"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tema secondo l'ora (Priority: P1)

Fiscal è scuro dalle 18:00 alle 9:00 e chiaro dalle 9:00 alle 18:00, senza toccare nulla.

**Why this priority**: è la richiesta.

**Independent Test**: aprire l'app alle 17:59 e attendere le 18:00: diventa scura da sola.

**Acceptance Scenarios**:

1. **Given** le 8:59 o le 18:00, **When** si apre l'app, **Then** è scura.
2. **Given** le 9:00 o le 17:59, **When** si apre l'app, **Then** è chiara.
3. **Given** l'app aperta, **When** scattano le 18:00 o le 9:00, **Then** il tema cambia entro un minuto, senza ricaricare e senza perdere i dati scritti nei campi.

---

### User Story 2 - Cambio a mano (Priority: P2)

Il pulsante luna/sole resta: la scelta vale fino al cambio successivo (9:00 o 18:00), poi torna l'orario.

**Why this priority**: il pulsante esiste già e deve avere un comportamento chiaro.

**Independent Test**: alle 20 passare al chiaro, ricaricare (resta chiaro), arrivare alle 9 e poi alle 18: scuro.

**Acceptance Scenarios**:

1. **Given** le 20:00, **When** si passa al chiaro e si ricarica, **Then** resta chiaro fino alle 9:00; alle 18:00 torna scuro.
2. **Given** una scelta salvata prima di questa funzione, **When** si apre l'app, **Then** vale l'orario.

### Edge Cases

- Cambio dell'ora legale: conta l'orologio del dispositivo.
- App in secondo piano a cavallo del cambio: il tema si aggiorna al ritorno.
- Stampa con il tema scuro: si stampa sempre con i colori chiari.
- Memoria del dispositivo non disponibile: vale l'orario; il cambio a mano non si conserva.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Il tema MUST essere scuro dalle 18:00 (comprese) alle 9:00 (escluse), ora del dispositivo, e chiaro altrimenti, in tutte le pagine dell'app.
- **FR-002**: Il cambio MUST avvenire entro un minuto con l'app aperta, o al ritorno in primo piano.
- **FR-003**: La scelta a mano MUST valere fino al cambio successivo, su quel dispositivo, anche dopo una ricarica.
- **FR-004**: Le stampe MUST usare i colori chiari.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Tema corretto agli orari 8:59, 9:00, 17:59 e 18:00 nel 100% dei casi.
- **SC-002**: Nessun tocco necessario per avere il tema giusto.

## Assumptions

- Orari fissi, non configurabili.
- Vale l'orario anche se il dispositivo è impostato diversamente: emendamento 2.11.1 della costituzione (principio VI).
- La pagina di cortesia pubblica non cambia.
