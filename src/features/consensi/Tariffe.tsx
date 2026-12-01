'use client';

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Button,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  tokens,
} from '@fluentui/react-components';
import { ArrowDown20Regular, ArrowUp20Regular, Edit20Regular } from '@fluentui/react-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { importoTariffa, NOTA_NON_SANITARIA, rigaTariffa, type Modalita } from '@/engine/consensi/tariffe';
import { centesimiInTesto, euroInCentesimi } from '@/engine/importi';
import { ImportoNascosto } from '@/ui/ImportoNascosto';
import { CampoScelta, CampoTesto, Griglia, Scheda } from '@/ui/Moduli';
import { leggiTariffe, riordinaTariffe, salvaTariffa, type RigaTariffa } from './dati-carta';

/**
 * Listino tariffe (specifica 016, US2, FR-005…FR-009). Serve SOLO a scrivere l'elenco nel modulo di consenso
 * con {{tariffe.presenza}}, {{tariffe.online}} o {{tariffe.tutte}}: non cambia le fatture. Le tariffe non si
 * cancellano, si archiviano. Gli importi rispettano l'occhio.
 */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXL, minWidth: 0 },
  elenco: { listStyle: 'none', margin: 0, padding: 0 },
  voce: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalM} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    flexWrap: 'wrap',
  },
  testo: { display: 'flex', flexDirection: 'column', gap: '2px', flexGrow: 1, minWidth: '200px' },
  riga: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalXS },
  nota: { color: tokens.colorNeutralForeground3 },
  importo: { fontVariantNumeric: 'tabular-nums' },
  comandi: { display: 'flex', gap: tokens.spacingHorizontalXS, flexWrap: 'wrap' },
  pulsante: { minHeight: '44px', minWidth: '44px' },
  azioni: { display: 'flex', gap: tokens.spacingHorizontalM, flexWrap: 'wrap' },
  codice: { fontFamily: tokens.fontFamilyMonospace },
});

const ETICHETTE_MODALITA: Record<Modalita, string> = {
  entrambe: 'In presenza e online',
  presenza: 'Solo in presenza',
  online: 'Solo online',
};

type Modulo = {
  id?: string;
  versione?: number;
  nome: string;
  importo: string;
  durata: string;
  modalita: Modalita;
  natura: 'sanitaria' | 'non_sanitaria';
  descrizione: string;
};
const VUOTO: Modulo = { nome: '', importo: '', durata: '', modalita: 'entrambe', natura: 'sanitaria', descrizione: '' };

function errori(m: Modulo) {
  const e: Partial<Record<'nome' | 'importo' | 'durata', string>> = {};
  if (!m.nome.trim()) e.nome = 'Scrivi il nome della prestazione.';
  const c = euroInCentesimi(m.importo);
  if (!m.importo.trim()) e.importo = "Scrivi l'importo.";
  else if (c === null || c <= 0) e.importo = 'Scrivi un importo in euro, per esempio 50 o 52,50.';
  if (m.durata.trim() && !(/^\d+$/.test(m.durata.trim()) && +m.durata >= 1 && +m.durata <= 600))
    e.durata = 'Minuti, da 1 a 600 (o lascia vuoto).';
  return e;
}

export function Tariffe() {
  const s = useStili();
  const [tariffe, setTariffe] = useState<RigaTariffa[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [esito, setEsito] = useState<string | null>(null);
  const [modulo, setModulo] = useState<Modulo>(VUOTO);
  const [provato, setProvato] = useState(false);
  const [invio, setInvio] = useState(false);
  const ancora = useRef<HTMLDivElement>(null);

  const ricarica = useCallback(
    () => leggiTariffe().then(setTariffe, () => setErrore('Non riesco a leggere le tariffe: controlla la connessione e riprova.')),
    [],
  );
  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  if (!tariffe && !errore) return <Spinner label="Carico…" />;
  const attive = (tariffe ?? []).filter((t) => !t.archiviata);
  const archiviate = (tariffe ?? []).filter((t) => t.archiviata);
  const err = errori(modulo);
  const cambia = <K extends keyof Modulo>(k: K) => (v: Modulo[K]) => setModulo((m) => ({ ...m, [k]: v }));

  const fatto = async (messaggio: string) => {
    setEsito(messaggio);
    setErrore(null);
    await ricarica();
  };
  const fallito = (e: unknown) =>
    setErrore(/doppione/.test((e as Error).message) ? 'Esiste già una tariffa in uso con questo nome.' : 'Non sono riuscito a salvare: riprova.');

  async function sposta(i: number, verso: -1 | 1) {
    const nuove = [...attive];
    const [t] = nuove.splice(i, 1);
    nuove.splice(i + verso, 0, t!);
    try {
      await riordinaTariffe(nuove);
      await fatto('Ordine aggiornato.');
    } catch (e) {
      fallito(e);
    }
  }

  async function salva() {
    setProvato(true);
    if (Object.keys(err).length) return;
    setInvio(true);
    try {
      await salvaTariffa({
        id: modulo.id,
        versione: modulo.versione,
        nome: modulo.nome,
        importo_centesimi: euroInCentesimi(modulo.importo)!,
        durata_minuti: modulo.durata.trim() ? Number(modulo.durata) : null,
        modalita: modulo.modalita,
        sanitaria: modulo.natura === 'sanitaria',
        descrizione: modulo.descrizione,
        ...(modulo.id ? {} : { ordine: attive.length + 1 }),
      });
      const eraModifica = !!modulo.id;
      setModulo(VUOTO);
      setProvato(false);
      await fatto(eraModifica ? 'Tariffa aggiornata.' : 'Tariffa aggiunta.');
    } catch (e) {
      fallito(e);
    } finally {
      setInvio(false);
    }
  }

  const modifica = (t: RigaTariffa) => {
    setModulo({
      id: t.id,
      versione: t.versione,
      nome: t.nome,
      importo: centesimiInTesto(t.importo_centesimi),
      durata: t.durata_minuti ? String(t.durata_minuti) : '',
      modalita: t.modalita,
      natura: t.sanitaria ? 'sanitaria' : 'non_sanitaria',
      descrizione: t.descrizione ?? '',
    });
    setProvato(false);
    ancora.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const archivia = (t: RigaTariffa, archiviata: boolean) =>
    salvaTariffa({ ...t, archiviata, ...(archiviata ? {} : { ordine: attive.length + 1 }) })
      .then(() => fatto(archiviata ? 'Tariffa archiviata: non compare più nei consensi.' : 'Tariffa di nuovo in uso.'))
      .catch(fallito);

  return (
    <div className={s.colonna}>
      {errore ? (
        <MessageBar intent="error">
          <MessageBarBody>{errore}</MessageBarBody>
        </MessageBar>
      ) : null}
      {esito ? (
        <MessageBar intent="success">
          <MessageBarBody>{esito}</MessageBarBody>
        </MessageBar>
      ) : null}

      <Scheda
        titolo="Tariffe in uso"
        aiuto={{
          argomento: 'tariffe in uso',
          testo:
            'Le prestazioni che offri, nell\'ordine in cui compaiono nel consenso. Cambi un prezzo qui e tutti i consensi preparati dopo lo riportano già aggiornato.',
          dettaglio:
            'Nel testo del modello di consenso scrivi, su una riga da sola, {{tariffe.presenza}}, {{tariffe.online}} oppure {{tariffe.tutte}}: Fiscal la sostituisce con l\'elenco. Le fatture non cambiano: l\'importo in fattura lo scrivi sempre tu.',
        }}
      >
        {!attive.length ? <Text>Nessuna tariffa in uso. Aggiungine una qui sotto.</Text> : null}
        <ul className={s.elenco}>
          {attive.map((t, i) => (
            <li key={t.id} className={s.voce}>
              <div className={s.testo}>
                <div className={s.riga}>
                  <Text weight="semibold">{t.nome}</Text>
                  <Text className={s.importo}>
                    <ImportoNascosto valore={importoTariffa(t.importo_centesimi)} />
                  </Text>
                  {t.durata_minuti ? <Text className={s.nota}>· {t.durata_minuti} minuti</Text> : null}
                </div>
                <div className={s.riga}>
                  <Badge appearance="tint" color="informative">
                    {ETICHETTE_MODALITA[t.modalita]}
                  </Badge>
                  {t.sanitaria ? (
                    <Badge appearance="tint" color="success">
                      Sanitaria, esente IVA
                    </Badge>
                  ) : (
                    <Badge appearance="tint" color="warning">
                      Con IVA
                    </Badge>
                  )}
                </div>
                {t.descrizione ? (
                  <Text size={200} className={s.nota}>
                    {t.descrizione}
                  </Text>
                ) : null}
              </div>
              <div className={s.comandi}>
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<ArrowUp20Regular />}
                  aria-label={`Sposta su ${t.nome}`}
                  title="Sposta su"
                  disabled={i === 0}
                  onClick={() => void sposta(i, -1)}
                />
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<ArrowDown20Regular />}
                  aria-label={`Sposta giù ${t.nome}`}
                  title="Sposta giù"
                  disabled={i === attive.length - 1}
                  onClick={() => void sposta(i, 1)}
                />
                <Button appearance="subtle" className={s.pulsante} icon={<Edit20Regular />} onClick={() => modifica(t)}>
                  Modifica
                </Button>
                <Button className={s.pulsante} onClick={() => void archivia(t, true)}>
                  Archivia
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {archiviate.length ? (
          <Accordion collapsible>
            <AccordionItem value="archiviate">
              <AccordionHeader>Archiviate ({archiviate.length})</AccordionHeader>
              <AccordionPanel>
                <ul className={s.elenco}>
                  {archiviate.map((t) => (
                    <li key={t.id} className={s.voce}>
                      <div className={s.testo}>
                        <div className={s.riga}>
                          <Text>{t.nome}</Text>
                          <Text className={s.nota}>
                            <ImportoNascosto valore={importoTariffa(t.importo_centesimi)} />
                          </Text>
                        </div>
                      </div>
                      <Button className={s.pulsante} onClick={() => void archivia(t, false)}>
                        Rimetti in uso
                      </Button>
                    </li>
                  ))}
                </ul>
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        ) : null}
      </Scheda>

      <div ref={ancora} />
      <Scheda
        titolo={modulo.id ? 'Modifica la tariffa' : 'Aggiungi una tariffa'}
        aiuto={{
          argomento: 'tariffa',
          testo: 'Nome, prezzo e, se vuoi, durata. Scegli se vale in presenza, online o entrambe, e se è una prestazione sanitaria.',
        }}
      >
        <Griglia>
          <CampoTesto
            etichetta="Prestazione"
            obbligatorio
            lunghezzaMax={120}
            valore={modulo.nome}
            onChange={cambia('nome')}
            errore={provato ? err.nome : undefined}
            aiuto={{ argomento: 'prestazione', testo: 'Come la scrivi nel consenso.', esempio: 'Supporto psicologico individuale' }}
          />
          <CampoTesto
            etichetta="Importo (€)"
            obbligatorio
            inputMode="decimal"
            lunghezzaMax={12}
            valore={modulo.importo}
            onChange={cambia('importo')}
            errore={provato ? err.importo : undefined}
            aiuto={{
              argomento: 'importo',
              testo: 'Il compenso della prestazione, senza contributo integrativo, bollo o IVA: quelli li spiega il consenso a parte.',
              esempio: '50 oppure 52,50',
            }}
          />
          <CampoTesto
            etichetta="Durata in minuti (facoltativa)"
            inputMode="numeric"
            lunghezzaMax={3}
            valore={modulo.durata}
            onChange={cambia('durata')}
            errore={provato ? err.durata : undefined}
            aiuto={{ argomento: 'durata', testo: 'La durata indicativa. Se la scrivi, compare tra parentesi nel consenso.', esempio: '50' }}
          />
          <CampoScelta
            etichetta="Dove vale"
            valore={modulo.modalita}
            onChange={cambia('modalita')}
            opzioni={(Object.keys(ETICHETTE_MODALITA) as Modalita[]).map((k) => ({ valore: k, etichetta: ETICHETTE_MODALITA[k] }))}
            aiuto={{
              argomento: 'dove vale',
              testo: 'Decide in quale elenco compare: {{tariffe.presenza}} mostra quelle in presenza, {{tariffe.online}} quelle online.',
            }}
          />
          <CampoScelta
            etichetta="Che prestazione è"
            valore={modulo.natura}
            onChange={cambia('natura')}
            opzioni={[
              { valore: 'sanitaria', etichetta: 'Sanitaria (esente IVA)' },
              { valore: 'non_sanitaria', etichetta: 'Non sanitaria (con IVA)' },
            ]}
            aiuto={{
              argomento: 'che prestazione è',
              testo: `Le prestazioni psicologiche di diagnosi, cura e sostegno sono esenti IVA. Quelle senza finalità di cura (per esempio il tutoraggio per gli apprendimenti) hanno l'IVA: nel consenso compare «${NOTA_NON_SANITARIA}».`,
              daDove: 'D.Lgs. 10/2026 (Testo unico IVA), art. 37, comma 1, lett. t), dal 2027; prima art. 10 n. 18 DPR 633/1972.',
            }}
          />
          <CampoTesto
            etichetta="Precisazione (facoltativa)"
            lunghezzaMax={200}
            valore={modulo.descrizione}
            onChange={cambia('descrizione')}
            aiuto={{
              argomento: 'precisazione',
              testo: 'Una breve aggiunta che compare tra parentesi dopo il prezzo. Niente dati di pazienti.',
              esempio: 'pacchetto di 8 incontri',
            }}
          />
        </Griglia>
        {modulo.nome.trim() && euroInCentesimi(modulo.importo) ? (
          <Text size={200} className={s.nota}>
            Nel consenso: <span className={s.codice}>{anteprima(modulo)}</span>
          </Text>
        ) : null}
        <div className={s.azioni}>
          <Button appearance="primary" className={s.pulsante} disabled={invio} onClick={() => void salva()}>
            {invio ? 'Salvo…' : modulo.id ? 'Salva le modifiche' : 'Aggiungi la tariffa'}
          </Button>
          {modulo.id ? (
            <Button className={s.pulsante} onClick={() => setModulo(VUOTO)}>
              Annulla
            </Button>
          ) : null}
        </div>
      </Scheda>
    </div>
  );
}

/** La riga come la scriverà il consenso, dallo stesso motore (senza trattino e casella dell'elenco). */
function anteprima(m: Modulo): string {
  return rigaTariffa({
    nome: m.nome,
    importo_centesimi: euroInCentesimi(m.importo)!,
    durata_minuti: /^\d+$/.test(m.durata.trim()) ? Number(m.durata) : null,
    modalita: m.modalita,
    sanitaria: m.natura === 'sanitaria',
    descrizione: m.descrizione,
    ordine: 0,
    archiviata: false,
  }).slice(4);
}
