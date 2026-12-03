'use client';

import { makeStyles, Title1, tokens } from '@fluentui/react-components';
import { GestioneCoseDaFare } from '@/features/cose-da-fare/GestioneCoseDaFare';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { Collegamento } from '@/ui/Moduli';
import { ProtectedPage } from '@/ui/ProtectedPage';
import { Shell } from '@/ui/Shell';

/** /app/impostazioni/cose-da-fare/ — elenco mostrato in home (specifica 017, US2). */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL, minWidth: 0 },
});

export default function PaginaCoseDaFare() {
  const s = useStili();
  return (
    <ProtectedPage>
      <Shell navigazione>
        <div className={s.colonna}>
          <Collegamento href="/impostazioni/" indietro>
            Impostazioni
          </Collegamento>
          <ConAiuto
            allineamento="centro"
            aiuto={{
              argomento: 'gestione delle cose da fare',
              testo: "L'elenco con le caselle che vedi in home. Non scrivere dati di pazienti.",
            }}
          >
            <Title1 as="h1">Cose da fare</Title1>
          </ConAiuto>
          <GestioneCoseDaFare />
        </div>
      </Shell>
    </ProtectedPage>
  );
}
