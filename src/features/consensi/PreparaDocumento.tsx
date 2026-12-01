'use client';

import { Button, Field, makeStyles, MessageBar, MessageBarBody, Spinner, Text, Textarea, Title2, tokens } from '@fluentui/react-components';
import { ArrowLeft20Regular, ArrowReset20Regular, Print20Regular } from '@fluentui/react-icons';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { intestazione } from '@/engine/consensi/intestazione';
import { blocchi, compila, comuneStudio, datiDaRegole, segnapostoSconosciuti, valoriDocumento, type Valori } from '@/engine/consensi/modulo';
import { regolePerAnno } from '@/engine/regole';
import { leggiProfilo, type Cliente, type Profilo } from '@/features/fatturazione/dati';
import { oggiIso } from '@/lib/oggi';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { CampoData, CampoScelta, CampoTesto, Collegamento, Griglia, Scheda } from '@/ui/Moduli';
import { leggiQuadro } from './dati';
import { ETICHETTE_CATEGORIA, leggiModelliDocumento, leggiTariffe, registraDocumentoPreparato, type ModelloDocumento, type RigaTariffa } from './dati-carta';
import { FoglioA4, personaDaCliente } from './FoglioA4';
import { NomePaziente } from './nomi';

/**
 * Documento su carta intestata (specifica 016, US3, FR-010…FR-016). Fiscal riempie i segnaposto del modello con
 * i dati del profilo e del paziente; il testo resta modificabile e vive SOLO nello stato di questa pagina
 * (costituzione 2.11.0, FR-014): niente database, niente localStorage, niente indirizzo. Alla stampa si registra
 * l'evento «documento_preparato» con il solo modello. Senza paziente è un foglio libero.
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
  pulsante: { minHeight: '44px', alignSelf: 'flex-start' },
  testo: { fontFamily: tokens.fontFamilyMonospace, fontSize: tokens.fontSizeBase200, minHeight: '280px' },
  riga: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalS },
});

type Dati = { profilo: Profilo | null; paziente: Cliente | null; modelli: ModelloDocumento[]; tariffe: RigaTariffa[] };

export function PreparaDocumento({ pazienteId, modelloIniziale }: { pazienteId: string | null; modelloIniziale: string | null }) {
  const s = useStili();
  const router = useRouter();
  const [dati, setDati] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [modelloId, setModelloId] = useState('');
  const [data, setData] = useState(oggiIso());
  const [luogo, setLuogo] = useState('');
  // testo modificato a mano: null = segue il modello; solo in memoria (FR-014)
  const [testoMano, setTestoMano] = useState<string | null>(null);
  const registrato = useRef(false);

  useEffect(() => {
    let vivo = true;
    Promise.all([leggiProfilo(), leggiModelliDocumento(), leggiTariffe().catch(() => [] as RigaTariffa[]), pazienteId ? leggiQuadro() : null])
      .then(([profilo, tutti, tariffe, quadro]) => {
        if (!vivo) return;
        const paziente = pazienteId ? (quadro?.pazienti.find((p) => p.id === pazienteId) ?? null) : null;
        if (pazienteId && !paziente) return setErrore('Paziente non trovato.');
        // senza paziente solo i modelli pensati per il foglio libero (FR-011)
        const modelli = tutti.filter((m) => !m.archiviato && (paziente || !m.con_paziente));
        setDati({ profilo, paziente, modelli, tariffe });
        setModelloId(modelli.find((m) => m.id === modelloIniziale)?.id ?? modelli[0]?.id ?? '');
        setLuogo((profilo && comuneStudio(profilo)) ?? '');
      })
      .catch(() => vivo && setErrore('Non riesco a leggere i dati: controlla la connessione e riprova.'));
    return () => {
      vivo = false;
    };
  }, [pazienteId, modelloIniziale]);

  const modello = dati?.modelli.find((m) => m.id === modelloId) ?? null;
  const regole = useMemo((): Valori => {
    try {
      return datiDaRegole(regolePerAnno(Number((data || oggiIso()).slice(0, 4)), data || undefined));
    } catch {
      return {};
    }
  }, [data]);

  const compilato = useMemo(() => {
    if (!dati || !modello) return null;
    const valori = valoriDocumento({
      professionista: dati.profilo ?? {},
      paziente: dati.paziente ? personaDaCliente(dati.paziente) : null,
      regole,
      tariffe: dati.tariffe,
      documento: { data, luogo },
      oggi: oggiIso(),
    });
    return compila(modello.testo, valori).testo;
  }, [dati, modello, regole, data, luogo]);

  const testo = testoMano ?? compilato ?? '';
  const foglio = useMemo(() => blocchi(testo), [testo]);
  const testa = useMemo(() => intestazione(dati?.profilo ?? {}), [dati]);

  if (errore)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{errore}</MessageBarBody>
      </MessageBar>
    );
  if (!dati) return <Spinner label="Preparo il documento…" />;

  const indietro = pazienteId ? `/consensi/paziente/?id=${pazienteId}` : '/consensi/carta-intestata/';
  const sconosciuti = modello ? segnapostoSconosciuti(modello.testo, 'documento') : [];

  return (
    <div className={s.sfondo}>
      <div className={s.schermo}>
        <div className={s.comandi}>
          <Button className={s.pulsante} icon={<ArrowLeft20Regular />} onClick={() => router.push(indietro)}>
            Indietro
          </Button>
          <Button
            appearance="primary"
            className={s.pulsante}
            icon={<Print20Regular />}
            disabled={!modello}
            onClick={() => {
              // una sola volta per pagina aperta, senza contenuti
              if (!registrato.current && modello) {
                registrato.current = true;
                void registraDocumentoPreparato(modello.id, dati.paziente?.id ?? null).catch(() => {
                  registrato.current = false;
                });
              }
              window.print();
            }}
          >
            Stampa o salva in PDF
          </Button>
        </div>
        <Title2 as="h1">
          {dati.paziente ? (
            <>
              Documento per <NomePaziente cliente={dati.paziente} />
            </>
          ) : (
            'Foglio su carta intestata'
          )}
        </Title2>

        {testa.mancanti.length ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              Nell&apos;intestazione mancano: {testa.mancanti.join(', ')}.{' '}
              <Collegamento href="/impostazioni/attivita/" inLinea>
                Completa il profilo
              </Collegamento>
              .
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {!dati.modelli.length ? (
          <MessageBar intent="info">
            <MessageBarBody>
              {dati.paziente ? 'Non hai ancora modelli di carta intestata.' : 'Non hai modelli per il foglio libero.'}{' '}
              <Collegamento href="/consensi/carta-intestata/" inLinea>
                Crea un modello
              </Collegamento>
              .
            </MessageBarBody>
          </MessageBar>
        ) : (
          <Scheda
            titolo="Cosa stampare"
            aiuto={{
              argomento: 'documento su carta intestata',
              testo:
                'Scegli il modello: Fiscal scrive i tuoi dati e quelli del paziente al posto dei segnaposto. Poi puoi correggere il testo come vuoi prima di stampare.',
              perche: 'Il testo non viene salvato in Fiscal: può contenere dati clinici. Tieni il PDF tu. In Fiscal resta solo che hai preparato un documento, con data e nome del modello.',
            }}
          >
            <Griglia>
              <CampoScelta
                etichetta="Modello"
                valore={modelloId}
                onChange={(v) => {
                  setModelloId(v);
                  setTestoMano(null);
                }}
                opzioni={dati.modelli.map((m) => ({ valore: m.id, etichetta: `${m.titolo} · ${ETICHETTE_CATEGORIA[m.categoria]}` }))}
                aiuto={{ argomento: 'modello', testo: 'Per esempio un\'attestazione di presenza o un invio a uno specialista.' }}
              />
              <CampoData
                etichetta="Data del documento"
                valore={data}
                onChange={setData}
                aiuto={{ argomento: 'data', testo: 'Prende il posto di {{documento.data}}. Di solito oggi.' }}
              />
              <CampoTesto
                etichetta="Luogo"
                valore={luogo}
                onChange={setLuogo}
                lunghezzaMax={60}
                aiuto={{ argomento: 'luogo', testo: 'Prende il posto di {{documento.luogo}}. Di solito il comune dello studio.' }}
              />
            </Griglia>
            {sconosciuti.length ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  Nel modello ci sono segnaposto che qui non valgono (sono diventati righe vuote): {sconosciuti.map((k) => `{{${k}}}`).join(', ')}.
                </MessageBarBody>
              </MessageBar>
            ) : null}
            <ConAiuto
              aiuto={{
                argomento: 'testo del documento',
                testo: 'Il testo già compilato: correggilo o completalo qui. Le modifiche valgono solo per questo foglio, il modello non cambia.',
                dettaglio: 'Se ricarichi la pagina o cambi modello, si riparte dal modello. Impaginazione: # titolo, ## sottotitolo, «- » per gli elenchi, **grassetto**.',
              }}
            >
              <Field label="Testo del documento">
                <Textarea
                  className={s.testo}
                  value={testo}
                  maxLength={60000}
                  resize="vertical"
                  onChange={(_, d) => setTestoMano(d.value)}
                />
              </Field>
            </ConAiuto>
            {testoMano !== null ? (
              <div className={s.riga}>
                <Text size={200}>Hai modificato il testo.</Text>
                <Button size="small" icon={<ArrowReset20Regular />} onClick={() => setTestoMano(null)}>
                  Riparti dal modello
                </Button>
              </div>
            ) : null}
          </Scheda>
        )}
      </div>

      {modello ? <FoglioA4 blocchi={foglio} etichetta="Documento su carta intestata da stampare" intestazione={testa} /> : null}
    </div>
  );
}
