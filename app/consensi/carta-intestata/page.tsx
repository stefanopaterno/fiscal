'use client';

import { makeStyles, Title1, tokens } from '@fluentui/react-components';
import { ModelliDocumento } from '@/features/consensi/ModelliDocumento';
import { ConAiuto } from '@/ui/AiutoContestuale';
import { Collegamento } from '@/ui/Moduli';
import { ProtectedPage } from '@/ui/ProtectedPage';
import { Shell } from '@/ui/Shell';

/** /app/consensi/carta-intestata/ — modelli di carta intestata e foglio libero (specifica 016, US4). */
const useStili = makeStyles({
  colonna: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalL, minWidth: 0 },
});

export default function PaginaCartaIntestata() {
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
              argomento: 'carta intestata',
              testo: 'I tuoi modelli di attestazioni, certificati, relazioni e indicazioni, con l\'intestazione presa dal tuo profilo.',
            }}
          >
            <Title1 as="h1">Carta intestata</Title1>
          </ConAiuto>
          <ModelliDocumento />
        </div>
      </Shell>
    </ProtectedPage>
  );
}
