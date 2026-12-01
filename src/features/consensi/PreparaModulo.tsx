'use client';

import { Button, makeStyles, MessageBar, MessageBarBody, Spinner, Text, Title2, tokens } from '@fluentui/react-components';
import { ArrowLeft20Regular, Print20Regular } from '@fluentui/react-icons';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { blocchi, comuneStudio, compila, datiDaRegole, valoriModulo, type Pezzo, type Persona, type RuoloModulo, type Valori } from '@/engine/consensi/modulo';
import { eta, nascitaDaCodiceFiscale } from '@/engine/consensi/paziente';
import { regolePerAnno } from '@/engine/regole';
import { leggiProfilo, type Cliente } from '@/features/fatturazione/dati';
import { oggiIso } from '@/lib/oggi';
import { CampoData, CampoScelta, CampoTesto, Collegamento, Griglia, Scheda } from '@/ui/Moduli';
import { leggiQuadro, registraModuloPreparato, type Modello } from './dati';
import { leggiTariffe, type RigaTariffa } from './dati-carta';

/**
 * Modulo di consenso precompilato (specifica 005, US6, FR-019…FR-025). Il testo è dell'utente (FR-009): Fiscal
 * riempie solo i segnaposto con profilo, scheda paziente e regole dell'anno. I dati di genitori e tutore vivono solo
 * nello stato di questa pagina (FR-023): niente database, niente localStorage, niente indirizzo della pagina.
 * Il foglio A4 si stampa o si salva in PDF dal browser, come la fattura.
 */
const useStili = makeStyles({
  sfondo: {
    minHeight: '100vh',
    backgroundColor: tokens.colorNeutralBackground3,
    padding: tokens.spacingHorizontalL,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    '@media print': { backgroundColor: 'white', padding: 0, display: 'block' },
  },
  schermo: {
    maxWidth: '210mm',
    width: '100%',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    '@media print': { display: 'none' },
  },
  comandi: { display: 'flex', gap: tokens.spacingHorizontalM, flexWrap: 'wrap' },
  pulsante: { minHeight: '44px' },
  foglio: {
    backgroundColor: 'white',
    color: '#1a1a1a',
    maxWidth: '210mm',
    width: '100%',
    minHeight: '297mm',
    margin: '0 auto',
    padding: '18mm 18mm',
    boxSizing: 'border-box',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: '10.5pt',
    lineHeight: 1.5,
    boxShadow: tokens.shadow16,
    overflowWrap: 'anywhere',
    '@media (max-width: 600px)': { padding: '8mm 6mm', minHeight: 'auto' },
    '@media print': { boxShadow: 'none', padding: 0, minHeight: 'auto', maxWidth: 'none' },
  },
  h1: { fontSize: '13pt', fontWeight: 700, margin: '5mm 0 3mm', textAlign: 'center' },
  h2: { fontSize: '11pt', fontWeight: 700, margin: '5mm 0 2mm', breakAfter: 'avoid' },
  h3: { fontSize: '10.5pt', fontWeight: 700, margin: '4mm 0 1.5mm', breakAfter: 'avoid' },
  p: { margin: '0 0 2.5mm', textAlign: 'justify' },
  ul: { margin: '0 0 2.5mm', paddingLeft: '6mm' },
  hr: { border: 0, borderTop: '0.75pt solid #999', margin: '4mm 0' },
});

const vuota = (): Persona => ({ nome_completo: '', codice_fiscale: '', luogo_nascita: '', indirizzo: '', comune: '' });

function personaDaCliente(c: Cliente): Persona {
  return {
    nome_completo: [c.nome, c.cognome].filter(Boolean).join(' '),
    codice_fiscale: c.codice_fiscale,
    luogo_nascita: c.luogo_nascita ?? null,
    indirizzo: c.indirizzo,
    comune: c.comune ? `${c.comune}${c.provincia ? ` (${c.provincia})` : ''}` : null,
  };
}

function Righe({ pezzi }: { pezzi: Pezzo[] }) {
  return (
    <>
      {pezzi.map((p, i) => {
        let n: ReactNode = p.testo;
        if (p.corsivo) n = <em>{n}</em>;
        if (p.grassetto) n = <strong>{n}</strong>;
        return <Fragment key={i}>{n}</Fragment>;
      })}
    </>
  );
}

export function PreparaModulo({ pazienteId }: { pazienteId: string }) {
  const s = useStili();
  const router = useRouter();
  const [dati, setDati] = useState<{ paziente: Cliente; modelli: Modello[]; profilo: Awaited<ReturnType<typeof leggiProfilo>>; tariffe: RigaTariffa[] } | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [modelloId, setModelloId] = useState('');
  const [ruolo, setRuolo] = useState<RuoloModulo>('in_proprio');
  const [genitore1, setGenitore1] = useState<Persona>(vuota);
  const [genitore2, setGenitore2] = useState<Persona>(vuota);
  const [tutore, setTutore] = useState<Persona>(vuota);
  const [tribunale, setTribunale] = useState('');
  const [nomina, setNomina] = useState('');
  const [luogo, setLuogo] = useState('');
  const [data, setData] = useState(oggiIso());

  useEffect(() => {
    let vivo = true;
    // le tariffe mancanti non bloccano il modulo: l'elenco diventa una riga vuota
    Promise.all([leggiQuadro(), leggiProfilo(), leggiTariffe().catch(() => [] as RigaTariffa[])])
      .then(([q, profilo, tariffe]) => {
        if (!vivo) return;
        const paziente = q.pazienti.find((p) => p.id === pazienteId);
        if (!paziente) return setErrore('Paziente non trovato.');
        // per ogni tipo, la versione più recente in vigore con un testo
        const modelli = q.modelli.filter((m) => m.genere === 'consenso' && m.testo && m.in_vigore_dal <= oggiIso());
        setDati({ paziente, modelli, profilo, tariffe });
        setModelloId(modelli[0]?.id ?? '');
        const nascita = nascitaDaCodiceFiscale(paziente.codice_fiscale, oggiIso());
        if (nascita && eta(nascita, oggiIso()) < 18) setRuolo('genitori');
        setLuogo((profilo && comuneStudio(profilo)) ?? '');
      })
      .catch(() => vivo && setErrore('Non riesco a leggere i dati: controlla la connessione e riprova.'));
    return () => {
      vivo = false;
    };
  }, [pazienteId]);

  const modello = dati?.modelli.find((m) => m.id === modelloId) ?? null;
  const anno = Number((data || oggiIso()).slice(0, 4));
  const regole = useMemo((): Valori | null => {
    try {
      return datiDaRegole(regolePerAnno(anno, data || undefined));
    } catch {
      return null;
    }
  }, [anno, data]);

  const risultato = useMemo(() => {
    if (!dati || !modello?.testo) return null;
    const valori = valoriModulo({
      professionista: dati.profilo ?? {},
      paziente: personaDaCliente(dati.paziente),
      ruolo,
      genitore1,
      genitore2,
      tutore,
      tutela: { tribunale, data_nomina: nomina },
      regole: regole ?? {},
      tariffe: dati.tariffe,
      firma: { data, luogo },
      oggi: oggiIso(),
    });
    const c = compila(modello.testo, valori);
    return { blocchi: blocchi(c.testo), sconosciuti: c.sconosciuti };
  }, [dati, modello, ruolo, genitore1, genitore2, tutore, tribunale, nomina, regole, data, luogo]);

  if (errore) return <MessageBar intent="error"><MessageBarBody>{errore}</MessageBarBody></MessageBar>;
  if (!dati) return <Spinner label="Preparo il modulo…" />;

  const indietro = `/consensi/paziente/?id=${pazienteId}`;
  return (
    <div className={s.sfondo}>
      <div className={s.schermo}>
        <div className={s.comandi}>
          <Button className={s.pulsante} icon={<ArrowLeft20Regular />} onClick={() => router.push(indietro)}>
            Torna ai consensi
          </Button>
          <Button
            appearance="primary"
            className={s.pulsante}
            icon={<Print20Regular />}
            disabled={!risultato}
            onClick={() => {
              void registraModuloPreparato(pazienteId).catch(() => undefined);
              window.print();
            }}
          >
            Stampa o salva in PDF
          </Button>
        </div>
        <Title2 as="h1">Prepara il modulo di consenso</Title2>

        {!dati.modelli.length ? (
          <MessageBar intent="info">
            <MessageBarBody>
              Non hai ancora un modello con il testo. Incolla il tuo testo in{' '}
              <Collegamento href="/consensi/modelli/" inLinea>Modelli</Collegamento>: Fiscal riempirà i segnaposto con i dati del paziente.
            </MessageBarBody>
          </MessageBar>
        ) : (
          <Scheda
            titolo="Cosa stampare"
            aiuto={{
              argomento: 'modulo precompilato',
              testo: 'Il testo è il tuo modello: Fiscal sostituisce solo i segnaposto con i dati del profilo, del paziente e delle regole dell\'anno. I campi che non conosce restano righe da compilare a penna.',
              dettaglio: 'I dati di genitori e tutore che scrivi qui finiscono solo nel foglio: chiusa la pagina, non restano salvati da nessuna parte.',
            }}
          >
            <Griglia>
              <CampoScelta
                etichetta="Modello"
                valore={modelloId}
                onChange={setModelloId}
                opzioni={dati.modelli.map((m) => ({ valore: m.id, etichetta: `${m.titolo} · v. ${m.versione_testo}` }))}
                aiuto={{ argomento: 'modello', testo: 'Per esempio il consenso in presenza o quello online.' }}
              />
              <CampoScelta
                etichetta="Chi firma"
                valore={ruolo}
                onChange={setRuolo}
                opzioni={[
                  { valore: 'in_proprio', etichetta: 'Il paziente, in proprio' },
                  { valore: 'genitori', etichetta: 'I genitori (paziente minorenne)' },
                  { valore: 'tutore', etichetta: 'Tutore o amministratore di sostegno' },
                ]}
                aiuto={{ argomento: 'chi firma', testo: 'Decide quale casella risulta barrata e dove vanno i dati del paziente.' }}
              />
              <CampoTesto etichetta="Luogo della firma" valore={luogo} onChange={setLuogo} lunghezzaMax={60} aiuto={{ argomento: 'luogo', testo: 'Lascia vuoto per scriverlo a penna.' }} />
              <CampoData etichetta="Data della firma" valore={data} onChange={setData} aiuto={{ argomento: 'data', testo: 'Decide anche le aliquote dell\'anno (integrativo, IVA, bollo). Lascia vuoto per scriverla a penna.' }} />
            </Griglia>
            {ruolo === 'genitori' ? (
              <>
                <CampiPersona titolo="Genitore 1" p={genitore1} set={setGenitore1} />
                <CampiPersona titolo="Genitore 2" p={genitore2} set={setGenitore2} />
              </>
            ) : null}
            {ruolo === 'tutore' ? (
              <>
                <CampiPersona titolo="Tutore o amministratore di sostegno" p={tutore} set={setTutore} />
                <Griglia>
                  <CampoTesto etichetta="Tribunale di" valore={tribunale} onChange={setTribunale} lunghezzaMax={60} aiuto={{ argomento: 'tribunale', testo: 'Il tribunale che ha nominato il tutore.' }} />
                  <CampoData etichetta="Data della nomina" valore={nomina} onChange={setNomina} aiuto={{ argomento: 'nomina', testo: 'La data del provvedimento di nomina.' }} />
                </Griglia>
              </>
            ) : null}
            {!regole ? (
              <MessageBar intent="warning">
                <MessageBarBody>Non ci sono regole fiscali per il {anno}: aliquote e bollo restano righe vuote.</MessageBarBody>
              </MessageBar>
            ) : null}
            {risultato?.sconosciuti.length ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  Nel testo ci sono segnaposto che Fiscal non conosce (sono diventati righe vuote): {risultato.sconosciuti.map((k) => `{{${k}}}`).join(', ')}. Correggili in Modelli.
                </MessageBarBody>
              </MessageBar>
            ) : null}
            {!dati.paziente.luogo_nascita ? (
              <Text size={200}>
                Manca il luogo di nascita del paziente: resterà da scrivere a penna, oppure{' '}
                <Collegamento href={`/clienti/scheda/?id=${pazienteId}`} inLinea>aggiungilo all&apos;anagrafica</Collegamento>.
              </Text>
            ) : null}
          </Scheda>
        )}
      </div>

      {risultato ? (
        <article className={s.foglio} aria-label="Modulo di consenso da stampare">
          {risultato.blocchi.map((b, i) => {
            if (b.tipo === 'riga') return <hr key={i} className={s.hr} />;
            if (b.tipo === 'titolo') {
              const C = b.livello === 1 ? 'h1' : b.livello === 2 ? 'h2' : 'h3';
              return <C key={i} className={b.livello === 1 ? s.h1 : b.livello === 2 ? s.h2 : s.h3}><Righe pezzi={b.pezzi} /></C>;
            }
            if (b.tipo === 'elenco')
              return (
                <ul key={i} className={s.ul}>
                  {b.voci.map((v, j) => <li key={j}><Righe pezzi={v} /></li>)}
                </ul>
              );
            return (
              <p key={i} className={s.p}>
                {b.righe.map((r, j) => (
                  <Fragment key={j}>
                    {j ? <br /> : null}
                    <Righe pezzi={r} />
                  </Fragment>
                ))}
              </p>
            );
          })}
        </article>
      ) : null}
    </div>
  );
}

function CampiPersona({ titolo, p, set }: { titolo: string; p: Persona; set: (p: Persona) => void }) {
  const campo = (k: keyof Persona) => (v: string) => set({ ...p, [k]: k === 'codice_fiscale' ? v.toUpperCase() : v });
  return (
    <>
      <Text weight="semibold">{titolo}</Text>
      <Griglia>
        <CampoTesto etichetta="Nome e cognome" valore={p.nome_completo ?? ''} onChange={campo('nome_completo')} lunghezzaMax={120} aiuto={{ argomento: 'nome', testo: 'Solo per questo foglio: non viene salvato.' }} />
        <CampoTesto etichetta="Codice fiscale" maiuscolo valore={p.codice_fiscale ?? ''} onChange={campo('codice_fiscale')} lunghezzaMax={16} aiuto={{ argomento: 'codice fiscale', testo: 'Fiscal ne ricava la data di nascita. Non viene salvato.' }} />
        <CampoTesto etichetta="Luogo di nascita" valore={p.luogo_nascita ?? ''} onChange={campo('luogo_nascita')} lunghezzaMax={80} aiuto={{ argomento: 'luogo di nascita', testo: 'Non viene salvato.' }} />
        <CampoTesto etichetta="Via e numero" valore={p.indirizzo ?? ''} onChange={campo('indirizzo')} lunghezzaMax={80} aiuto={{ argomento: 'indirizzo', testo: 'Non viene salvato.' }} />
        <CampoTesto etichetta="Comune di residenza" valore={p.comune ?? ''} onChange={campo('comune')} lunghezzaMax={80} aiuto={{ argomento: 'comune', testo: 'Per esempio «Roma (RM)». Non viene salvato.' }} />
      </Griglia>
    </>
  );
}
