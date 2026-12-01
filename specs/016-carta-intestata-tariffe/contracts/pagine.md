# Contratto: pagine

| Indirizzo | Contenuto |
|---|---|
| `/impostazioni/attivita/` | sezione nuova «Studio e contatti»: titolo, e-mail, telefono, sito, indirizzo dello studio (con «uguale all'indirizzo fiscale» se vuoto) |
| `/consensi/tariffe/` | elenco tariffe attive (ordinabili su/giù), aggiungi, modifica, archivia; sezione «Archiviate» chiusa; importi oscurati con l'occhio; aiuto «?» sul segnaposto |
| `/consensi/carta-intestata/` | modelli per categoria (aggiungi, modifica, archivia), catalogo dei segnaposto accanto all'editor, pulsante «Foglio libero» |
| `/consensi/documento/?modello=<uuid>[&paziente=<uuid>]` | scelta modello (se manca), data e luogo, area di testo con il testo già compilato e modificabile, anteprima A4, «Stampa / Salva come PDF». L'indirizzo contiene solo identificativi |
| `/consensi/paziente/?id=` | pulsante nuovo «Documento su carta intestata»; nel registro «Documento preparato: <titolo modello>» |
| `/consensi/` | collegamenti «Tariffe» e «Carta intestata» |

Regole comuni:

- Il paziente compare con iniziali e anno; nome completo solo nel foglio.
- Il testo modificato non sopravvive a un ricaricamento della pagina (si riparte dal modello).
- L'evento `documento_preparato` si registra al primo «Stampa / Salva come PDF», non all'apertura.
- Pazienti enti: il pulsante non compare; i modelli `con_paziente = false` restano usabili dal foglio libero.
