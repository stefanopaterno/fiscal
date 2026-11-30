import { describe, expect, it } from 'vitest';
import { blocchi, compila, datiDaRegole, RIGA_VUOTA, segnapostoSconosciuti, valoriModulo, type Persona } from '@/engine/consensi/modulo';
import { regole2027 } from '@/engine/regole/2027';

// Specifica 005, US6 (FR-019…FR-023): modulo di consenso precompilato. Il testo è dell'utente: il motore
// sostituisce solo i segnaposto del catalogo e non aggiunge né toglie altro testo.
const OGGI = '2027-03-15';

const professionista = {
  nome: 'Mario',
  cognome: 'Bianchi',
  codice_fiscale: 'BNCMRA80A01H501U',
  partita_iva: '12345678901',
  indirizzo: 'Via Roma 1',
  cap: '00100',
  comune: 'Roma',
  provincia: 'RM',
  pec: null,
  iban: 'IT60X0542811101000000123456',
  albo_ordine: 'del Lazio',
  albo_numero: '12345',
};
const adulto: Persona = {
  nome_completo: 'Anna Verdi',
  codice_fiscale: 'VRDNNA85T52H501X',
  luogo_nascita: 'Roma',
  indirizzo: 'Via Po 3',
  comune: 'Roma (RM)',
};
const regole = datiDaRegole(regole2027);

describe('segnaposto', () => {
  it('sostituisce solo i segnaposto e lascia intatto il resto del testo', () => {
    const v = valoriModulo({ professionista, paziente: adulto, ruolo: 'in_proprio', regole, firma: { data: '2027-03-15', luogo: 'Roma' }, oggi: OGGI });
    const r = compila('Io, {{paziente.nome_completo}} (C.F. {{ paziente.codice_fiscale }}), pago il {{fattura.aliquota_integrativo}} a {{professionista.nome_completo}}.', v);
    expect(r.testo).toBe('Io, Anna Verdi (C.F. VRDNNA85T52H501X), pago il 4% a Mario Bianchi.');
    expect(r.sconosciuti).toEqual([]);
  });

  it('un dato mancante diventa una riga da compilare a mano, mai un valore inventato', () => {
    const v = valoriModulo({ professionista, paziente: { nome_completo: 'Anna Verdi' }, ruolo: 'in_proprio', regole, oggi: OGGI });
    expect(compila('nato/a a {{paziente.luogo_nascita}} il {{paziente.data_nascita}}', v).testo).toBe(`nato/a a ${RIGA_VUOTA} il ${RIGA_VUOTA}`);
  });

  it('data di nascita dal codice fiscale, in formato italiano', () => {
    const v = valoriModulo({ professionista, paziente: adulto, ruolo: 'in_proprio', regole, oggi: OGGI });
    expect(v['paziente.data_nascita']).toBe('12/12/1985');
    expect(v['firma.data']).toBe(null);
  });

  it('segnala i segnaposto fuori catalogo (anche scritti male) senza doppioni', () => {
    expect(segnapostoSconosciuti('{{paziente.nome_completo}} {{pazinte.nome}} {{pazinte.nome}} {{fattura.iva}}')).toEqual(['pazinte.nome', 'fattura.iva']);
    const r = compila('Ciao {{boh}}', {});
    expect(r.testo).toBe(`Ciao ${RIGA_VUOTA}`);
    expect(r.sconosciuti).toEqual(['boh']);
  });

  it('aliquote e bollo vengono dalle regole dell\'anno', () => {
    expect(regole).toEqual({
      'fattura.aliquota_integrativo': '4%',
      'fattura.aliquota_iva': '22%',
      'fattura.soglia_bollo': '77,47 €',
      'fattura.importo_bollo': '2,00 €',
    });
  });
});

describe('chi firma', () => {
  const genitore1: Persona = { nome_completo: 'Luca Rossi', codice_fiscale: 'RSSLCU75C10H501Q', comune: 'Roma (RM)', indirizzo: 'Via Po 3' };
  const genitore2: Persona = { nome_completo: 'Sara Neri' };
  const minore: Persona = { nome_completo: 'Marco Rossi', codice_fiscale: 'RSSMRC15E12H501X' };

  it('in proprio: firma il paziente, sezioni del minore e del tutore vuote', () => {
    const v = valoriModulo({ professionista, paziente: adulto, ruolo: 'in_proprio', regole, oggi: OGGI });
    expect(v['firmatario.nome_completo']).toBe('Anna Verdi');
    expect(v['minore.nome_completo']).toBe(null);
    expect(v['assistito.nome_completo']).toBe(null);
    expect([v['casella.in_proprio'], v['casella.genitori'], v['casella.tutore']]).toEqual(['☒', '☐', '☐']);
  });

  it('genitori: il paziente va nella sezione del minore, firma il genitore 1', () => {
    const v = valoriModulo({ professionista, paziente: minore, ruolo: 'genitori', genitore1, genitore2, regole, oggi: OGGI });
    expect(v['minore.nome_completo']).toBe('Marco Rossi');
    expect(v['minore.data_nascita']).toBe('12/05/2015');
    expect(v['firmatario.nome_completo']).toBe('Luca Rossi');
    expect(v['genitore1.data_nascita']).toBe('10/03/1975');
    expect(v['genitore2.nome_completo']).toBe('Sara Neri');
    expect(v['genitore2.codice_fiscale']).toBe(null);
    expect(v['paziente.nome_completo']).toBe('Marco Rossi');
    expect(v['casella.genitori']).toBe('☒');
  });

  it('tutore: il paziente è la persona assistita, firma il tutore con i dati della nomina', () => {
    const v = valoriModulo({
      professionista,
      paziente: adulto,
      ruolo: 'tutore',
      tutore: { nome_completo: 'Paolo Gialli' },
      tutela: { tribunale: 'Roma', data_nomina: '2026-05-04' },
      regole,
      oggi: OGGI,
    });
    expect(v['assistito.nome_completo']).toBe('Anna Verdi');
    expect(v['firmatario.nome_completo']).toBe('Paolo Gialli');
    expect(v['tutela.data_nomina']).toBe('04/05/2026');
    expect(v['genitore1.nome_completo']).toBe(null);
    expect(v['casella.tutore']).toBe('☒');
  });

  it('i campi scritti vuoti o solo spazi contano come mancanti', () => {
    const v = valoriModulo({ professionista, paziente: adulto, ruolo: 'genitori', genitore1: { nome_completo: '   ' }, regole, oggi: OGGI });
    expect(v['genitore1.nome_completo']).toBe(null);
  });
});

describe('impaginazione leggera', () => {
  it('titoli, paragrafi con a capo, elenchi, righe e grassetto/corsivo', () => {
    const b = blocchi('# Titolo\n\n## 1. Oggetto\nRiga uno\nRiga **due** e *tre*\n\n- primo\n- secondo\n\n---\nFine');
    expect(b).toEqual([
      { tipo: 'titolo', livello: 1, pezzi: [{ testo: 'Titolo' }] },
      { tipo: 'titolo', livello: 2, pezzi: [{ testo: '1. Oggetto' }] },
      {
        tipo: 'paragrafo',
        righe: [
          [{ testo: 'Riga uno' }],
          [{ testo: 'Riga ' }, { testo: 'due', grassetto: true }, { testo: ' e ' }, { testo: 'tre', corsivo: true }],
        ],
      },
      { tipo: 'elenco', voci: [[{ testo: 'primo' }], [{ testo: 'secondo' }]] },
      { tipo: 'riga' },
      { tipo: 'paragrafo', righe: [[{ testo: 'Fine' }]] },
    ]);
  });

  it('nessun HTML: i tag restano testo', () => {
    expect(blocchi('<b>ciao</b>')).toEqual([{ tipo: 'paragrafo', righe: [[{ testo: '<b>ciao</b>' }]] }]);
  });

  it('asterisco spaiato resta un asterisco', () => {
    expect(blocchi('5 * 3')).toEqual([{ tipo: 'paragrafo', righe: [[{ testo: '5 * 3' }]] }]);
  });
});
