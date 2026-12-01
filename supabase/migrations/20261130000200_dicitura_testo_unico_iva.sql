-- Testo unico IVA (D.Lgs. 19 gennaio 2026, n. 10): si applica dal 1° gennaio 2027 (art. 171) e abroga l'art. 10
-- DPR 633/1972 (art. 170). L'esenzione delle prestazioni sanitarie è ora all'art. 37, comma 1, lett. t).
-- Le regole del motore (src/engine/regole/2027.ts) usano la nuova dicitura dal 2027: i dati di prova, generati qui
-- nel database, devono restare uguali al motore. Le fatture già emesse non cambiano (la dicitura è una fotografia).

create or replace function private.esempio_bozza(p_owner uuid, p_id uuid, p_data date, p_cliente public.clienti,
  p_attivita uuid, p_righe jsonb, p_profilo public.profilo_professionale)
returns void language plpgsql set search_path = '' as $$
declare
  pb_integrativo constant int := 400;   -- 4% (regole 2027)
  pb_iva constant int := 2200;          -- 22%
  soglia_bollo constant bigint := 7747; -- 77,47 €
  importo_bollo constant bigint := 200; -- 2,00 €
  pb_ritenuta constant int := 2000;     -- 20%
  r jsonb;
  pos int := 0;
  q int;
  prezzo bigint;
  compenso bigint;
  integrativo bigint;
  natura public.natura_iva;
  stima bigint;
  t_compensi bigint := 0;
  t_integrativo bigint := 0;
  t_imponibile bigint := 0;
  t_esente bigint := 0;
  v_iva bigint;
  v_bollo bigint;
  addebitato boolean;
  v_ritenuta bigint;
  v_totale bigint;
  diciture text[] := '{}';
begin
  insert into public.fatture (id, owner_id, data, cliente_id, attivita_id, fotografia)
  values (p_id, p_owner, p_data, p_cliente.id, p_attivita, '{}'::jsonb);

  for r in select value from jsonb_array_elements(p_righe) loop
    pos := pos + 1;
    q := coalesce((r ->> 'q')::int, 1);
    prezzo := (r ->> 'p')::bigint;
    natura := coalesce(r ->> 'n', 'esente_sanitaria')::public.natura_iva;
    if p_profilo.integrativo_compreso then
      -- scorporo: compenso unitario tale che compenso + integrativo = prezzo (scorporaIntegrativo)
      stima := round(prezzo * 10000.0 / (10000 + pb_integrativo));
      compenso := null;
      for c in 0..2 loop
        if compenso is null then
          declare
            cand bigint := stima + (array[0, -1, 1])[c + 1];
          begin
            if cand >= 0 and cand + private.percentuale(cand, pb_integrativo) = prezzo then
              compenso := cand;
            end if;
          end;
        end if;
      end loop;
      compenso := coalesce(compenso, stima);
      integrativo := private.percentuale(compenso, pb_integrativo) * q;
    else
      compenso := prezzo;
      integrativo := private.percentuale(compenso * q, pb_integrativo);
    end if;
    insert into public.righe_fattura (id, owner_id, fattura_id, posizione, descrizione, quantita, compenso,
      natura, integrativo, iva)
    values (gen_random_uuid(), p_owner, p_id, pos, coalesce(r ->> 'd', 'Prestazione professionale psicologica'),
      q, compenso, natura, integrativo, 0);
    t_compensi := t_compensi + compenso * q;
    t_integrativo := t_integrativo + integrativo;
    if natura = 'imponibile' then
      t_imponibile := t_imponibile + compenso * q + integrativo;
    else
      t_esente := t_esente + compenso * q + integrativo;
    end if;
  end loop;

  v_iva := private.percentuale(t_imponibile, pb_iva);
  v_bollo := case when t_esente > soglia_bollo then importo_bollo else 0 end;
  addebitato := v_bollo > 0 and p_profilo.bollo_a_carico = 'paziente';
  -- integrativo fuori dalla base della ritenuta (regole 2027)
  v_ritenuta := case when p_cliente.sostituto_imposta then private.percentuale(t_compensi, pb_ritenuta) else 0 end;
  v_totale := t_imponibile + v_iva + t_esente + case when addebitato then v_bollo else 0 end;

  if t_esente > 0 then
    diciture := array_append(diciture, case when extract(year from p_data) >= 2027
      then 'Operazione esente da IVA ai sensi dell''art. 37, comma 1, lett. t) del D.Lgs. 10/2026'
      else 'Operazione esente da IVA ai sensi dell''art. 10, comma 1, n. 18 del DPR 633/1972' end);
  end if;
  if v_bollo > 0 then
    diciture := array_append(diciture, 'Imposta di bollo di 2,00 € ai sensi dell''art. 13 della Tariffa allegata al DPR 642/1972');
  end if;
  if p_cliente.opposizione_sts then
    diciture := array_append(diciture,
      'Opposizione del paziente alla trasmissione dei dati al Sistema Tessera Sanitaria (art. 3 DM 31/07/2015)');
  end if;

  update public.fatture set
    totale_compensi = t_compensi,
    totale_integrativo = t_integrativo,
    imponibile_iva = t_imponibile,
    iva = v_iva,
    importo_esente = t_esente,
    bollo = v_bollo,
    bollo_addebitato = addebitato,
    ritenuta = v_ritenuta,
    totale = v_totale,
    netto = v_totale - v_ritenuta,
    dicitura = nullif(array_to_string(diciture, E'\n'), ''),
    fotografia = jsonb_build_object(
      'regole', jsonb_build_object('anno', 2027, 'aliquota_integrativo', 0.04, 'aliquota_iva', 0.22,
        'soglia_bollo', soglia_bollo, 'importo_bollo', importo_bollo, 'aliquota_ritenuta', 0.2,
        'da_verificare', jsonb_build_array('integrativoFuoriRitenuta')),
      'pagato_da', p_cliente.pagato_da,
      'esempio', true)
  where id = p_id;
end;
$$;
revoke all on function private.esempio_bozza(uuid, uuid, date, public.clienti, uuid, jsonb,
  public.profilo_professionale) from public, anon, authenticated;

