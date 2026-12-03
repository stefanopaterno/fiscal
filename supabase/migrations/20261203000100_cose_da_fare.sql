-- Specifica 017: cose da fare in home, uguali su tutti i dispositivi. Sono promemoria veri dell'utente, non dati
-- di prova: azzera_dati_prova e cancella_dati_prova non toccano questa tabella (FR-010).
create table public.cose_da_fare (
  id            uuid primary key,
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  versione      int  not null default 1,
  creato_il     timestamptz not null default now(),
  aggiornato_il timestamptz not null default now(),
  testo         text not null check (length(testo) between 1 and 120 and testo = trim(testo)),
  ordine        int  not null default 0,
  -- vuota = da fare
  fatta_il      date
);
create unique index cose_da_fare_testo on public.cose_da_fare (owner_id, lower(testo));
select private.applica_regole_tabella('cose_da_fare');
