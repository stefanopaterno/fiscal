# Contratto: segnaposto aggiunti al catalogo

Validi nei modelli di consenso e nei modelli di carta intestata. Un segnaposto senza dato diventa una riga vuota.

## Professionista

| Segnaposto | Valore |
|---|---|
| `{{professionista.titolo}}` | «Dott.ssa» |
| `{{professionista.nome_con_titolo}}` | «Dott.ssa Maria Rossi» (senza titolo se manca) |
| `{{professionista.email}}` | e-mail di contatto |
| `{{professionista.telefono}}` | telefono |
| `{{professionista.sito}}` | sito senza `https://` |
| `{{professionista.studio_completo}}` | indirizzo dello studio, CAP, comune (provincia); se vuoto, indirizzo fiscale |

## Tariffe (solo righe proprie)

| Segnaposto | Valore |
|---|---|
| `{{tariffe.presenza}}` | tariffe attive con modalità `presenza` o `entrambe` |
| `{{tariffe.online}}` | tariffe attive con modalità `online` o `entrambe` |
| `{{tariffe.tutte}}` | tutte le tariffe attive |

Formato di ogni riga, nell'ordine scelto dall'utente (la casella ☐ serve a barrare la prestazione concordata):

```text
- ☐ Supporto psicologico individuale (50 minuti): 50 €
- ☐ Tutoraggio specialistico per gli apprendimenti: 30 € (soggetta a IVA, non detraibile come spesa sanitaria)
```

Importi in formato italiano (`52,50 €`, senza decimali se interi). La nota della tariffa, se presente, segue tra
parentesi. Nessuna tariffa → riga vuota.

## Documento

| Segnaposto | Valore |
|---|---|
| `{{documento.data}}` | data del documento (oggi, modificabile) gg/mm/aaaa |
| `{{documento.luogo}}` | luogo (predefinito: comune dello studio) |

I segnaposto del paziente (`paziente.*`) restano quelli della 005; nella carta intestata non esistono `firmatario.*`,
`genitore*.*`, `tutore.*`, `casella.*` (segnalati come non disponibili in quel tipo di modello).
