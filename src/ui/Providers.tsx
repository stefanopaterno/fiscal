'use client';

import {
  createDOMRenderer,
  FluentProvider,
  makeStaticStyles,
  RendererProvider,
  renderToStyleElements,
  SSRProvider,
} from '@fluentui/react-components';
import { useServerInsertedHTML } from 'next/navigation';
import { NomiProvider } from '@/features/consensi/nomi';
import { OcchioProvider } from '@/features/lock/useOcchio';
import { salvaTema, temaCorrente, temi, type NomeTema } from '@/ui/tema';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

/**
 * Provider dell'interfaccia (T022, prova S5).
 * - Griffel (il motore di stili di Fluent UI 9) raccoglie gli stili durante l'esportazione statica
 *   e li scrive nell'HTML: la pagina si vede già formattata, senza "sfarfallio".
 * - Tema blu di Fluent, chiaro o scuro secondo l'ora, con il pulsante in alto per cambiare (src/ui/tema.ts).
 * - In produzione registra il service worker dell'app (solo file dell'app, mai dati).
 */
/**
 * Aree toccabili di almeno 44 px sugli schermi touch (principio VI): i campi e i menu di Fluent UI
 * sono più bassi per impostazione predefinita.
 */
const useStiliTouch = makeStaticStyles(`
/* I campi non escono mai dal loro contenitore (es. il codice a 6 cifre su iPhone). */
.fui-Input { box-sizing: border-box; width: 100%; max-width: 100%; min-width: 0; }
.fui-Input > input { min-width: 0; width: 100%; }
@media (pointer: coarse) {
  .fui-Input { min-height: 44px; }
  .fui-Input > input { min-height: 42px; }
  .fui-Select > select { min-height: 44px; }
  .fui-Checkbox, .fui-Switch, .fui-Tab { min-height: 44px; }
}
`);

function StiliTouch() {
  useStiliTouch();
  return null;
}

/** Tema in uso e cambio (pulsante luna/sole nella barra in alto). */
const ContestoTema = createContext<{ tema: NomeTema; cambia: (t: NomeTema) => void }>({
  tema: 'chiaro',
  cambia: () => undefined,
});
export const useTema = () => useContext(ContestoTema);

const EVENTO_TEMA = 'fiscal-tema';
function ascoltaTema(avvisa: () => void) {
  window.addEventListener(EVENTO_TEMA, avvisa);
  window.addEventListener('storage', avvisa); // cambio fatto in un'altra scheda
  document.addEventListener('visibilitychange', avvisa); // al ritorno in primo piano
  const orologio = setInterval(avvisa, 30_000);
  return () => {
    clearInterval(orologio);
    document.removeEventListener('visibilitychange', avvisa);
    window.removeEventListener(EVENTO_TEMA, avvisa);
    window.removeEventListener('storage', avvisa);
  };
}

export function Providers({ children }: { children: ReactNode }) {
  const [renderer] = useState(() => createDOMRenderer());
  const stiliScritti = useRef(false);
  // la pagina esportata nasce chiara; poi il tema dell'ora o la scelta ancora valida
  const tema = useSyncExternalStore(ascoltaTema, temaCorrente, () => 'chiaro' as NomeTema);

  // su carta sempre colori chiari: il testo chiaro del tema scuro non si leggerebbe
  const [inStampa, setInStampa] = useState(false);
  useEffect(() => {
    const prima = () => flushSync(() => setInStampa(true));
    const dopo = () => setInStampa(false);
    window.addEventListener('beforeprint', prima);
    window.addEventListener('afterprint', dopo);
    return () => {
      window.removeEventListener('beforeprint', prima);
      window.removeEventListener('afterprint', dopo);
    };
  }, []);
  const mostrato = inStampa ? 'chiaro' : tema;

  useServerInsertedHTML(() => {
    if (stiliScritti.current) return null;
    stiliScritti.current = true;
    return <>{renderToStyleElements(renderer)}</>;
  });

  useEffect(() => {
    document.documentElement.style.colorScheme = mostrato === 'scuro' ? 'dark' : 'light';
  }, [mostrato]);

  const cambia = (t: NomeTema) => {
    salvaTema(t);
    window.dispatchEvent(new Event(EVENTO_TEMA));
  };

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {
        // Senza service worker l'app funziona lo stesso (serve solo per l'installazione e l'avvio veloce).
      });
    }
  }, []);

  return (
    <RendererProvider renderer={renderer}>
      <SSRProvider>
        <FluentProvider theme={temi[mostrato]} style={{ minHeight: '100vh' }}>
          <StiliTouch />
          <ContestoTema.Provider value={{ tema, cambia }}>
            <OcchioProvider>
              <NomiProvider>{children}</NomiProvider>
            </OcchioProvider>
          </ContestoTema.Provider>
        </FluentProvider>
      </SSRProvider>
    </RendererProvider>
  );
}
