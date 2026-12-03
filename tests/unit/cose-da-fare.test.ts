import { describe, expect, it } from 'vitest';
import { erroreTesto, testoScadenza, VOCI_PROPOSTE } from '@/features/cose-da-fare/elenco';

// Specifica 017, FR-007 e FR-008
describe('cose da fare', () => {
  const voci = [{ id: 'a', testo: 'Affitto stanza' }];

  it('rifiuta vuoti, testi lunghi e doppioni', () => {
    expect(erroreTesto('   ', voci)).toMatch(/Scrivi/);
    expect(erroreTesto('x'.repeat(121), voci)).toMatch(/120/);
    expect(erroreTesto(' affitto STANZA ', voci)).toMatch(/già/);
  });

  it('accetta testi validi e la stessa voce quando si rinomina', () => {
    expect(erroreTesto('x'.repeat(120), voci)).toBeNull();
    expect(erroreTesto('affitto stanza', voci, 'a')).toBeNull();
  });

  it('le quattro voci proposte sono valide e diverse', () => {
    expect(VOCI_PROPOSTE).toHaveLength(4);
    VOCI_PROPOSTE.forEach((t, i) =>
      expect(erroreTesto(t, VOCI_PROPOSTE.slice(0, i).map((testo) => ({ id: testo, testo })))).toBeNull(),
    );
  });
});

// Specifica 018, US3
describe('testo della scadenza', () => {
  const oggi = '2026-12-30';
  it.each([
    ['2026-12-30', 'Scade oggi', false],
    ['2026-12-31', 'Scade domani', false],
    ['2027-01-01', 'Scade tra 2 giorni', false],
    ['2027-01-06', 'Scade tra 7 giorni', false],
    ['2027-01-07', 'Entro il 07/01/2027', false],
    ['2026-12-29', 'Scaduta il 29/12/2026', true],
  ])('%s', (scadenza, testo, scaduta) => {
    expect(testoScadenza({ scadenza, fatta_il: null }, oggi)).toEqual({ testo, scaduta });
  });

  it("conta i giorni giusti anche con il cambio dell'ora", () => {
    expect(testoScadenza({ scadenza: '2027-03-29', fatta_il: null }, '2027-03-27')?.testo).toBe('Scade tra 2 giorni');
  });

  it('assente o già fatta: niente', () => {
    expect(testoScadenza({ scadenza: null, fatta_il: null }, oggi)).toBeNull();
    expect(testoScadenza({ scadenza: '2026-12-29', fatta_il: oggi }, oggi)).toBeNull();
  });
});
