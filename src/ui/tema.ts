import { webDarkTheme, webLightTheme, type Theme } from '@fluentui/react-components';

/**
 * Tema di Fiscal: il blu di Fluent UI 9, in versione chiara e scura. Scuro dalle 18 alle 9, ora del dispositivo
 * (specifica 019); il pulsante in alto (luna/sole) cambia fino al passaggio successivo. Una sola fonte dei colori del
 * marchio: la usano il logo, le icone e il riquadro in evidenza della home.
 */
export const COLORI = {
  blu: '#0F6CBD',
  bluChiaro: '#2B88D8',
  bluScuro: '#0B4F8F',
} as const;

export type NomeTema = 'chiaro' | 'scuro';

export const temi: Record<NomeTema, Theme> = { chiaro: webLightTheme, scuro: webDarkTheme };

const CHIAVE = 'fiscal.tema';

const MATTINA = 9;
const SERA = 18;

export const temaDellOra = (d: Date): NomeTema => (d.getHours() >= MATTINA && d.getHours() < SERA ? 'chiaro' : 'scuro');

/** Le prossime 9:00 o 18:00. */
export function prossimoCambio(d: Date): Date {
  const h = d.getHours();
  const [giorni, ora] = h < MATTINA ? [0, MATTINA] : h < SERA ? [0, SERA] : [1, MATTINA];
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + giorni, ora);
}

/** Tema in vigore: la scelta a mano ("scuro|scadenza") se non è scaduta, altrimenti quello dell'ora. */
export function temaAdesso(scelta: string | null, d: Date): NomeTema {
  const [tema, scadenza] = scelta?.split('|') ?? [];
  if ((tema === 'chiaro' || tema === 'scuro') && Number(scadenza) > d.getTime()) return tema;
  return temaDellOra(d);
}

export function temaCorrente(): NomeTema {
  let scelta: string | null = null;
  try {
    scelta = localStorage.getItem(CHIAVE);
  } catch {
    /* archivio del browser non disponibile: vale l'ora */
  }
  return temaAdesso(scelta, new Date());
}

export function salvaTema(t: NomeTema) {
  try {
    localStorage.setItem(CHIAVE, `${t}|${prossimoCambio(new Date()).getTime()}`);
  } catch {
    /* archivio del browser non disponibile: resta il tema dell'ora */
  }
}
