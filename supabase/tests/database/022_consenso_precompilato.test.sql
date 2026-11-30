-- pgTAP (specifica 005, US6): luogo di nascita solo per persone, testo del modello, evento senza contenuti.
begin;
select plan(5);

insert into auth.users (id, email) values ('c6111111-1111-1111-1111-111111111111', 'modulo@example.test');
select set_config('request.jwt.claims', json_build_object('sub', 'c6111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal2',
  'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text, true);
set local role authenticated;

select lives_ok(
  $$insert into public.clienti (id, tipo, nome, cognome, codice_fiscale, luogo_nascita)
    values ('c6000000-0000-0000-0000-00000000000a', 'persona_fisica', 'Anna', 'Verdi', 'VRDNNA85T52H501X', 'Roma')$$,
  'una persona fisica ha il luogo di nascita');
select throws_ok(
  $$insert into public.clienti (id, tipo, denominazione, partita_iva, luogo_nascita)
    values (gen_random_uuid(), 'ente', 'Scuola', '01234567890', 'Roma')$$,
  '23514', null, 'un ente non ha luogo di nascita');

insert into public.tipi_consenso (id, nome) values ('c6000000-0000-0000-0000-0000000000f1', 'Percorso in presenza');
select lives_ok(
  $$insert into public.modelli_consenso (id, genere, tipo_consenso_id, titolo, versione_testo, in_vigore_dal, testo)
    values (gen_random_uuid(), 'consenso', 'c6000000-0000-0000-0000-0000000000f1', 'In presenza', '1.0', current_date,
            'Io, {{paziente.nome_completo}}, acconsento.')$$,
  'il modello può avere il testo con segnaposto');
select throws_ok(
  $$insert into public.modelli_consenso (id, genere, tipo_consenso_id, titolo, versione_testo, in_vigore_dal, testo)
    values (gen_random_uuid(), 'consenso', 'c6000000-0000-0000-0000-0000000000f1', 'Vuoto', '2.0', current_date, '')$$,
  '23514', null, 'il testo, se c''è, non è vuoto');
select lives_ok(
  $$insert into public.eventi_consensi (id, azione, cliente_id) values (gen_random_uuid(), 'modulo_preparato', 'c6000000-0000-0000-0000-00000000000a')$$,
  'la preparazione del modulo si registra senza contenuti');

select * from finish();
rollback;
