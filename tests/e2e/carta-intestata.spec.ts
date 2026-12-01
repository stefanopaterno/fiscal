import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { admin, eliminaUtente, type UtenteProva } from '../integration/_supabase-locale';
import { entraNelBrowser, utenteConTelefono } from './_aiuti';

// Specifica 016: dati dello studio nel profilo, tariffe nel modulo di consenso, documento su carta intestata
// compilato dalla scheda del paziente senza che il testo resti salvato.
const CF_ADULTO = 'VRDNNA85' + 'T52H501X';

let utente: UtenteProva | undefined;
test.afterEach(async () => {
  await eliminaUtente(utente);
  utente = undefined;
});

test('tariffe nel consenso e attestazione su carta intestata senza conservare il testo', async ({ page }) => {
  test.setTimeout(120_000);
  const u = await utenteConTelefono();
  utente = u.utente;
  const owner = { owner_id: u.utente.id };
  const paziente = randomUUID();
  const tipo = randomUUID();
  const modelloDoc = randomUUID();
  await admin.from('profilo_professionale').insert({
    ...owner,
    id: randomUUID(),
    nome: 'Maria',
    cognome: 'Rossi',
    titolo: 'Dott.ssa',
    comune: 'Roma',
    indirizzo: 'Via Roma 1',
    cap: '00100',
    provincia: 'RM',
    albo_ordine: 'del Lazio',
    albo_numero: '99999',
    partita_iva: '12345678903',
  });
  await admin.from('clienti').insert({ ...owner, id: paziente, tipo: 'persona_fisica', nome: 'Anna', cognome: 'Verdi', codice_fiscale: CF_ADULTO });
  await admin.from('tipi_consenso').insert({ ...owner, id: tipo, nome: 'Percorso in presenza' });
  await admin.from('modelli_consenso').insert({
    ...owner,
    id: randomUUID(),
    tipo_consenso_id: tipo,
    titolo: 'In presenza',
    versione_testo: '1.0',
    in_vigore_dal: '2026-01-01',
    testo: '# CONSENSO\n\nTariffe:\n\n{{tariffe.presenza}}\n\nContatti: {{professionista.email}}',
  });
  await admin.from('modelli_documento').insert({
    ...owner,
    id: modelloDoc,
    titolo: 'Attestazione di presenza',
    categoria: 'attestazione',
    testo: '# ATTESTAZIONE\n\nSi attesta che {{paziente.nome_completo}} era presente il {{documento.data}}.\n\n{{documento.luogo}}, {{documento.data}}',
  });
  await entraNelBrowser(page, u.utente, u.codice);

  // 1) Dati dello studio: e-mail nel profilo
  await page.goto('/app/impostazioni/attivita/');
  await page.getByLabel(/^E-mail dello studio/).fill('studio@example.test');
  await page.getByRole('button', { name: 'Salva i dati' }).click();
  await expect.poll(async () => (await admin.from('profilo_professionale').select('email').eq('owner_id', u.utente.id).single()).data?.email).toBe('studio@example.test');

  // 2) Tariffe: una sanitaria e una con IVA
  await page.goto('/app/consensi/tariffe/');
  await page.getByLabel(/^Prestazione/).fill('Seduta individuale');
  await page.getByLabel(/^Importo/).fill('50');
  await page.getByLabel(/^Durata in minuti/).fill('50');
  await expect(page.getByText('Seduta individuale (50 minuti): 50 €')).toBeVisible(); // anteprima dal motore
  await page.getByRole('button', { name: 'Aggiungi la tariffa' }).click();
  await expect(page.getByText('Tariffa aggiunta.', { exact: true })).toBeVisible();
  await page.getByLabel(/^Prestazione/).fill('Tutoraggio');
  await page.getByLabel(/^Importo/).fill('30');
  await page.getByLabel(/^Che prestazione è/).selectOption('non_sanitaria');
  await page.getByRole('button', { name: 'Aggiungi la tariffa' }).click();
  await expect(page.getByText('Tariffa aggiunta.', { exact: true })).toBeVisible();

  // nel consenso l'elenco aggiornato e il contatto dello studio
  await page.goto(`/app/consensi/modulo/?paziente=${paziente}`);
  const consenso = page.getByRole('article', { name: 'Modulo di consenso da stampare' });
  await expect(consenso.getByRole('listitem')).toHaveText([
    '☐ Seduta individuale (50 minuti): 50 €',
    '☐ Tutoraggio: 30 € (soggetta a IVA, non detraibile come spesa sanitaria)',
  ]);
  await expect(consenso).toContainText('Contatti: studio@example.test');

  // 3) Attestazione dalla scheda del paziente, con il testo corretto a mano
  await page.goto(`/app/consensi/paziente/?id=${paziente}`);
  await page.getByRole('button', { name: 'Documento su carta intestata' }).click();
  await expect(page).toHaveURL(new RegExp(`/consensi/documento/\\?paziente=${paziente}$`));
  const foglio = page.getByRole('article', { name: 'Documento su carta intestata da stampare' });
  await expect(foglio).toContainText('Dott.ssa Maria Rossi');
  await expect(foglio).toContainText("Psicologa – Iscrizione all'Albo degli Psicologi del Lazio n. 99999");
  await expect(foglio).toContainText('Si attesta che Anna Verdi era presente il');
  const testo = page.getByRole('textbox', { name: 'Testo del documento' });
  await testo.fill(`${await testo.inputValue()}\n\nOsservazione riservata di prova`);
  await expect(foglio).toContainText('Osservazione riservata di prova');

  await page.evaluate(() => {
    window.print = () => undefined;
  });
  await page.getByRole('button', { name: 'Stampa o salva in PDF' }).click();
  await expect
    .poll(async () => (await admin.from('eventi_consensi').select('azione, modello_documento_id').eq('cliente_id', paziente)).data)
    .toContainEqual({ azione: 'documento_preparato', modello_documento_id: modelloDoc });

  // il testo scritto non è salvato da nessuna parte
  expect(page.url()).not.toContain('Osservazione');
  expect(JSON.stringify(await page.evaluate(() => ({ ...localStorage, ...sessionStorage })))).not.toContain('Osservazione');
  const { data: modelli } = await admin.from('modelli_documento').select('testo').eq('owner_id', u.utente.id);
  expect(JSON.stringify(modelli)).not.toContain('Osservazione');

  // nel registro del paziente: solo che è stato preparato, con il nome del modello
  await page.goto(`/app/consensi/paziente/?id=${paziente}`);
  await expect(page.getByText(/Documento su carta intestata preparato: Attestazione di presenza/)).toBeVisible();
});
