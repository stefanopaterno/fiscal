import { describe, expect, it } from 'vitest';
import { compila, blocchi, RIGA_VUOTA } from '@/engine/consensi/modulo';
import { rigaTariffa, valoriTariffe, type Tariffa } from '@/engine/consensi/tariffe';

// Specifica 016, US2 (FR-005…FR-009): listino tariffe nel modulo di consenso.
const t = (x: Partial<Tariffa> & { nome: string; importo_centesimi: number }): Tariffa => ({
  durata_minuti: null, modalita: 'entrambe', sanitaria: true, descrizione: null, ordine: 0, archiviata: false, ...x,
});
const listino: Tariffa[] = [
  t({ nome: 'Coppia', importo_centesimi: 7000, ordine: 2, modalita: 'presenza' }),
  t({ nome: 'Individuale', importo_centesimi: 5000, durata_minuti: 50, ordine: 1 }),
  t({ nome: 'Online breve', importo_centesimi: 4550, ordine: 3, modalita: 'online' }),
  t({ nome: 'Tutoraggio', importo_centesimi: 3000, ordine: 4, sanitaria: false }),
  t({ nome: 'Vecchia', importo_centesimi: 4000, ordine: 0, archiviata: true }),
];

describe('riga di una tariffa', () => {
  it('casella da barrare, nome, durata e importo intero senza decimali', () => {
    expect(rigaTariffa(listino[1]!)).toBe('- ☐ Individuale (50 minuti): 50 €');
  });
  it('importo con centesimi in formato italiano', () => {
    expect(rigaTariffa(listino[2]!)).toBe('- ☐ Online breve: 45,50 €');
  });
  it('le non sanitarie dicono che sono soggette a IVA', () => {
    expect(rigaTariffa(listino[3]!)).toBe('- ☐ Tutoraggio: 30 € (soggetta a IVA, non detraibile come spesa sanitaria)');
  });
  it('la descrizione segue tra parentesi', () => {
    expect(rigaTariffa(t({ nome: 'Gruppo', importo_centesimi: 120000, descrizione: 'percorso di 8 incontri' })))
      .toBe('- ☐ Gruppo: 1.200 € (percorso di 8 incontri)');
  });
});

describe('elenchi per modalità', () => {
  const v = valoriTariffe(listino);
  it('in presenza: presenza ed entrambe, nell\'ordine, senza archiviate', () => {
    expect(v['tariffe.presenza']).toBe(
      '- ☐ Individuale (50 minuti): 50 €\n- ☐ Coppia: 70 €\n- ☐ Tutoraggio: 30 € (soggetta a IVA, non detraibile come spesa sanitaria)');
  });
  it('online: online ed entrambe', () => {
    expect(v['tariffe.online']).toBe(
      '- ☐ Individuale (50 minuti): 50 €\n- ☐ Online breve: 45,50 €\n- ☐ Tutoraggio: 30 € (soggetta a IVA, non detraibile come spesa sanitaria)');
  });
  it('tutte: tutte le attive', () => {
    expect(v['tariffe.tutte']!.split('\n')).toHaveLength(4);
  });
  it('nessuna tariffa attiva → riga vuota', () => {
    expect(compila('{{tariffe.online}}', valoriTariffe([listino[4]!])).testo).toBe(RIGA_VUOTA);
  });
  it('nel testo diventa un elenco puntato', () => {
    const b = blocchi(compila('Tariffe:\n\n{{tariffe.presenza}}', v).testo);
    expect(b[1]).toMatchObject({ tipo: 'elenco' });
    expect((b[1] as { voci: unknown[] }).voci).toHaveLength(3);
  });
});
