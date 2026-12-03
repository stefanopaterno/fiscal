'use client';

import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Calendar16Regular, Warning16Filled } from '@fluentui/react-icons';
import { dataInIso } from '@/ui/Moduli';
import type { CosaDaFare } from './dati';
import { nomePriorita, testoScadenza } from './elenco';

/** Priorità e scadenza di una voce (specifica 018): nome e colore, in home e nelle Impostazioni. */
const useStili = makeStyles({
  riga: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalS },
  scadenza: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXXS,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    whiteSpace: 'nowrap',
  },
  scaduta: { color: tokens.colorPaletteRedForeground1, fontWeight: tokens.fontWeightSemibold },
  priorita: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold,
    borderRadius: tokens.borderRadiusCircular,
    padding: `2px ${tokens.spacingHorizontalS}`,
    whiteSpace: 'nowrap',
  },
  subito: { backgroundColor: tokens.colorPaletteRedBackground2, color: tokens.colorPaletteRedForeground2 },
  breve: { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2 },
  calma: { backgroundColor: tokens.colorPaletteGreenBackground2, color: tokens.colorPaletteGreenForeground2 },
  fatta: { backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground3 },
});

export function EtichetteVoce({ voce }: { voce: CosaDaFare }) {
  const s = useStili();
  // giorno vero, non la «data di prova», come per la spunta
  const scadenza = testoScadenza(voce, dataInIso(new Date()));
  return (
    <div className={s.riga}>
      {scadenza ? (
        <span className={mergeClasses(s.scadenza, scadenza.scaduta && s.scaduta)}>
          {scadenza.scaduta ? <Warning16Filled aria-hidden="true" /> : <Calendar16Regular aria-hidden="true" />}
          {scadenza.testo}
        </span>
      ) : null}
      <span className={mergeClasses(s.priorita, s[voce.fatta_il ? 'fatta' : voce.priorita])}>{nomePriorita(voce.priorita)}</span>
    </div>
  );
}
