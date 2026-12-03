-- pgTAP (specifica 017): cose da fare, vincoli, accesso solo del proprietario con aal2, restano dopo l'azzeramento.
begin;
select plan(17);

insert into auth.users (id, email) values
  ('c8111111-1111-1111-1111-111111111111', 'cose@example.test'),
  ('c8222222-2222-2222-2222-222222222222', 'altro-cose@example.test');
insert into public.user_security (owner_id, in_prova) values ('c8111111-1111-1111-1111-111111111111', true)
  on conflict (owner_id) do update set in_prova = true;
create temp table t_claims as select
  json_build_object('sub', 'c8111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal2',
    'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text as io,
  json_build_object('sub', 'c8222222-2222-2222-2222-222222222222', 'role', 'authenticated', 'aal', 'aal2',
    'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text as altro;
grant select on t_claims to authenticated;

select set_config('request.jwt.claims', (select io from t_claims), true);
set local role authenticated;
select lives_ok($$insert into public.cose_da_fare (id, testo, ordine) values ('c8000000-0000-0000-0000-0000000000a1', 'Affitto stanza', 1)$$, 'si aggiunge');
select throws_ok($$insert into public.cose_da_fare (id, testo) values (gen_random_uuid(), 'AFFITTO stanza')$$, '23505', null, 'niente doppioni');
select throws_ok($$insert into public.cose_da_fare (id, testo) values (gen_random_uuid(), '')$$, '23514', null, 'testo non vuoto');
select throws_ok($$insert into public.cose_da_fare (id, testo) values (gen_random_uuid(), ' x ')$$, '23514', null, 'niente spazi esterni');
select throws_ok($$insert into public.cose_da_fare (id, testo) values (gen_random_uuid(), repeat('x', 121))$$, '23514', null, 'al massimo 120 caratteri');
select is((select priorita || coalesce(scadenza::text, '') from public.cose_da_fare), 'breve', 'parte «A breve» e senza scadenza');
select throws_ok($$insert into public.cose_da_fare (id, testo, priorita) values (gen_random_uuid(), 'x', 'urgente')$$, '23514', null, 'solo le tre priorità');
select throws_ok($$insert into public.cose_da_fare (id, testo, priorita) values (gen_random_uuid(), 'x', null)$$, '23502', null, 'priorità obbligatoria');
update public.cose_da_fare set fatta_il = '2026-12-03';
select is((select versione from public.cose_da_fare), 2, 'la spunta alza la versione');

update public.cose_da_fare set priorita = 'subito', scadenza = '2027-01-20';
select is((select priorita || scadenza::text from public.cose_da_fare), 'subito2027-01-20', 'priorità e scadenza si cambiano');

-- Un altro utente
select set_config('request.jwt.claims', (select altro from t_claims), true);
select is((select count(*)::int from public.cose_da_fare), 0, 'un altro utente non legge');
select lives_ok($$insert into public.cose_da_fare (id, testo) values (gen_random_uuid(), 'Affitto stanza')$$, 'lo stesso testo vale per utenti diversi');
select throws_ok($$insert into public.cose_da_fare (id, owner_id, testo) values (gen_random_uuid(), 'c8111111-1111-1111-1111-111111111111', 'x')$$, '42501', null, 'un altro utente non scrive');

-- Senza secondo fattore
select set_config('request.jwt.claims', json_build_object('sub', 'c8111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal1')::text, true);
select is((select count(*)::int from public.cose_da_fare), 0, 'senza secondo fattore non si legge');

-- Azzeramento dei dati di prova: restano. Poi l'utente elimina la sua.
select set_config('request.jwt.claims', (select io from t_claims), true);
select public.azzera_dati_prova('AZZERA');
select is((select count(*)::int from public.cose_da_fare), 1, 'restano dopo l''azzeramento');
delete from public.cose_da_fare;
select is((select count(*)::int from public.cose_da_fare), 0, 'il proprietario elimina');

reset role;
set local role anon;
select throws_ok($$select count(*) from public.cose_da_fare$$, '42501', null, 'anonimo escluso');

select * from finish();
rollback;
