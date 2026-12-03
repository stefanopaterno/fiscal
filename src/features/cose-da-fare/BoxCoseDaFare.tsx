'use client';

import { Button, Checkbox, makeStyles, mergeClasses, MessageBar, MessageBarBody, ProgressBar, Text, tokens } from '@fluentui/react-components';
import { CheckmarkCircle20Filled } from '@fluentui/react-icons';
import { useEffect, useRef, useState } from 'react';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { Collegamento } from '@/ui/Moduli';
import { leggiCose, messaggioErrore, spunta, superata, type CosaDaFare } from './dati';
import { EtichetteVoce } from './EtichetteVoce';

/**
 * Cose da fare in home (specifiche 017 e 018): caselle da spuntare con un tocco. Legge per conto suo, così un errore
 * non ferma il resto della home. Vuoto: invita a creare l'elenco. Tutto fatto: una riga riapribile.
 */
const useStili = makeStyles({
  riquadro: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusXLarge,
    boxShadow: tokens.shadow2,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
  },
  intestazione: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
  },
  titolo: { margin: 0, fontWeight: tokens.fontWeightSemibold, fontSize: tokens.fontSizeBase400 },
  conteggio: { color: tokens.colorNeutralForeground3 },
  elenco: {
    listStyle: 'none',
    margin: `${tokens.spacingVerticalS} 0 0`,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  voce: {
    display: 'flex',
    alignItems: 'flex-start',
    minWidth: 0,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
    borderLeft: '4px solid transparent',
    ':hover': { backgroundColor: tokens.colorNeutralBackground2Hover },
    '@media (max-width: 600px)': { flexDirection: 'column', alignItems: 'stretch' },
  },
  subito: { borderLeftColor: tokens.colorPaletteRedBorderActive },
  breve: { borderLeftColor: tokens.colorBrandStroke1 },
  calma: { borderLeftColor: tokens.colorPaletteGreenBorderActive },
  spenta: { borderLeftColor: tokens.colorNeutralStroke2 },
  // 44 px di tocco: casella 14+16+14, prima riga di testo 12+20+12, quindi centrate tra loro anche se il testo va a capo
  // Fluent limita la casella al suo contenuto: qui occupa tutta la riga
  casella: { flex: '1 1 auto', minWidth: 0, maxWidth: 'none' },
  quadratino: { margin: `14px ${tokens.spacingHorizontalM}` },
  etichetta: { alignSelf: 'flex-start', flex: '1 1 auto', margin: 0, padding: `12px ${tokens.spacingHorizontalS} 12px 0` },
  dettagli: {
    padding: `12px ${tokens.spacingHorizontalM}`,
    flexShrink: 0,
    '@media (max-width: 600px)': { padding: `0 0 ${tokens.spacingVerticalS} 40px`, marginTop: '-4px' },
  },
  testo: { overflowWrap: 'anywhere' },
  fatta: { textDecorationLine: 'line-through', color: tokens.colorNeutralForeground3 },
  riga: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalS },
  ok: { color: tokens.colorPaletteGreenForeground1 },
  pulsante: { minHeight: '44px' },
});

export function BoxCoseDaFare() {
  const s = useStili();
  const [cose, setCose] = useState<CosaDaFare[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [aperto, setAperto] = useState(false);
  // voci con un salvataggio in corso: un secondo tocco aspetta la versione nuova
  const inCorso = useRef(new Set<string>());

  useEffect(() => {
    let vivo = true;
    leggiCose().then(
      (c) => vivo && setCose(c),
      () => vivo && setErrore('Non riesco a leggere le cose da fare.'),
    );
    return () => {
      vivo = false;
    };
  }, []);

  if (!cose) {
    return errore ? (
      <MessageBar intent="warning">
        <MessageBarBody>{errore}</MessageBarBody>
      </MessageBar>
    ) : null;
  }

  const fatte = cose.filter((c) => c.fatta_il).length;
  const vuoto = cose.length === 0;
  const tutte = !vuoto && fatte === cose.length;
  const metti = (nuova: CosaDaFare) => setCose((l) => l!.map((x) => (x.id === nuova.id ? nuova : x)));

  async function cambia(c: CosaDaFare, fatta: boolean) {
    if (inCorso.current.has(c.id)) return;
    inCorso.current.add(c.id);
    setErrore(null);
    metti({ ...c, fatta_il: fatta ? (c.fatta_il ?? 'ora') : null }); // subito, poi la riga vera
    try {
      metti(await spunta(c, fatta));
    } catch (e) {
      metti(c);
      setErrore(messaggioErrore(e));
      // si rilegge solo se è cambiata altrove: senza rete bloccherebbe la casella e coprirebbe i tocchi successivi
      if (superata(e)) await leggiCose().then(setCose, () => undefined);
    } finally {
      inCorso.current.delete(c.id);
    }
  }

  return (
    <section className={s.riquadro} aria-labelledby="cose-da-fare-home">
      <div className={s.intestazione}>
        <ConAiuto
          allineamento="centro"
          aiuto={{
            argomento: 'cose da fare',
            testo: 'Le cose da sistemare per la tua attività: tocca la casella quando ne hai finita una. È solo un promemoria, non cambia i calcoli.',
            dettaglio: 'Voci, ordine, priorità e scadenze si cambiano in Impostazioni → Cose da fare. Non scrivere dati di pazienti.',
          }}
        >
          <h2 id="cose-da-fare-home" className={s.titolo}>
            Cose da fare
          </h2>
        </ConAiuto>
        <Collegamento href="/impostazioni/cose-da-fare/">{vuoto ? "Crea l'elenco" : 'Gestisci'}</Collegamento>
      </div>
      {errore ? (
        <MessageBar intent="error" layout="multiline">
          <MessageBarBody>{errore}</MessageBarBody>
        </MessageBar>
      ) : null}
      <div className={s.riga}>
        {tutte ? <CheckmarkCircle20Filled className={s.ok} aria-hidden="true" /> : null}
        <Text className={s.conteggio} aria-live="polite">
          {vuoto ? "L'elenco è vuoto: puoi partire dalle voci proposte." : tutte ? 'Tutto fatto' : `${fatte} di ${cose.length} fatte`}
        </Text>
        {tutte ? (
          <Button appearance="subtle" className={s.pulsante} aria-expanded={aperto} onClick={() => setAperto(!aperto)}>
            {aperto ? "Nascondi l'elenco" : "Rivedi l'elenco"}
          </Button>
        ) : null}
      </div>
      {vuoto || tutte ? null : (
        <ProgressBar value={fatte} max={cose.length} thickness="large" color="success" aria-label="Avanzamento delle cose da fare" />
      )}
      {!tutte || aperto ? (
        <ul className={s.elenco}>
          {cose.map((c) => (
            <li key={c.id} className={mergeClasses(s.voce, s[c.fatta_il ? 'spenta' : c.priorita])}>
              <Checkbox
                className={s.casella}
                checked={!!c.fatta_il}
                onChange={(_, d) => void cambia(c, !!d.checked)}
                indicator={{ className: s.quadratino }}
                label={{
                  className: s.etichetta,
                  children: <span className={mergeClasses(s.testo, !!c.fatta_il && s.fatta)}>{c.testo}</span>,
                }}
              />
              <div className={s.dettagli}>
                <EtichetteVoce voce={c} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
