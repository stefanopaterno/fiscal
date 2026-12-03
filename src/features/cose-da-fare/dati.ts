import { ErroreFatturazione, nuovoId } from '@/features/fatturazione/dati';
import { getSupabase } from '@/lib/supabase/client';
import { dataInIso } from '@/ui/Moduli';
import type { Priorita } from './elenco';

/** Dati delle specifiche 017 e 018 (data-model.md, cose_da_fare). Solo online. */
export type DatiVoce = { testo: string; priorita: Priorita; scadenza: string | null };
export type CosaDaFare = DatiVoce & { id: string; versione: number; ordine: number; fatta_il: string | null };

const COLONNE = 'id, versione, testo, ordine, fatta_il, priorita, scadenza';

const tabella = () => getSupabase().from('cose_da_fare');

function controlla<T>(r: { data: T; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new ErroreFatturazione(r.error.code === '23505' ? 'doppione' : r.error.message);
  return r.data;
}

export async function leggiCose(): Promise<CosaDaFare[]> {
  return controlla(
    await tabella().select(COLONNE).order('ordine').order('creato_il'),
  ) as CosaDaFare[];
}

export async function aggiungiCose(voci: DatiVoce[], dopo: number) {
  controlla(await tabella().insert(voci.map((v, i) => ({ ...v, id: nuovoId(), testo: v.testo.trim(), ordine: dopo + i + 1 }))));
}

/** Modifica solo se la voce non è cambiata su un altro dispositivo; restituisce la riga aggiornata. */
async function modifica(c: CosaDaFare, campi: Partial<Omit<CosaDaFare, 'id' | 'versione'>>): Promise<CosaDaFare> {
  const righe = controlla(
    await tabella().update(campi).eq('id', c.id).eq('versione', c.versione).select(COLONNE),
  ) as CosaDaFare[] | null;
  if (!righe?.[0]) throw new ErroreFatturazione('superata');
  return righe[0];
}

/** La data è quella vera, non la «data di prova»: l'elenco riguarda cose reali. */
export const spunta = (c: CosaDaFare, fatta: boolean) => modifica(c, { fatta_il: fatta ? dataInIso(new Date()) : null });

export const aggiorna = (c: CosaDaFare, v: DatiVoce) => modifica(c, { ...v, testo: v.testo.trim() });

export async function riordina(ordinate: CosaDaFare[]) {
  await Promise.all(ordinate.map((c, i) => (c.ordine === i + 1 ? null : modifica(c, { ordine: i + 1 }))));
}

export async function elimina(c: CosaDaFare) {
  controlla(await tabella().delete().eq('id', c.id));
}

export const superata = (e: unknown) => e instanceof ErroreFatturazione && e.codice === 'superata';

/** Frase per l'utente dopo un salvataggio non riuscito. */
export function messaggioErrore(e: unknown): string {
  const codice = e instanceof ErroreFatturazione ? e.codice : '';
  if (codice === 'doppione') return "Questa voce c'è già.";
  if (superata(e)) return "L'elenco è cambiato su un altro dispositivo: ora è aggiornato, riprova.";
  return 'Non sono riuscito a salvare: controlla la connessione e riprova.';
}
