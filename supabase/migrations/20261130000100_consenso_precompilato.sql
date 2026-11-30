-- Specifica 005, emendamento 2026-11-30 (US6, FR-019…FR-025; costituzione 2.10.0):
-- modulo di consenso precompilato dal testo dell'utente.
--  * clienti.luogo_nascita: facoltativo, solo persone fisiche, usato solo dal modulo di consenso (FR-024);
--  * modelli_consenso.testo: testo dell'utente con segnaposto {{...}} (FR-019);
--  * evento «modulo_preparato» nel registro, senza contenuti (FR-025).
-- I dati di genitori e tutori scritti per la stampa NON hanno colonne: non si salvano (FR-023).

alter table public.clienti
  add column luogo_nascita text
    check (luogo_nascita is null or length(trim(luogo_nascita)) between 1 and 80),
  add constraint clienti_luogo_nascita_solo_persone
    check (luogo_nascita is null or tipo = 'persona_fisica');

alter table public.modelli_consenso
  add column testo text check (testo is null or length(testo) between 1 and 60000);

alter type public.azione_consenso add value if not exists 'modulo_preparato';
