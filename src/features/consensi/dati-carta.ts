import type { Tariffa } from '@/engine/consensi/tariffe';
import { ErroreFatturazione, nuovoId } from '@/features/fatturazione/dati';
import { getSupabase } from '@/lib/supabase/client';

/**
 * Dati della specifica 016: listino tariffe e modelli di carta intestata (data-model.md). Tutto online, come i
 * consensi. Nessuna cancellazione: si archivia. Il testo compilato di un documento NON passa mai da qui
 * (costituzione 2.11.0): si registra solo l'evento «documento_preparato» con il modello.
 */
export type RigaTariffa = Tariffa & { id: string; versione: number };

export type CategoriaDocumento = 'attestazione' | 'certificato' | 'relazione' | 'indicazioni' | 'invio' | 'libero' | 'altro';
export type ModelloDocumento = {
  id: string;
  versione: number;
  titolo: string;
  categoria: CategoriaDocumento;
  testo: string;
  con_paziente: boolean;
  ordine: number;
  archiviato: boolean;
};

export const ETICHETTE_CATEGORIA: Record<CategoriaDocumento, string> = {
  attestazione: 'Attestazioni',
  certificato: 'Certificati',
  relazione: 'Relazioni',
  indicazioni: 'Indicazioni al paziente',
  invio: 'Invii ad altri specialisti',
  libero: 'Fogli liberi',
  altro: 'Altri documenti',
};

const sb = () => getSupabase();

function controlla<T>(r: { data: T; error: { message: string; code?: string; details?: string | null } | null }): T {
  if (r.error) throw new ErroreFatturazione(r.error.code === '23505' ? 'doppione' : r.error.message, r.error.details ?? undefined);
  return r.data;
}

// --- Tariffe (data-model.md, tariffe.*) ----------------------------------

export async function leggiTariffe(): Promise<RigaTariffa[]> {
  return controlla(
    await sb()
      .from('tariffe')
      .select('id, versione, nome, importo_centesimi, durata_minuti, modalita, sanitaria, descrizione, ordine, archiviata')
      .order('ordine')
      .order('nome'),
  ) as RigaTariffa[];
}

export type DatiTariffa = Omit<Tariffa, 'ordine' | 'archiviata'> & { id?: string; versione?: number; ordine?: number; archiviata?: boolean };

export async function salvaTariffa(t: DatiTariffa) {
  const riga = {
    nome: t.nome.trim(),
    importo_centesimi: t.importo_centesimi,
    durata_minuti: t.durata_minuti,
    modalita: t.modalita,
    sanitaria: t.sanitaria,
    descrizione: t.descrizione?.trim() || null,
    ...(t.ordine !== undefined ? { ordine: t.ordine } : {}),
    ...(t.archiviata !== undefined ? { archiviata: t.archiviata } : {}),
  };
  if (t.id) controlla(await sb().from('tariffe').update({ ...riga, versione: (t.versione ?? 1) + 1 }).eq('id', t.id));
  else controlla(await sb().from('tariffe').insert({ id: nuovoId(), ...riga }));
}

/** Nuovo ordine dopo uno spostamento: ogni tariffa prende la sua posizione (1, 2, 3…). */
export async function riordinaTariffe(ordinate: RigaTariffa[]) {
  await Promise.all(
    ordinate.map((t, i) =>
      t.ordine === i + 1 ? null : sb().from('tariffe').update({ ordine: i + 1, versione: t.versione + 1 }).eq('id', t.id).then(controlla),
    ),
  );
}

// --- Modelli di carta intestata (data-model.md, modelli_documento.*) ----

export async function leggiModelliDocumento(): Promise<ModelloDocumento[]> {
  return controlla(
    await sb()
      .from('modelli_documento')
      .select('id, versione, titolo, categoria, testo, con_paziente, ordine, archiviato')
      .order('categoria')
      .order('ordine')
      .order('titolo'),
  ) as ModelloDocumento[];
}

export type DatiModello = Omit<ModelloDocumento, 'id' | 'versione' | 'ordine' | 'archiviato'> & {
  id?: string;
  versione?: number;
  archiviato?: boolean;
};

export async function salvaModelloDocumento(m: DatiModello) {
  const riga = {
    titolo: m.titolo.trim(),
    categoria: m.categoria,
    testo: m.testo,
    con_paziente: m.con_paziente,
    ...(m.archiviato !== undefined ? { archiviato: m.archiviato } : {}),
  };
  if (m.id) controlla(await sb().from('modelli_documento').update({ ...riga, versione: (m.versione ?? 1) + 1 }).eq('id', m.id));
  else controlla(await sb().from('modelli_documento').insert({ id: nuovoId(), ...riga }));
}

/** Documento stampato o salvato in PDF (FR-014): evento senza contenuti, con il solo modello. */
export async function registraDocumentoPreparato(modello_documento_id: string, cliente_id: string | null) {
  controlla(
    await sb().from('eventi_consensi').insert({ id: nuovoId(), azione: 'documento_preparato', modello_documento_id, cliente_id }),
  );
}
