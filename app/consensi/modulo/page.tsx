'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PreparaModulo } from '@/features/consensi/PreparaModulo';
import { ProtectedPage } from '@/ui/ProtectedPage';

/**
 * /app/consensi/modulo/?paziente= — modulo di consenso precompilato da stampare o salvare in PDF (specifica 005,
 * US6). Nell'indirizzo solo l'identificativo del paziente, mai nomi o dati di terzi (FR-023).
 */
function Contenuto() {
  const id = useSearchParams().get('paziente');
  return id ? <PreparaModulo pazienteId={id} /> : null;
}

export default function PaginaModuloConsenso() {
  return (
    <ProtectedPage>
      <Suspense>
        <Contenuto />
      </Suspense>
    </ProtectedPage>
  );
}
