import { sitoLeggibile, studioCompleto, type Professionista } from './modulo';

/**
 * Intestazione della carta intestata (specifica 016, US3, FR-013): righe ricavate dal profilo professionale.
 * Le parti mancanti si omettono (nessun dato inventato) e vengono elencate in `mancanti`, così la pagina può
 * invitare a completare il profilo.
 */
export type Intestazione = { nome: string; righe: string[]; mancanti: string[] };

const pieno = (v?: string | null) => (v && v.trim() ? v.trim() : null);

/**
 * La professione segue il titolo scelto dall'utente nel profilo, mai il nome: «Dott.ssa» → Psicologa,
 * «Dott.» → Psicologo; senza titolo (o con un titolo diverso) la forma neutra «Psicologo/a».
 */
export function professioneDaTitolo(titolo?: string | null): string {
  const t = pieno(titolo)?.toLowerCase().replace(/\s+/g, '') ?? '';
  if (/^(dott\.?ssa|dottoressa)$/.test(t)) return 'Psicologa';
  if (/^(dott\.?|dottore)$/.test(t)) return 'Psicologo';
  return 'Psicologo/a';
}

export function intestazione(p: Professionista): Intestazione {
  const mancanti: string[] = [];
  const nome = [pieno(p.titolo), pieno(p.nome), pieno(p.cognome)].filter(Boolean).join(' ');

  const albo = pieno(p.albo_numero)
    ? `Iscrizione all'Albo degli Psicologi${pieno(p.albo_ordine) ? ` ${pieno(p.albo_ordine)}` : ''} n. ${pieno(p.albo_numero)}`
    : null;
  if (!albo) mancanti.push("iscrizione all'Albo");

  const indirizzo = studioCompleto(p);
  if (!pieno(p.studio_indirizzo) && !pieno(p.indirizzo)) mancanti.push('indirizzo');

  const contatti = [pieno(p.telefono) ? `Tel. ${pieno(p.telefono)}` : null, pieno(p.email), sitoLeggibile(p.sito)].filter(Boolean).join(' · ');
  if (!contatti) mancanti.push('contatti');

  const fiscali = [pieno(p.partita_iva) ? `P.IVA ${pieno(p.partita_iva)}` : null, pieno(p.codice_fiscale) ? `C.F. ${pieno(p.codice_fiscale)}` : null]
    .filter(Boolean)
    .join(' · ');
  if (!pieno(p.partita_iva)) mancanti.push('partita IVA');

  const professione = professioneDaTitolo(p.titolo);
  const righe = [albo ? `${professione} – ${albo}` : professione, indirizzo, contatti, fiscali].filter((r): r is string => !!r);
  return { nome, righe, mancanti };
}
