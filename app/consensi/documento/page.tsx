'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PreparaDocumento } from '@/features/consensi/PreparaDocumento';
import { ProtectedPage } from '@/ui/ProtectedPage';

/**
 * /app/consensi/documento/?modello=&paziente= — documento su carta intestata (specifica 016, US3). Nell'indirizzo
 * solo identificativi, mai nomi né testo (FR-014). Senza paziente è un foglio libero.
 */
function Contenuto() {
  const q = useSearchParams();
  const paziente = q.get('paziente');
  const modello = q.get('modello');
  return <PreparaDocumento key={`${paziente}-${modello}`} pazienteId={paziente} modelloIniziale={modello} />;
}

export default function PaginaDocumento() {
  return (
    <ProtectedPage>
      <Suspense>
        <Contenuto />
      </Suspense>
    </ProtectedPage>
  );
}
