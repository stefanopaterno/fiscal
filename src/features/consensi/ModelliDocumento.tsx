'use client';

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Button,
  Field,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Textarea,
  tokens,
} from '@fluentui/react-components';
import { DocumentAdd20Regular, Edit20Regular } from '@fluentui/react-icons';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { segnapostoSconosciuti } from '@/engine/consensi/modulo';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { CampoScelta, CampoSiNo, CampoTesto, Griglia, Scheda } from '@/ui/Moduli';
import {
  ETICHETTE_CATEGORIA,
  leggiModelliDocumento,
  salvaModelloDocumento,
  type CategoriaDocumento,
  type ModelloDocumento,
} from './dati-carta';
import { Catalogo } from './ModelliConsenso';

/**
 * Modelli di carta intestata (specifica 016, US4, FR-010): testi generici dell'utente con segnaposto, per
 * categoria. Mai dati di pazienti nel modello: quelli li aggiunge Fiscal al momento, e il testo compilato non si
 * salva. I modelli non si cancellano, si archiviano.
 */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXL, minWidth: 0 },
  elenco: { listStyle: 'none', margin: 0, padding: 0 },
  voce: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    flexWrap: 'wrap',
  },
  titolo: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalS, flexGrow: 1, minWidth: '200px' },
  categoria: { marginTop: tokens.spacingVerticalM },
  comandi: { display: 'flex', gap: tokens.spacingHorizontalXS, flexWrap: 'wrap' },
  pulsante: { minHeight: '44px', alignSelf: 'flex-start' },
  testo: { fontFamily: tokens.fontFamilyMonospace, fontSize: tokens.fontSizeBase200, minHeight: '280px' },
  nota: { color: tokens.colorNeutralForeground3 },
});

const CATEGORIE = Object.keys(ETICHETTE_CATEGORIA) as CategoriaDocumento[];

type Modulo = { id?: string; versione?: number; titolo: string; categoria: CategoriaDocumento; con_paziente: boolean; testo: string };
const VUOTO: Modulo = { titolo: '', categoria: 'attestazione', con_paziente: true, testo: '' };

export function ModelliDocumento() {
  const s = useStili();
  const router = useRouter();
  const [modelli, setModelli] = useState<ModelloDocumento[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [esito, setEsito] = useState<string | null>(null);
  const [modulo, setModulo] = useState<Modulo>(VUOTO);
  const [invio, setInvio] = useState(false);
  const ancora = useRef<HTMLDivElement>(null);

  const ricarica = useCallback(
    () => leggiModelliDocumento().then(setModelli, () => setErrore('Non riesco a leggere i modelli: controlla la connessione e riprova.')),
    [],
  );
  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  if (!modelli && !errore) return <Spinner label="Carico…" />;
  const attivi = (modelli ?? []).filter((m) => !m.archiviato);
  const archiviati = (modelli ?? []).filter((m) => m.archiviato);
  const sconosciuti = segnapostoSconosciuti(modulo.testo, 'documento');
  const valido = modulo.titolo.trim() !== '' && modulo.testo.trim() !== '';
  const cambia = <K extends keyof Modulo>(k: K) => (v: Modulo[K]) => setModulo((m) => ({ ...m, [k]: v }));

  const fatto = async (m: string) => {
    setEsito(m);
    setErrore(null);
    await ricarica();
  };
  const archivia = (m: ModelloDocumento, archiviato: boolean) =>
    salvaModelloDocumento({ ...m, archiviato })
      .then(() => fatto(archiviato ? 'Modello archiviato.' : 'Modello di nuovo in uso.'))
      .catch(() => setErrore('Non sono riuscito a salvare: riprova.'));

  async function salva() {
    setInvio(true);
    try {
      await salvaModelloDocumento(modulo);
      const eraModifica = !!modulo.id;
      setModulo(VUOTO);
      await fatto(eraModifica ? 'Modello aggiornato.' : 'Modello aggiunto.');
    } catch {
      setErrore('Non sono riuscito a salvare il modello: riprova.');
    } finally {
      setInvio(false);
    }
  }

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
        titolo="I tuoi modelli"
        aiuto={{
          argomento: 'modelli di carta intestata',
          testo:
            'I testi che usi più spesso: attestazioni, certificati, relazioni, indicazioni, invii. Li usi dalla scheda del paziente con «Documento su carta intestata».',
          perche: 'Nel modello non vanno dati di pazienti: li aggiunge Fiscal al momento. Lo psicologo non prescrive farmaci, quindi niente ricette mediche.',
        }}
        azioni={
          <Button className={s.pulsante} icon={<DocumentAdd20Regular />} onClick={() => router.push('/consensi/documento/')}>
            Foglio libero
          </Button>
        }
      >
        {!attivi.length ? <Text>Nessun modello ancora. Creane uno qui sotto.</Text> : null}
        {CATEGORIE.filter((c) => attivi.some((m) => m.categoria === c)).map((c) => (
          <section key={c} className={s.categoria} aria-label={ETICHETTE_CATEGORIA[c]}>
            <Text weight="semibold">{ETICHETTE_CATEGORIA[c]}</Text>
            <ul className={s.elenco}>
              {attivi
                .filter((m) => m.categoria === c)
                .map((m) => (
                  <li key={m.id} className={s.voce}>
                    <div className={s.titolo}>
                      <Text>{m.titolo}</Text>
                      {!m.con_paziente ? (
                        <Badge appearance="tint" color="informative">
                          anche senza paziente
                        </Badge>
                      ) : null}
                    </div>
                    <div className={s.comandi}>
                      {!m.con_paziente ? (
                        <Button className={s.pulsante} onClick={() => router.push(`/consensi/documento/?modello=${m.id}`)}>
                          Usa
                        </Button>
                      ) : null}
                      <Button
                        appearance="subtle"
                        className={s.pulsante}
                        icon={<Edit20Regular />}
                        onClick={() => {
                          setModulo({ id: m.id, versione: m.versione, titolo: m.titolo, categoria: m.categoria, con_paziente: m.con_paziente, testo: m.testo });
                          ancora.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        Modifica
                      </Button>
                      <Button className={s.pulsante} onClick={() => void archivia(m, true)}>
                        Archivia
                      </Button>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        {archiviati.length ? (
          <Accordion collapsible>
            <AccordionItem value="archiviati">
              <AccordionHeader>Archiviati ({archiviati.length})</AccordionHeader>
              <AccordionPanel>
                <ul className={s.elenco}>
                  {archiviati.map((m) => (
                    <li key={m.id} className={s.voce}>
                      <div className={s.titolo}>
                        <Text>{m.titolo}</Text>
                        <Text size={200} className={s.nota}>
                          {ETICHETTE_CATEGORIA[m.categoria]}
                        </Text>
                      </div>
                      <Button className={s.pulsante} onClick={() => void archivia(m, false)}>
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
        titolo={modulo.id ? 'Modifica il modello' : 'Nuovo modello'}
        aiuto={{
          argomento: 'nuovo modello',
          testo: 'Titolo, categoria e testo con i segnaposto: Fiscal li sostituisce con i tuoi dati e quelli del paziente quando prepari il documento.',
          dettaglio: 'Impaginazione semplice: # titolo, ## sottotitolo, «- » per gli elenchi, **grassetto**, *corsivo*, --- per una riga. L\'intestazione con i tuoi dati la aggiunge Fiscal: non scriverla nel testo.',
        }}
      >
        <Griglia>
          <CampoTesto
            etichetta="Titolo"
            obbligatorio
            lunghezzaMax={120}
            valore={modulo.titolo}
            onChange={cambia('titolo')}
            aiuto={{ argomento: 'titolo', testo: 'Come lo riconosci nell\'elenco.', esempio: 'Attestazione di presenza' }}
          />
          <CampoScelta
            etichetta="Categoria"
            valore={modulo.categoria}
            onChange={cambia('categoria')}
            opzioni={CATEGORIE.map((c) => ({ valore: c, etichetta: ETICHETTE_CATEGORIA[c] }))}
            aiuto={{ argomento: 'categoria', testo: 'Serve solo a tenere in ordine l\'elenco.' }}
          />
        </Griglia>
        <CampoSiNo
          etichetta="Riguarda sempre un paziente"
          valore={modulo.con_paziente}
          onChange={cambia('con_paziente')}
          aiuto={{
            argomento: 'riguarda un paziente',
            testo: 'Spento, il modello si può usare anche come foglio libero, senza scegliere un paziente (per esempio una lettera a un collega).',
          }}
        />
        <ConAiuto
          aiuto={{
            argomento: 'testo del modello',
            testo: 'Il testo generico, uguale per tutti: i dati del paziente li scrive Fiscal con i segnaposto, per esempio {{paziente.nome_completo}}.',
          }}
        >
          <Field label="Testo del modello">
            <Textarea
              className={s.testo}
              value={modulo.testo}
              maxLength={60000}
              resize="vertical"
              onChange={(_, d) => cambia('testo')(d.value)}
              placeholder={'# ATTESTAZIONE\n\nSi attesta che {{paziente.nome_completo}}, C.F. {{paziente.codice_fiscale}}, si è presentato/a in data {{documento.data}} …\n\n{{documento.luogo}}, {{documento.data}}'}
            />
          </Field>
        </ConAiuto>
        {sconosciuti.length ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              Questi segnaposto nella carta intestata non valgono e diventerebbero righe vuote: {sconosciuti.map((k) => `{{${k}}}`).join(', ')}.
            </MessageBarBody>
          </MessageBar>
        ) : null}
        <Catalogo uso="documento" aggiungi={(k) => cambia('testo')(`${modulo.testo}${modulo.testo && !/[\s]$/.test(modulo.testo) ? ' ' : ''}{{${k}}}`)} />
        <div className={s.comandi}>
          <Button appearance="primary" className={s.pulsante} disabled={!valido || invio} onClick={() => void salva()}>
            {invio ? 'Salvo…' : modulo.id ? 'Salva le modifiche' : 'Aggiungi il modello'}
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
