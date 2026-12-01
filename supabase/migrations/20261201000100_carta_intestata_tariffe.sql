-- Specifica 016 (costituzione 2.11.0): dati dello studio, listino tariffe, modelli di carta intestata.
--  * profilo_professionale: titolo, contatti, sito e indirizzo dello studio (tutti facoltativi);
--  * tariffe: listino dell'utente usato solo nel modulo di consenso (mai in fattura né nei calcoli);
--  * modelli_documento: testi generici dell'utente con segnaposto, senza dati di pazienti;
--  * eventi_consensi: azione «documento_preparato» con il solo modello. Il testo compilato NON si salva mai.
-- L'utente non cancella tariffe né modelli: li archivia. L'azzeramento dei dati di prova li cancella.

-- 1) Dati dello studio
alter table public.profilo_professionale
  add column titolo text check (titolo is null or length(trim(titolo)) between 1 and 20),
  add column email text check (email is null or (length(email) <= 120 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')),
  add column telefono text check (telefono is null or telefono ~ '^\+?[0-9][0-9 ./-]{5,19}$'),
  add column sito text check (sito is null or (length(sito) <= 120 and sito ~ '^https?://[^\s]+$')),
  add column studio_indirizzo text check (studio_indirizzo is null or length(trim(studio_indirizzo)) between 1 and 120),
  add column studio_cap text check (studio_cap is null or studio_cap ~ '^[0-9]{5}$'),
  add column studio_comune text check (studio_comune is null or length(trim(studio_comune)) between 1 and 80),
  add column studio_provincia text check (studio_provincia is null or studio_provincia ~ '^[A-Z]{2}$');

-- 2) Listino tariffe
create type public.modalita_tariffa as enum ('presenza', 'online', 'entrambe');

create table public.tariffe (
  id                uuid primary key,
  owner_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  versione          int  not null default 1,
  creato_il         timestamptz not null default now(),
  aggiornato_il     timestamptz not null default now(),
  nome              text not null check (length(trim(nome)) between 1 and 120),
  importo_centesimi int  not null check (importo_centesimi > 0 and importo_centesimi <= 10000000),
  durata_minuti     int  check (durata_minuti between 1 and 600),
  modalita          public.modalita_tariffa not null default 'entrambe',
  sanitaria         boolean not null default true,
  descrizione       text check (descrizione is null or length(descrizione) <= 200),
  ordine            int  not null default 0,
  archiviata        boolean not null default false
);
create unique index tariffe_nome_attive on public.tariffe (owner_id, lower(trim(nome))) where not archiviata;
select private.applica_regole_tabella('tariffe');
revoke delete on public.tariffe from authenticated;

-- 3) Modelli di carta intestata
create type public.categoria_documento as enum
  ('attestazione', 'certificato', 'relazione', 'indicazioni', 'invio', 'libero', 'altro');

create table public.modelli_documento (
  id            uuid primary key,
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  versione      int  not null default 1,
  creato_il     timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  titolo        text not null check (length(trim(titolo)) between 1 and 120),
  categoria     public.categoria_documento not null,
  testo         text not null check (length(testo) between 1 and 60000),
  con_paziente  boolean not null default true,
  ordine        int  not null default 0,
  archiviato    boolean not null default false
);
select private.applica_regole_tabella('modelli_documento');
revoke delete on public.modelli_documento from authenticated;

-- 4) Evento senza contenuti
alter type public.azione_consenso add value if not exists 'documento_preparato';
-- "no action": la chiusura dell'account cancella eventi e modelli a cascata nella stessa istruzione
alter table public.eventi_consensi add column modello_documento_id uuid references public.modelli_documento (id);

-- 5) Azzeramento dei dati di prova: come il 27/11, più carta intestata e tariffe
create or replace function public.azzera_dati_prova(p_conferma text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  io uuid := auth.uid();
  file_documenti text[];
  file_consensi text[];
  file_giustificativi text[];
  conteggi jsonb := '{}'::jsonb;
  n int;
begin
  if io is null or (select auth.jwt() ->> 'aal') is distinct from 'aal2' or not private.accesso_completo_valido() then
    raise exception 'accesso_negato' using errcode = '42501';
  end if;
  perform private.richiedi_prova();
  if p_conferma is distinct from 'AZZERA' then
    raise exception 'conferma_mancante' using errcode = 'P0001', detail = 'Scrivi AZZERA in maiuscolo per confermare.';
  end if;

  -- File da togliere dallo storage (prima di cancellare le righe che li indicano)
  select coalesce(array_agg(p), '{}') into file_documenti from (
    select d.file_percorso as p from public.documenti d where d.owner_id = io and d.tipo <> 'cu'
    union all
    select v.file_percorso from public.documenti_versioni v join public.documenti d on d.id = v.documento_id
      where d.owner_id = io and d.tipo <> 'cu'
  ) x;
  select coalesce(array_agg(p), '{}') into file_consensi from (
    select c.file_percorso as p from public.consensi c where c.owner_id = io and c.file_percorso is not null
    union all
    select m.file_percorso from public.modelli_consenso m where m.owner_id = io and m.file_percorso is not null
  ) x;
  select coalesce(array_agg(io::text || '/' || id::text), '{}') into file_giustificativi from (
    select s.id from public.spese s where s.owner_id = io and s.ha_giustificativo
    union all
    select o.id from public.oneri_personali o where o.owner_id = io and o.ha_giustificativo
  ) x;

  perform set_config('fiscal.operazione', 'cancella_prova', true);

  -- Anni chiusi per primi: altrimenti i loro dati restano protetti
  delete from public.eventi_anno where owner_id = io;
  delete from public.checklist_anno where owner_id = io;
  delete from public.scadenze_utente where owner_id = io;
  delete from public.richieste_commercialista where owner_id = io;
  delete from public.pacchetti where owner_id = io;
  delete from public.modelli_pacchetto where owner_id = io;
  delete from public.dichiarazioni where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('dichiarazioni', n);

  -- Fatture, incassi, salvadanaio
  delete from public.salvadanaio where owner_id = io;
  delete from public.incassi where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('incassi', n);
  delete from public.righe_fattura r using public.fatture f where r.fattura_id = f.id and f.owner_id = io;
  delete from public.fatture where owner_id = io and fattura_rif_id is not null;
  delete from public.fatture where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('fatture', n);

  -- Consensi e rubrica
  delete from public.eventi_consensi where owner_id = io;
  delete from public.firmatari_consenso where owner_id = io;
  delete from public.consensi where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('consensi', n);
  delete from public.modelli_consenso where owner_id = io;
  delete from public.tipi_consenso where owner_id = io;
  -- Carta intestata e listino tariffe (specifica 016), dopo gli eventi che indicano i modelli
  delete from public.modelli_documento where owner_id = io;
  delete from public.tariffe where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('tariffe', n);
  delete from public.clienti where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('clienti', n);

  -- Spese, beni, oneri, versamenti, dati dell'anno, previsioni
  delete from public.spese where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('spese', n);
  delete from public.beni where owner_id = io;
  delete from public.oneri_personali where owner_id = io;
  delete from public.versamenti_previdenza where owner_id = io;
  delete from public.versamenti_imposte where owner_id = io;
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('versamenti_imposte', n);
  delete from public.dati_anno where owner_id = io;
  delete from public.previsioni_salvate where owner_id = io;
  delete from public.ipotesi_previsione where owner_id = io;

  -- Documenti (tranne le CU) e registro dei parametri
  delete from public.eventi_documenti e using public.documenti d where e.documento_id = d.id and d.owner_id = io and d.tipo <> 'cu';
  delete from public.collegamenti_documenti where owner_id = io;
  delete from public.documenti_versioni v using public.documenti d where v.documento_id = d.id and d.owner_id = io and d.tipo <> 'cu';
  delete from public.documenti where owner_id = io and tipo <> 'cu';
  get diagnostics n = row_count; conteggi := conteggi || jsonb_build_object('documenti', n);
  delete from public.aggiornamenti_parametri where owner_id = io and annulla_id is not null;
  delete from public.aggiornamenti_parametri where owner_id = io;
  delete from public.importazioni_parametri where owner_id = io;

  -- Profilo e attività d'esempio mai modificati (non sono dati dell'utente) e segni dei dati d'esempio
  perform private.cancella_dati_esempio();

  perform set_config('fiscal.operazione', '', true);
  return jsonb_build_object(
    'conteggi', conteggi,
    'file', jsonb_build_object(
      'documenti', to_jsonb(file_documenti),
      'consensi', to_jsonb(file_consensi),
      'giustificativi', to_jsonb(file_giustificativi)
    )
  );
end;
$$;
revoke all on function public.azzera_dati_prova(text) from public, anon;
grant execute on function public.azzera_dati_prova(text) to authenticated;
