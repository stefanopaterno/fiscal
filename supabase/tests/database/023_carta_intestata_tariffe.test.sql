-- pgTAP (specifica 016): dati dello studio nel profilo, listino tariffe, modelli di carta intestata,
-- evento «documento preparato» senza contenuti, nessuna cancellazione da parte dell'utente, azzeramento.
begin;
select plan(24);

insert into auth.users (id, email) values ('c7111111-1111-1111-1111-111111111111', 'studio@example.test');
insert into auth.users (id, email) values ('c7222222-2222-2222-2222-222222222222', 'altro@example.test');
insert into public.user_security (owner_id, in_prova) values ('c7111111-1111-1111-1111-111111111111', true)
  on conflict (owner_id) do update set in_prova = true;
select set_config('request.jwt.claims', json_build_object('sub', 'c7111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal2',
  'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text, true);
set local role authenticated;

-- Profilo: dati dello studio (data-model.md, profilo_professionale.*)
select lives_ok(
  $$insert into public.profilo_professionale (id, nome, cognome, titolo, email, telefono, sito,
      studio_indirizzo, studio_cap, studio_comune, studio_provincia)
    values ('c7000000-0000-0000-0000-0000000000a1', 'Maria', 'Rossi', 'Dott.ssa', 'studio@example.test', '+39 333 123 4567',
      'https://example.test', 'Via Roma 1', '00100', 'Roma', 'RM')$$,
  'il profilo accetta i dati dello studio');
select throws_ok($$update public.profilo_professionale set email = 'non-una-mail'$$, '23514', null, 'e-mail scritta male');
select throws_ok($$update public.profilo_professionale set telefono = 'abc'$$, '23514', null, 'telefono scritto male');
select throws_ok($$update public.profilo_professionale set sito = 'example.test'$$, '23514', null, 'il sito inizia con http(s)://');
select throws_ok($$update public.profilo_professionale set titolo = repeat('x', 21)$$, '23514', null, 'titolo al massimo 20 caratteri');
select throws_ok($$update public.profilo_professionale set studio_cap = '123'$$, '23514', null, 'CAP dello studio di 5 cifre');
select throws_ok($$update public.profilo_professionale set studio_provincia = 'rm'$$, '23514', null, 'provincia dello studio in maiuscolo');

-- Tariffe
select lives_ok(
  $$insert into public.tariffe (id, nome, importo_centesimi, durata_minuti, modalita, sanitaria, ordine)
    values ('c7000000-0000-0000-0000-0000000000b1', 'Seduta individuale', 5000, 50, 'entrambe', true, 1)$$,
  'una tariffa si inserisce');
select throws_ok(
  $$insert into public.tariffe (id, nome, importo_centesimi) values (gen_random_uuid(), 'seduta INDIVIDUALE', 6000)$$,
  '23505', null, 'due tariffe attive non hanno lo stesso nome');
select throws_ok($$insert into public.tariffe (id, nome, importo_centesimi) values (gen_random_uuid(), 'Zero', 0)$$,
  '23514', null, 'importo maggiore di zero');
select throws_ok($$insert into public.tariffe (id, nome, importo_centesimi, durata_minuti) values (gen_random_uuid(), 'Lunga', 100, 601)$$,
  '23514', null, 'durata al massimo 600 minuti');
select throws_ok($$insert into public.tariffe (id, nome, importo_centesimi, modalita) values (gen_random_uuid(), 'Strana', 100, 'telefono')$$,
  '22P02', null, 'modalità solo presenza, online o entrambe');
update public.tariffe set archiviata = true where id = 'c7000000-0000-0000-0000-0000000000b1';
select lives_ok(
  $$insert into public.tariffe (id, nome, importo_centesimi) values (gen_random_uuid(), 'Seduta individuale', 5500)$$,
  'archiviata la vecchia, il nome si può riusare');
select throws_ok($$delete from public.tariffe$$, '42501', null, 'l''utente non cancella le tariffe: le archivia');

-- Modelli di carta intestata
select lives_ok(
  $$insert into public.modelli_documento (id, titolo, categoria, testo)
    values ('c7000000-0000-0000-0000-0000000000c1', 'Attestazione di presenza', 'attestazione',
            'Si attesta che {{paziente.nome_completo}} è stato presente il {{documento.data}}.')$$,
  'un modello di carta intestata si inserisce');
select throws_ok($$insert into public.modelli_documento (id, titolo, categoria, testo) values (gen_random_uuid(), 'X', 'ricetta', 'x')$$,
  '22P02', null, 'categoria solo tra quelle previste (niente ricette)');
select throws_ok($$insert into public.modelli_documento (id, titolo, categoria, testo) values (gen_random_uuid(), 'Vuoto', 'libero', '')$$,
  '23514', null, 'il testo non è vuoto');
select throws_ok($$delete from public.modelli_documento$$, '42501', null, 'l''utente non cancella i modelli: li archivia');

-- Evento senza contenuti
select lives_ok(
  $$insert into public.eventi_consensi (id, azione, modello_documento_id)
    values (gen_random_uuid(), 'documento_preparato', 'c7000000-0000-0000-0000-0000000000c1')$$,
  'la preparazione del documento si registra con il solo modello');

-- Isolamento: un altro utente non vede nulla
select set_config('request.jwt.claims', json_build_object('sub', 'c7222222-2222-2222-2222-222222222222', 'role', 'authenticated', 'aal', 'aal2',
  'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text, true);
select is((select count(*) from public.tariffe), 0::bigint, 'un altro utente non vede le tariffe');
select is((select count(*) from public.modelli_documento), 0::bigint, 'un altro utente non vede i modelli');

-- Senza secondo fattore niente
select set_config('request.jwt.claims', json_build_object('sub', 'c7111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal1')::text, true);
select is((select count(*) from public.tariffe), 0::bigint, 'senza secondo fattore le tariffe non si vedono');

-- Azzeramento dei dati di prova
select set_config('request.jwt.claims', json_build_object('sub', 'c7111111-1111-1111-1111-111111111111', 'role', 'authenticated', 'aal', 'aal2',
  'amr', json_build_array(json_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint)))::text, true);
select lives_ok($$select public.azzera_dati_prova('AZZERA')$$, 'l''azzeramento funziona con tariffe, modelli ed eventi');
select is((select count(*) from public.tariffe) + (select count(*) from public.modelli_documento), 0::bigint,
  'l''azzeramento cancella tariffe e modelli di carta intestata');

select * from finish();
rollback;
