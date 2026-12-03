/** Cose da fare (specifica 017): voci proposte e controllo del testo, senza dipendenze. */
export const VOCI_PROPOSTE = [
  'Apertura partita IVA',
  'Affitto stanza',
  'eSIM per il telefono',
  'Modifica del sito: numero eSIM, partita IVA e indirizzo della stanza',
];

export const LUNGHEZZA_MASSIMA = 120;

/** Messaggio d'errore del testo (FR-007), o null se va bene. `id` è la voce che si sta rinominando. */
export function erroreTesto(testo: string, voci: { id: string; testo: string }[], id?: string): string | null {
  const t = testo.trim();
  if (!t) return 'Scrivi la cosa da fare.';
  if (t.length > LUNGHEZZA_MASSIMA) return `Al massimo ${LUNGHEZZA_MASSIMA} caratteri.`;
  if (voci.some((v) => v.id !== id && v.testo.toLowerCase() === t.toLowerCase())) return "Questa voce c'è già.";
  return null;
}

/** Priorità (specifica 018): il nome accompagna sempre il colore. */
export type Priorita = 'subito' | 'breve' | 'calma';
export const PRIORITA: { valore: Priorita; etichetta: string }[] = [
  { valore: 'subito', etichetta: 'Subito' },
  { valore: 'breve', etichetta: 'A breve' },
  { valore: 'calma', etichetta: 'Quando posso' },
];
export const nomePriorita = (p: Priorita) => PRIORITA.find((x) => x.valore === p)!.etichetta;

/** Testo della scadenza di una voce da fare (018, US3); null se non c'è o se la voce è fatta. Date "aaaa-mm-gg". */
export function testoScadenza(
  voce: { scadenza: string | null; fatta_il: string | null },
  oggi: string,
): { testo: string; scaduta: boolean } | null {
  if (!voce.scadenza || voce.fatta_il) return null;
  const giorni = Math.round((Date.parse(voce.scadenza) - Date.parse(oggi)) / 86_400_000);
  const data = voce.scadenza.split('-').reverse().join('/');
  if (giorni < 0) return { testo: `Scaduta il ${data}`, scaduta: true };
  const testo =
    giorni === 0 ? 'Scade oggi' : giorni === 1 ? 'Scade domani' : giorni <= 7 ? `Scade tra ${giorni} giorni` : `Entro il ${data}`;
  return { testo, scaduta: false };
}
