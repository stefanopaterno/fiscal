-- Specifica 018: priorità (predefinita «A breve», anche per le voci già presenti) e scadenza facoltativa.
alter table public.cose_da_fare
  add column priorita text not null default 'breve' check (priorita in ('subito', 'breve', 'calma')),
  add column scadenza date;
