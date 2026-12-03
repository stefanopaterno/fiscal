'use client';

import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  tokens,
} from '@fluentui/react-components';
import { ArrowDown20Regular, ArrowUp20Regular, Delete20Regular, Edit20Regular } from '@fluentui/react-icons';
import { useCallback, useEffect, useState } from 'react';
import { dataItaliana } from '@/features/fatturazione/DettaglioFattura';
import { CampoData, CampoScelta, CampoTesto, Griglia, Scheda } from '@/ui/Moduli';
import { aggiorna, aggiungiCose, elimina, leggiCose, messaggioErrore, riordina, type CosaDaFare } from './dati';
import { erroreTesto, LUNGHEZZA_MASSIMA, PRIORITA, VOCI_PROPOSTE, type Priorita } from './elenco';
import { EtichetteVoce } from './EtichetteVoce';

/** Gestione delle cose da fare (specifiche 017 e 018): aggiungi, modifica, riordina, elimina. */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXL, minWidth: 0 },
  elenco: { listStyle: 'none', margin: 0, padding: 0 },
  voce: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
  },
  testo: { display: 'flex', flexDirection: 'column', flex: '1 1 200px', minWidth: 0, gap: tokens.spacingVerticalXS, overflowWrap: 'anywhere' },
  stato: { color: tokens.colorNeutralForeground3 },
  comandi: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalXS },
  azioni: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalM },
  pulsante: { minHeight: '44px', minWidth: '44px' },
});

export function GestioneCoseDaFare() {
  const s = useStili();
  const [cose, setCose] = useState<CosaDaFare[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [esito, setEsito] = useState<string | null>(null);
  const [testo, setTesto] = useState('');
  const [priorita, setPriorita] = useState<Priorita>('breve');
  const [scadenza, setScadenza] = useState('');
  const [inModifica, setInModifica] = useState<CosaDaFare | null>(null);
  const [daEliminare, setDaEliminare] = useState<CosaDaFare | null>(null);
  const [provato, setProvato] = useState(false);
  const [invio, setInvio] = useState(false);

  const ricarica = useCallback(
    () => leggiCose().then(setCose, () => setErrore("Non riesco a leggere l'elenco: controlla la connessione e riprova.")),
    [],
  );
  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  if (!cose) {
    return errore ? (
      <MessageBar intent="error">
        <MessageBarBody>{errore}</MessageBarBody>
      </MessageBar>
    ) : (
      <Spinner label="Carico…" />
    );
  }
  const elenco = cose;
  const err = erroreTesto(testo, elenco, inModifica?.id);

  async function esegui(azione: () => Promise<unknown>, messaggio: string): Promise<boolean> {
    setInvio(true);
    setErrore(null);
    setEsito(null);
    try {
      await azione();
      setEsito(messaggio);
      return true;
    } catch (e) {
      setErrore(messaggioErrore(e));
      return false;
    } finally {
      await ricarica();
      setInvio(false);
    }
  }

  const pulisci = () => {
    setTesto('');
    setPriorita('breve');
    setScadenza('');
    setInModifica(null);
    setProvato(false);
  };

  async function salva() {
    setProvato(true);
    if (err) return;
    const voce = { testo, priorita, scadenza: scadenza || null };
    const c = inModifica && elenco.find((x) => x.id === inModifica.id);
    const ok = inModifica
      ? await esegui(() => aggiorna(c ?? inModifica, voce), 'Voce aggiornata.')
      : await esegui(() => aggiungiCose([voce], Math.max(0, ...elenco.map((x) => x.ordine))), 'Voce aggiunta: la trovi in home.');
    if (ok) pulisci();
  }

  function sposta(i: number, verso: -1 | 1) {
    const nuove = [...elenco];
    const [c] = nuove.splice(i, 1);
    nuove.splice(i + verso, 0, c!);
    void esegui(() => riordina(nuove), 'Ordine aggiornato.');
  }

  async function confermaEliminazione(c: CosaDaFare) {
    setDaEliminare(null);
    if (inModifica?.id === c.id) pulisci();
    await esegui(() => elimina(c), 'Voce eliminata.');
  }

  return (
    <div className={s.colonna}>
      {errore ? (
        <MessageBar intent="error" layout="multiline">
          <MessageBarBody>{errore}</MessageBarBody>
        </MessageBar>
      ) : null}
      {esito ? (
        <MessageBar intent="success">
          <MessageBarBody>{esito}</MessageBarBody>
        </MessageBar>
      ) : null}

      <Scheda
        titolo="Il tuo elenco"
        aiuto={{
          argomento: 'il tuo elenco',
          testo: "Le voci nell'ordine in cui le vedi in home. Per segnarle come fatte tocca la casella in home.",
          dettaglio: "Resta anche se azzeri i dati di prova: sono cose vere da fare. Eliminare una voce è definitivo.",
        }}
      >
        {!elenco.length ? (
          <>
            <Text>L&apos;elenco è vuoto. Puoi partire da queste voci e poi cambiarle:</Text>
            <ul>
              {VOCI_PROPOSTE.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
            <div className={s.azioni}>
              <Button
                className={s.pulsante}
                disabled={invio}
                onClick={() => void esegui(() => aggiungiCose(VOCI_PROPOSTE.map((t) => ({ testo: t, priorita: 'breve', scadenza: null })), 0), 'Voci aggiunte: le trovi in home.')}
              >
                Aggiungi le voci proposte
              </Button>
            </div>
          </>
        ) : null}
        <ul className={s.elenco}>
          {elenco.map((c, i) => (
            <li key={c.id} className={s.voce}>
              <div className={s.testo}>
                <Text weight="semibold">{c.testo}</Text>
                <Text size={200} className={s.stato}>
                  {c.fatta_il ? `Fatta il ${dataItaliana(c.fatta_il)}` : 'Da fare'}
                </Text>
                <EtichetteVoce voce={c} />
              </div>
              <div className={s.comandi}>
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<ArrowUp20Regular />}
                  aria-label={`Sposta su ${c.testo}`}
                  disabled={invio || i === 0}
                  onClick={() => sposta(i, -1)}
                />
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<ArrowDown20Regular />}
                  aria-label={`Sposta giù ${c.testo}`}
                  disabled={invio || i === elenco.length - 1}
                  onClick={() => sposta(i, 1)}
                />
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<Edit20Regular />}
                  aria-label={`Modifica ${c.testo}`}
                  disabled={invio}
                  onClick={() => {
                    setInModifica(c);
                    setTesto(c.testo);
                    setPriorita(c.priorita);
                    setScadenza(c.scadenza ?? '');
                    setProvato(false);
                    document.getElementById('scheda-voce')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
                <Button
                  appearance="subtle"
                  className={s.pulsante}
                  icon={<Delete20Regular />}
                  aria-label={`Elimina ${c.testo}`}
                  disabled={invio}
                  onClick={() => setDaEliminare(c)}
                />
              </div>
            </li>
          ))}
        </ul>
      </Scheda>

      <form
        id="scheda-voce"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invio) void salva();
        }}
      >
        <Scheda
          titolo={inModifica ? 'Modifica la voce' : 'Aggiungi una voce'}
          aiuto={{ argomento: 'voce', testo: 'Una cosa da fare, in poche parole. Non scrivere dati di pazienti.' }}
        >
          <CampoTesto
            etichetta="Cosa da fare"
            obbligatorio
            lunghezzaMax={LUNGHEZZA_MASSIMA}
            valore={testo}
            onChange={setTesto}
            errore={provato && err ? err : undefined}
            aiuto={{ argomento: 'cosa da fare', testo: 'Al massimo 120 caratteri, senza nomi di pazienti.', esempio: 'Affitto stanza' }}
          />
          <Griglia>
            <CampoScelta
              etichetta="Priorità"
              valore={priorita}
              onChange={setPriorita}
              opzioni={PRIORITA}
              aiuto={{
                argomento: 'priorità',
                testo: 'Quanto preme: «Subito» in rosso, «A breve» in blu, «Quando posso» in verde. Non cambia l’ordine delle voci.',
              }}
            />
            <CampoData
              etichetta="Scadenza (facoltativa)"
              valore={scadenza}
              onChange={setScadenza}
              aiuto={{
                argomento: 'scadenza',
                testo: 'Il giorno entro cui vuoi finire. Lasciala vuota se non c’è. Resta un promemoria: non va nel calendario fiscale.',
              }}
            />
          </Griglia>
          <div className={s.azioni}>
            <Button type="submit" appearance="primary" className={s.pulsante} disabled={invio}>
              {inModifica ? 'Salva' : 'Aggiungi'}
            </Button>
            {scadenza ? (
              <Button className={s.pulsante} onClick={() => setScadenza('')}>
                Togli la scadenza
              </Button>
            ) : null}
            {inModifica ? (
              <Button className={s.pulsante} onClick={pulisci}>
                Annulla
              </Button>
            ) : null}
          </div>
        </Scheda>
      </form>

      <Dialog modalType="alert" open={!!daEliminare} onOpenChange={(_, d) => !d.open && setDaEliminare(null)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Eliminare la voce?</DialogTitle>
            <DialogContent>«{daEliminare?.testo}» sparisce anche dalla home e non si recupera.</DialogContent>
            <DialogActions>
              <Button className={s.pulsante} onClick={() => setDaEliminare(null)}>
                Annulla
              </Button>
              <Button appearance="primary" className={s.pulsante} onClick={() => daEliminare && void confermaEliminazione(daEliminare)}>
                Elimina
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </div>
  );
}
