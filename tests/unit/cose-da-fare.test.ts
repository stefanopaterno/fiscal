import { describe, expect, it } from 'vitest';
import { erroreTesto, VOCI_PROPOSTE } from '@/features/cose-da-fare/elenco';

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
