import { describe, expect, it } from 'vitest';
import { intestazione, professioneDaTitolo } from '@/engine/consensi/intestazione';

// Specifica 016, US3 (FR-013): intestazione della carta intestata dal profilo.
const completo = {
  nome: 'Mario', cognome: 'Bianchi', titolo: 'Dott.', partita_iva: '12345678901', codice_fiscale: 'BNCMRA80A01H501U',
  indirizzo: 'Via Roma 1', cap: '00100', comune: 'Roma', provincia: 'RM',
  studio_indirizzo: 'Viale Mazzini 10', studio_cap: '00195', studio_comune: 'Roma', studio_provincia: 'RM',
  albo_ordine: 'del Lazio', albo_numero: '12345', email: 'studio@example.test', telefono: '333 1234567', sito: 'https://example.test', pec: 'mario@pec.test',
};

describe('intestazione', () => {
  it('nome con titolo, professione e Albo, studio, contatti, P.IVA', () => {
    expect(intestazione(completo)).toEqual({
      nome: 'Dott. Mario Bianchi',
      righe: [
        'Psicologo – Iscrizione all\'Albo degli Psicologi del Lazio n. 12345',
        'Viale Mazzini 10, 00195 Roma (RM)',
        'Tel. 333 1234567 · studio@example.test · example.test',
        'P.IVA 12345678901 · C.F. BNCMRA80A01H501U',
      ],
      mancanti: [],
    });
  });

  it('i dati mancanti si omettono e vengono segnalati', () => {
    const r = intestazione({ nome: 'Mario', cognome: 'Bianchi', comune: 'Roma' });
    expect(r.nome).toBe('Mario Bianchi');
    expect(r.righe).toEqual(['Psicologo/a', 'Roma']);
    expect(r.mancanti).toEqual(['iscrizione all\'Albo', 'indirizzo', 'contatti', 'partita IVA']);
  });

  it('la professione segue il titolo scelto, non il nome', () => {
    expect(professioneDaTitolo('Dott.ssa')).toBe('Psicologa');
    expect(professioneDaTitolo('Dott.')).toBe('Psicologo');
    expect(professioneDaTitolo(null)).toBe('Psicologo/a');
    expect(professioneDaTitolo('Prof.')).toBe('Psicologo/a');
  });

  it('senza indirizzo dello studio usa quello fiscale', () => {
    const senza = { ...completo, studio_indirizzo: null };
    expect(intestazione(senza).righe[1]).toBe('Via Roma 1, 00100 Roma (RM)');
  });
});
