import { formattaEuro } from '../importi';
import type { RegoleFatturazione } from '../regole/tipi';
import { nascitaDaCodiceFiscale } from './paziente';

/**
 * Modulo di consenso precompilato (specifica 005, US6, FR-019…FR-023).
 *
 * Il testo è dell'utente (FR-009): questo motore sostituisce SOLO i segnaposto `{{...}}` del catalogo con dati
 * che Fiscal conosce già (profilo, scheda paziente, regole dell'anno) e non aggiunge né toglie altro testo.
 * Un dato mancante diventa una riga da compilare a penna: nessun valore inventato (FR-022).
 * L'impaginazione è un markdown leggero (titoli, paragrafi, elenchi, grassetto, corsivo) senza HTML,
 * così il testo non può iniettare nulla nel foglio stampato.
 */

export const RIGA_VUOTA = '____________________';

export type Persona = {
  nome_completo?: string | null;
  luogo_nascita?: string | null;
  /** AAAA-MM-GG; se manca si ricava dal codice fiscale. */
  data_nascita?: string | null;
  codice_fiscale?: string | null;
  indirizzo?: string | null;
  /** Comune di residenza, con la provincia se serve: «Roma (RM)». */
  comune?: string | null;
};

export type Professionista = {
  nome?: string | null;
  cognome?: string | null;
  codice_fiscale?: string | null;
  partita_iva?: string | null;
  indirizzo?: string | null;
  cap?: string | null;
  comune?: string | null;
  provincia?: string | null;
  pec?: string | null;
  iban?: string | null;
  albo_ordine?: string | null;
  albo_numero?: string | null;
};

export type RuoloModulo = 'in_proprio' | 'genitori' | 'tutore';

const CAMPI_PERSONA: { campo: keyof Persona; etichetta: string }[] = [
  { campo: 'nome_completo', etichetta: 'nome e cognome' },
  { campo: 'luogo_nascita', etichetta: 'luogo di nascita' },
  { campo: 'data_nascita', etichetta: 'data di nascita' },
  { campo: 'codice_fiscale', etichetta: 'codice fiscale' },
  { campo: 'indirizzo', etichetta: 'via e numero' },
  { campo: 'comune', etichetta: 'comune di residenza' },
];

const PERSONE: { prefisso: string; chi: string }[] = [
  { prefisso: 'paziente', chi: 'Il paziente (sempre)' },
  { prefisso: 'firmatario', chi: 'Chi firma: paziente, genitore 1 o tutore' },
  { prefisso: 'minore', chi: 'Il paziente, solo se firmano i genitori' },
  { prefisso: 'assistito', chi: 'Il paziente, solo se firma il tutore' },
  { prefisso: 'genitore1', chi: 'Genitore 1 (scritto al momento)' },
  { prefisso: 'genitore2', chi: 'Genitore 2 (scritto al momento)' },
  { prefisso: 'tutore', chi: 'Tutore o amministratore di sostegno (scritto al momento)' },
];

export type VoceCatalogo = { chiave: string; gruppo: string; etichetta: string };

/** Segnaposto ammessi (FR-020), raggruppati come li mostra l'editor. */
export const CATALOGO: VoceCatalogo[] = [
  ...[
    ['nome', 'nome'],
    ['cognome', 'cognome'],
    ['nome_completo', 'nome e cognome'],
    ['codice_fiscale', 'codice fiscale'],
    ['partita_iva', 'partita IVA'],
    ['indirizzo', 'indirizzo'],
    ['cap', 'CAP'],
    ['comune', 'comune'],
    ['provincia', 'provincia'],
    ['indirizzo_completo', 'indirizzo, CAP, comune e provincia'],
    ['pec', 'PEC'],
    ['iban', 'IBAN'],
    ['albo_ordine', 'Ordine (es. «del Lazio»)'],
    ['albo_numero', 'numero di iscrizione'],
  ].map(([c, e]) => ({ chiave: `professionista.${c}`, gruppo: 'Tu (dal profilo)', etichetta: e! })),
  ...PERSONE.flatMap((p) => CAMPI_PERSONA.map((c) => ({ chiave: `${p.prefisso}.${c.campo}`, gruppo: p.chi, etichetta: c.etichetta }))),
  { chiave: 'tutela.tribunale', gruppo: 'Nomina del tutore', etichetta: 'tribunale' },
  { chiave: 'tutela.data_nomina', gruppo: 'Nomina del tutore', etichetta: 'data della nomina' },
  { chiave: 'fattura.aliquota_integrativo', gruppo: 'Regole dell\'anno', etichetta: 'contributo integrativo ENPAP (es. 4%)' },
  { chiave: 'fattura.aliquota_iva', gruppo: 'Regole dell\'anno', etichetta: 'IVA ordinaria (es. 22%)' },
  { chiave: 'fattura.soglia_bollo', gruppo: 'Regole dell\'anno', etichetta: 'soglia del bollo (77,47 €)' },
  { chiave: 'fattura.importo_bollo', gruppo: 'Regole dell\'anno', etichetta: 'importo del bollo (2,00 €)' },
  { chiave: 'firma.data', gruppo: 'Firma', etichetta: 'data della firma' },
  { chiave: 'firma.luogo', gruppo: 'Firma', etichetta: 'luogo della firma' },
  { chiave: 'casella.in_proprio', gruppo: 'Caselle', etichetta: '☒ se firma il paziente' },
  { chiave: 'casella.genitori', gruppo: 'Caselle', etichetta: '☒ se firmano i genitori' },
  { chiave: 'casella.tutore', gruppo: 'Caselle', etichetta: '☒ se firma il tutore' },
];

const AMMESSI = new Set(CATALOGO.map((v) => v.chiave));
const SEGNAPOSTO = /\{\{\s*([^{}]*?)\s*\}\}/g;

export type Valori = Record<string, string | null | undefined>;

/** Segnaposto non riconosciuti, nell'ordine in cui compaiono e senza doppioni. */
export function segnapostoSconosciuti(testo: string): string[] {
  const visti = new Set<string>();
  for (const m of testo.matchAll(SEGNAPOSTO)) if (!AMMESSI.has(m[1]!)) visti.add(m[1]!);
  return [...visti];
}

/** Sostituisce i segnaposto; dato assente o segnaposto sconosciuto → riga vuota. */
export function compila(testo: string, valori: Valori): { testo: string; sconosciuti: string[] } {
  return {
    testo: testo.replace(SEGNAPOSTO, (_, k: string) => {
      const v = AMMESSI.has(k) ? valori[k] : null;
      return v && v.trim() ? v : RIGA_VUOTA;
    }),
    sconosciuti: segnapostoSconosciuti(testo),
  };
}

const spazi = (t: string) => t.replace(/ | /g, ' ');
const percento = (f: number) => `${spazi(new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(f * 100))}%`;

/** Valori delle regole dell'anno (principio I: mai scritti nella UI). */
export function datiDaRegole(r: RegoleFatturazione): Valori {
  return {
    'fattura.aliquota_integrativo': percento(r.aliquotaIntegrativo.valore),
    'fattura.aliquota_iva': percento(r.aliquotaIva.valore),
    'fattura.soglia_bollo': spazi(formattaEuro(r.sogliaBollo.valore)),
    'fattura.importo_bollo': spazi(formattaEuro(r.importoBollo.valore)),
  };
}

const pieno = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);
const dataIt = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null;
};
const due = (n: number) => String(n).padStart(2, '0');

function valoriPersona(prefisso: string, p: Persona | null | undefined, oggi: string): Valori {
  const nascita = p?.codice_fiscale ? nascitaDaCodiceFiscale(p.codice_fiscale, oggi) : null;
  const daCf = nascita ? `${due(nascita.giorno)}/${due(nascita.mese)}/${nascita.anno}` : null;
  return {
    [`${prefisso}.nome_completo`]: pieno(p?.nome_completo),
    [`${prefisso}.luogo_nascita`]: pieno(p?.luogo_nascita),
    [`${prefisso}.data_nascita`]: dataIt(p?.data_nascita) ?? daCf,
    [`${prefisso}.codice_fiscale`]: pieno(p?.codice_fiscale)?.toUpperCase() ?? null,
    [`${prefisso}.indirizzo`]: pieno(p?.indirizzo),
    [`${prefisso}.comune`]: pieno(p?.comune),
  };
}

function valoriProfessionista(p: Professionista): Valori {
  const nomeCompleto = [pieno(p.nome), pieno(p.cognome)].filter(Boolean).join(' ') || null;
  const luogo = [pieno(p.cap), pieno(p.comune)].filter(Boolean).join(' ');
  const completo = [pieno(p.indirizzo), [luogo, pieno(p.provincia) ? `(${p.provincia!.trim()})` : ''].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');
  const v: Valori = { 'professionista.nome_completo': nomeCompleto, 'professionista.indirizzo_completo': completo || null };
  for (const k of ['nome', 'cognome', 'codice_fiscale', 'partita_iva', 'indirizzo', 'cap', 'comune', 'provincia', 'pec', 'iban', 'albo_ordine', 'albo_numero'] as const)
    v[`professionista.${k}`] = pieno(p[k]);
  return v;
}

export type InputModulo = {
  professionista: Professionista;
  paziente: Persona;
  ruolo: RuoloModulo;
  genitore1?: Persona;
  genitore2?: Persona;
  tutore?: Persona;
  tutela?: { tribunale?: string | null; data_nomina?: string | null };
  regole: Valori;
  firma?: { data?: string | null; luogo?: string | null };
  /** Per il secolo della data di nascita dal codice fiscale. */
  oggi: string;
};

/**
 * Tutti i valori del catalogo per un modulo. I dati di genitori e tutore arrivano dalla pagina di preparazione
 * e vivono solo in memoria (FR-023): questo motore non li conserva.
 */
export function valoriModulo(i: InputModulo): Valori {
  const firmatario = i.ruolo === 'genitori' ? i.genitore1 : i.ruolo === 'tutore' ? i.tutore : i.paziente;
  const ruoloSi = (r: RuoloModulo) => (i.ruolo === r ? '☒' : '☐');
  return {
    ...valoriProfessionista(i.professionista),
    ...valoriPersona('paziente', i.paziente, i.oggi),
    ...valoriPersona('firmatario', firmatario, i.oggi),
    ...valoriPersona('minore', i.ruolo === 'genitori' ? i.paziente : null, i.oggi),
    ...valoriPersona('assistito', i.ruolo === 'tutore' ? i.paziente : null, i.oggi),
    ...valoriPersona('genitore1', i.ruolo === 'genitori' ? i.genitore1 : null, i.oggi),
    ...valoriPersona('genitore2', i.ruolo === 'genitori' ? i.genitore2 : null, i.oggi),
    ...valoriPersona('tutore', i.ruolo === 'tutore' ? i.tutore : null, i.oggi),
    'tutela.tribunale': i.ruolo === 'tutore' ? pieno(i.tutela?.tribunale) : null,
    'tutela.data_nomina': i.ruolo === 'tutore' ? dataIt(i.tutela?.data_nomina) : null,
    ...i.regole,
    'firma.data': dataIt(i.firma?.data),
    'firma.luogo': pieno(i.firma?.luogo),
    'casella.in_proprio': ruoloSi('in_proprio'),
    'casella.genitori': ruoloSi('genitori'),
    'casella.tutore': ruoloSi('tutore'),
  };
}

// --- Impaginazione leggera -------------------------------------------------

export type Pezzo = { testo: string; grassetto?: true; corsivo?: true };
export type Blocco =
  | { tipo: 'titolo'; livello: 1 | 2 | 3; pezzi: Pezzo[] }
  | { tipo: 'paragrafo'; righe: Pezzo[][] }
  | { tipo: 'elenco'; voci: Pezzo[][] }
  | { tipo: 'riga' };

/** Grassetto `**…**` e corsivo `*…*` in linea; un asterisco spaiato resta testo. */
export function inLinea(t: string): Pezzo[] {
  const pezzi: Pezzo[] = [];
  const re = /\*\*(.+?)\*\*|\*(?!\s)(.+?)(?<!\s)\*/g;
  let da = 0;
  for (const m of t.matchAll(re)) {
    if (m.index! > da) pezzi.push({ testo: t.slice(da, m.index) });
    pezzi.push(m[1] !== undefined ? { testo: m[1], grassetto: true } : { testo: m[2]!, corsivo: true });
    da = m.index! + m[0].length;
  }
  if (da < t.length) pezzi.push({ testo: t.slice(da) });
  return pezzi;
}

export function blocchi(testo: string): Blocco[] {
  const out: Blocco[] = [];
  let paragrafo: Pezzo[][] | null = null;
  let elenco: Pezzo[][] | null = null;
  const chiudi = () => {
    paragrafo = null;
    elenco = null;
  };
  for (const grezza of testo.replace(/\r\n?/g, '\n').split('\n')) {
    const riga = grezza.trimEnd();
    const titolo = /^(#{1,3})\s+(.*)$/.exec(riga);
    const voce = /^\s*[-*]\s+(.*)$/.exec(riga);
    if (!riga.trim()) chiudi();
    else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(riga)) {
      chiudi();
      out.push({ tipo: 'riga' });
    } else if (titolo) {
      chiudi();
      out.push({ tipo: 'titolo', livello: titolo[1]!.length as 1 | 2 | 3, pezzi: inLinea(titolo[2]!.trim()) });
    } else if (voce) {
      paragrafo = null;
      if (!elenco) out.push({ tipo: 'elenco', voci: (elenco = []) });
      elenco.push(inLinea(voce[1]!.trim()));
    } else {
      elenco = null;
      if (!paragrafo) out.push({ tipo: 'paragrafo', righe: (paragrafo = []) });
      paragrafo.push(inLinea(riga.trim()));
    }
  }
  return out;
}
