'use client';

import { makeStyles, Title1, tokens } from '@fluentui/react-components';
import { Tariffe } from '@/features/consensi/Tariffe';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { Collegamento } from '@/ui/Moduli';
import { ProtectedPage } from '@/ui/ProtectedPage';
import { Shell } from '@/ui/Shell';

/** /app/consensi/tariffe/ — listino tariffe usato nel modulo di consenso (specifica 016, US2). */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL, minWidth: 0 },
});

export default function PaginaTariffe() {
  const s = useStili();
  return (
    <ProtectedPage>
      <Shell navigazione>
        <div className={s.colonna}>
          <Collegamento href="/consensi/" indietro>
            Consensi
          </Collegamento>
          <ConAiuto
            allineamento="centro"
            aiuto={{
              argomento: 'tariffe',
              testo: 'Il tuo listino, scritto in un posto solo. Fiscal lo riporta nel modulo di consenso; le fatture non cambiano.',
            }}
          >
            <Title1 as="h1">Tariffe</Title1>
          </ConAiuto>
          <Tariffe />
        </div>
      </Shell>
    </ProtectedPage>
  );
}
