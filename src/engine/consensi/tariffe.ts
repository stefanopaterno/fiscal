/**
 * Listino tariffe dell'utente (specifica 016, US2, FR-005…FR-009).
 *
 * Le tariffe servono SOLO a scrivere l'elenco nel modulo di consenso (`{{tariffe.presenza}}`, `{{tariffe.online}}`,
 * `{{tariffe.tutte}}`): non entrano in fattura né in alcun calcolo fiscale (FR-008). Ogni elenco è fatto di righe
 * «- ☐ …» che l'impaginazione leggera trasforma in un elenco puntato con una casella da barrare.
 */

export type Modalita = 'presenza' | 'online' | 'entrambe';

export type Tariffa = {
  nome: string;
  importo_centesimi: number;
  durata_minuti: number | null;
  modalita: Modalita;
  /** true = prestazione sanitaria esente IVA; false = non sanitaria, con IVA. */
  sanitaria: boolean;
  descrizione: string | null;
  ordine: number;
  archiviata: boolean;
};

export const NOTA_NON_SANITARIA = 'soggetta a IVA, non detraibile come spesa sanitaria';

/** «50 €», «45,50 €», «1.200 €»: decimali solo se servono, spazi normali. */
export function importoTariffa(centesimi: number): string {
  const intero = centesimi % 100 === 0;
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    useGrouping: 'always',
    minimumFractionDigits: intero ? 0 : 2,
    maximumFractionDigits: intero ? 0 : 2,
  })
    .format(centesimi / 100)
    .replace(/[  ]/g, ' ');
}

/**
 * Una riga dell'elenco: «- ☐ Nome (50 minuti): 50 € (descrizione; nota IVA)». La casella serve al paziente per
 * barrare la prestazione concordata (pattuizione del compenso, L. 124/2017).
 */
export function rigaTariffa(t: Tariffa): string {
  const durata = t.durata_minuti ? ` (${t.durata_minuti} minuti)` : '';
  const extra = [t.descrizione?.trim() || null, t.sanitaria ? null : NOTA_NON_SANITARIA].filter(Boolean);
  return `- ☐ ${t.nome.trim()}${durata}: ${importoTariffa(t.importo_centesimi)}${extra.length ? ` (${extra.join('; ')})` : ''}`;
}

const attive = (tariffe: Tariffa[], vale: (m: Modalita) => boolean) =>
  tariffe
    .filter((t) => !t.archiviata && vale(t.modalita))
    .sort((a, b) => a.ordine - b.ordine || a.nome.localeCompare(b.nome, 'it'));

/** Elenco per modalità; nessuna tariffa → null (il segnaposto diventa una riga vuota). */
function elenco(tariffe: Tariffa[], vale: (m: Modalita) => boolean): string | null {
  const righe = attive(tariffe, vale).map(rigaTariffa);
  return righe.length ? righe.join('\n') : null;
}

export function valoriTariffe(tariffe: Tariffa[]): Record<string, string | null> {
  return {
    'tariffe.presenza': elenco(tariffe, (m) => m !== 'online'),
    'tariffe.online': elenco(tariffe, (m) => m !== 'presenza'),
    'tariffe.tutte': elenco(tariffe, () => true),
  };
}
