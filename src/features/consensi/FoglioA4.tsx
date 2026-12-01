'use client';

import { makeStyles, tokens } from '@fluentui/react-components';
import { Fragment, type ReactNode } from 'react';
import type { Intestazione } from '@/engine/consensi/intestazione';
import type { Blocco, Persona, Pezzo } from '@/engine/consensi/modulo';
import type { Cliente } from '@/features/fatturazione/dati';

/**
 * Foglio A4 da stampare o salvare in PDF dal browser (005 US6 e 016 US3). Il testo arriva già impaginato dal motore
 * (`blocchi`): niente HTML dal testo dell'utente. Con `intestazione` il foglio diventa carta intestata: una tabella
 * con l'intestazione nel `thead`, che i browser ripetono in cima a ogni pagina stampata, e il numero di pagina in
 * fondo (`@page`, dove il browser lo supporta; altrove manca senza rompere la stampa).
 */
const useStili = makeStyles({
  foglio: {
    backgroundColor: 'white',
    color: '#1a1a1a',
    maxWidth: '210mm',
    width: '100%',
    minHeight: '297mm',
    margin: '0 auto',
    padding: '18mm 18mm',
    boxSizing: 'border-box',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: '10.5pt',
    lineHeight: 1.5,
    boxShadow: tokens.shadow16,
    overflowWrap: 'anywhere',
    '@media (max-width: 600px)': { padding: '8mm 6mm', minHeight: 'auto' },
    '@media print': { boxShadow: 'none', padding: 0, minHeight: 'auto', maxWidth: 'none' },
  },
  tabella: { width: '100%', borderCollapse: 'collapse' },
  testa: { display: 'table-header-group' },
  cella: { padding: 0, verticalAlign: 'top', textAlign: 'left', fontWeight: 'normal' },
  intestazione: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5mm',
    paddingBottom: '3mm',
    marginBottom: '6mm',
    borderBottom: '0.75pt solid #1a1a1a',
    fontFamily: 'Helvetica, Arial, sans-serif',
  },
  nome: { fontSize: '14pt', fontWeight: 700, letterSpacing: '0.02em' },
  rigaIntestazione: { fontSize: '8.5pt', color: '#444' },
  h1: { fontSize: '13pt', fontWeight: 700, margin: '5mm 0 3mm', textAlign: 'center' },
  h2: { fontSize: '11pt', fontWeight: 700, margin: '5mm 0 2mm', breakAfter: 'avoid' },
  h3: { fontSize: '10.5pt', fontWeight: 700, margin: '4mm 0 1.5mm', breakAfter: 'avoid' },
  p: { margin: '0 0 2.5mm', textAlign: 'justify' },
  ul: { margin: '0 0 2.5mm', paddingLeft: '6mm' },
  hr: { border: 0, borderTop: '0.75pt solid #999', margin: '4mm 0' },
});

/** Margini A4 e numero di pagina per la carta intestata (regola globale: vale solo mentre il foglio è montato). */
const PAGINA = `@page { size: A4; margin: 16mm 18mm 18mm; @bottom-center { content: "Pagina " counter(page) " di " counter(pages); font: 8pt Helvetica, Arial, sans-serif; color: #666; } }`;

export function personaDaCliente(c: Cliente): Persona {
  return {
    nome_completo: [c.nome, c.cognome].filter(Boolean).join(' '),
    codice_fiscale: c.codice_fiscale,
    luogo_nascita: c.luogo_nascita ?? null,
    indirizzo: c.indirizzo,
    comune: c.comune ? `${c.comune}${c.provincia ? ` (${c.provincia})` : ''}` : null,
  };
}

function Righe({ pezzi }: { pezzi: Pezzo[] }) {
  return (
    <>
      {pezzi.map((p, i) => {
        let n: ReactNode = p.testo;
        if (p.corsivo) n = <em>{n}</em>;
        if (p.grassetto) n = <strong>{n}</strong>;
        return <Fragment key={i}>{n}</Fragment>;
      })}
    </>
  );
}

function Corpo({ blocchi }: { blocchi: Blocco[] }) {
  const s = useStili();
  return (
    <>
      {blocchi.map((b, i) => {
        if (b.tipo === 'riga') return <hr key={i} className={s.hr} />;
        if (b.tipo === 'titolo') {
          const C = b.livello === 1 ? 'h1' : b.livello === 2 ? 'h2' : 'h3';
          return (
            <C key={i} className={b.livello === 1 ? s.h1 : b.livello === 2 ? s.h2 : s.h3}>
              <Righe pezzi={b.pezzi} />
            </C>
          );
        }
        if (b.tipo === 'elenco')
          return (
            <ul key={i} className={s.ul}>
              {b.voci.map((v, j) => (
                <li key={j}>
                  <Righe pezzi={v} />
                </li>
              ))}
            </ul>
          );
        return (
          <p key={i} className={s.p}>
            {b.righe.map((r, j) => (
              <Fragment key={j}>
                {j ? <br /> : null}
                <Righe pezzi={r} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

export function FoglioA4({ blocchi, etichetta, intestazione }: { blocchi: Blocco[]; etichetta: string; intestazione?: Intestazione }) {
  const s = useStili();
  if (!intestazione)
    return (
      <article className={s.foglio} aria-label={etichetta}>
        <Corpo blocchi={blocchi} />
      </article>
    );
  return (
    <article className={s.foglio} aria-label={etichetta}>
      <style>{PAGINA}</style>
      <table className={s.tabella} role="presentation">
        <thead className={s.testa}>
          <tr>
            <th className={s.cella}>
              <div className={s.intestazione}>
                {intestazione.nome ? <span className={s.nome}>{intestazione.nome}</span> : null}
                {intestazione.righe.map((r) => (
                  <span key={r} className={s.rigaIntestazione}>
                    {r}
                  </span>
                ))}
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={s.cella}>
              <Corpo blocchi={blocchi} />
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
