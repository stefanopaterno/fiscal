import { describe, expect, it } from 'vitest';
import { prossimoCambio, temaAdesso, temaDellOra } from '@/ui/tema';

// Specifica 019
const alle = (h: number, m = 0, giorno = 3) => new Date(2026, 11, giorno, h, m);

describe('tema secondo l’ora', () => {
  it.each([
    [0, 0, 'scuro'],
    [8, 59, 'scuro'],
    [9, 0, 'chiaro'],
    [17, 59, 'chiaro'],
    [18, 0, 'scuro'],
    [23, 59, 'scuro'],
  ])('%i:%i → %s', (h, m, tema) => expect(temaDellOra(alle(h, m))).toBe(tema));

  it('il cambio successivo è alle 9 o alle 18', () => {
    expect(prossimoCambio(alle(8))).toEqual(alle(9));
    expect(prossimoCambio(alle(9))).toEqual(alle(18));
    expect(prossimoCambio(alle(18))).toEqual(alle(9, 0, 4));
    expect(prossimoCambio(new Date(2026, 11, 31, 20))).toEqual(new Date(2027, 0, 1, 9));
  });

  it('la scelta a mano vale fino alla scadenza; i valori vecchi no', () => {
    const scelta = `chiaro|${alle(9, 0, 4).getTime()}`;
    expect(temaAdesso(scelta, alle(20))).toBe('chiaro');
    expect(temaAdesso(scelta, alle(18, 0, 4))).toBe('scuro');
    for (const v of ['scuro', 'boh|9999999999999', 'scuro|x', null]) expect(temaAdesso(v, alle(12))).toBe('chiaro');
  });
});
