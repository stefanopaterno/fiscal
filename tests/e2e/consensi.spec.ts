import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { admin, eliminaUtente, type UtenteProva } from '../integration/_supabase-locale';
import { entraNelBrowser, utenteConTelefono, vaiA } from './_aiuti';

// Specifica 005: tipo di consenso, paziente minorenne con un solo genitore (incompleto), secondo genitore
// (presente), revoca (revocato), avviso non bloccante in fattura, nomi come iniziali e mostrati dopo la verifica.
const CF_MINORE = 'BNCLCU12' + 'E12H501X'; // nato nel 2012

let utente: UtenteProva | undefined;
test.afterEach(async () => {
  await eliminaUtente(utente);
  utente = undefined;
});

test('registro, completo e revoco il consenso di un minore; la fattura avvisa senza bloccare', async ({ page }) => {
  test.setTimeout(90_000);
  const u = await utenteConTelefono();
  utente = u.utente;
  const paziente = randomUUID();
  await admin.from('clienti').insert({
    owner_id: u.utente.id,
    id: paziente,
    tipo: 'persona_fisica',
    nome: 'Luca',
    cognome: 'Bianchi',
    codice_fiscale: CF_MINORE,
  });
  await entraNelBrowser(page, u.utente, u.codice);

  // Senza tipi: Fiscal chiede di crearli (non ne propone)
  await vaiA(page, 'Consensi');
  await expect(page.getByText(/Prima crea i tuoi tipi di consenso/)).toBeVisible();
  await page.getByRole('link', { name: 'Tipi di consenso e modelli' }).click();
  await page.getByLabel(/^Nome del tipo/).fill('Percorso individuale');
  await page.getByRole('button', { name: 'Aggiungi il tipo' }).click();
  await expect(page.getByText('Tipo di consenso aggiunto.', { exact: true })).toBeVisible();

  // Il paziente compare con iniziali e anno, mai con il nome
  await page.getByRole('link', { name: 'Consensi' }).first().click();
  const voce = page.getByRole('link', { name: /L\.B\. 2012/ });
  await expect(voce).toBeVisible();
  await expect(page.getByText('Bianchi')).toHaveCount(0);
  await expect(voce.getByText('Consenso mancante')).toBeVisible();

  // Un solo genitore: incompleto
  await voce.click();
  await page.getByLabel(/^Versione \(scritta\)/).fill('1.0');
  await page.getByLabel(/^Nome e cognome/).fill('Anna Bianchi');
  await expect(page.getByText('Firme incomplete')).toBeVisible();
  await page.getByRole('button', { name: 'Registra il consenso' }).click();
  await expect(page.getByText('Consenso registrato.', { exact: true })).toBeVisible();
  await expect(page.getByText('Incompleto', { exact: true })).toBeVisible();
  await expect(page.getByText(/Manca la firma del secondo genitore/).first()).toBeVisible();

  // Il secondo genitore firma dopo: presente
  await page.getByRole('button', { name: 'Aggiungi firmatario' }).last().click();
  await page.getByLabel(/^Nome e cognome/).last().fill('Paolo Bianchi');
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await expect(page.getByText('Firmatario aggiunto.', { exact: true })).toBeVisible();
  await expect(page.getByText('Presente', { exact: true })).toBeVisible();

  // Revoca: lo stato cambia, il consenso resta nello storico
  await page.getByRole('button', { name: 'Revoca', exact: true }).click();
  await page.getByRole('button', { name: 'Registra la revoca' }).click();
  await expect(page.getByText('Revoca registrata.', { exact: true })).toBeVisible();
  await expect(page.getByText('Revocato', { exact: true })).toBeVisible();
  await expect(page.getByText('Storico (1)')).toBeVisible();
  await expect(page.getByText(/· Revoca registrata$/)).toBeVisible(); // registro delle modifiche

  // I nomi completi compaiono solo dopo la verifica (qui il codice è appena stato inserito) e per pochi secondi
  await page.getByRole('button', { name: 'Mostra i nomi dei pazienti' }).click();
  await expect(page.getByText('Bianchi Luca')).toBeVisible();
  await page.getByRole('button', { name: 'Nascondi i nomi dei pazienti' }).click();
  await expect(page.getByText('Bianchi Luca')).toHaveCount(0);

  // In fattura: avviso, ma si può procedere
  await page.goto(`/app/fatture/nuova/?cliente=${paziente}`);
  await expect(page.getByText(/Consenso informato: revocato/)).toBeVisible();
  await expect(page.getByLabel(/^Cliente/)).toHaveValue(paziente);
});

test('preparo il modulo precompilato: il mio testo con i dati del paziente e i genitori non salvati (US6)', async ({ page }) => {
  test.setTimeout(90_000);
  const u = await utenteConTelefono();
  utente = u.utente;
  const owner = { owner_id: u.utente.id };
  const paziente = randomUUID();
  const tipo = randomUUID();
  await admin.from('profilo_professionale').insert({ ...owner, id: randomUUID(), nome: 'Mario', cognome: 'Rossi', comune: 'Roma', albo_numero: '99999' });
  await admin.from('clienti').insert({
    ...owner,
    id: paziente,
    tipo: 'persona_fisica',
    nome: 'Luca',
    cognome: 'Bianchi',
    codice_fiscale: CF_MINORE,
    luogo_nascita: 'Velletri',
  });
  await admin.from('tipi_consenso').insert({ ...owner, id: tipo, nome: 'Percorso in presenza' });
  await admin.from('modelli_consenso').insert({
    ...owner,
    id: randomUUID(),
    tipo_consenso_id: tipo,
    titolo: 'In presenza',
    versione_testo: '1.0',
    in_vigore_dal: '2026-01-01',
    testo:
      '# CONSENSO INFORMATO\n\n{{casella.genitori}} **Genitori** del minore {{minore.nome_completo}}, nato/a a {{minore.luogo_nascita}}\n' +
      'Genitore 1: {{genitore1.nome_completo}}\nGenitore 2: {{genitore2.nome_completo}}\n\n' +
      'Dott. {{professionista.nome_completo}}, iscrizione n. {{professionista.albo_numero}}. Integrativo ENPAP {{fattura.aliquota_integrativo}}.',
  });
  await entraNelBrowser(page, u.utente, u.codice);

  await page.goto(`/app/consensi/paziente/?id=${paziente}`);
  await page.getByRole('button', { name: 'Prepara il modulo da firmare' }).click();
  await expect(page).toHaveURL(new RegExp(`/consensi/modulo/\\?paziente=${paziente}$`));

  // minorenne dal codice fiscale: firmano i genitori; i dati del paziente vanno nella sezione del minore
  await expect(page.getByLabel(/^Chi firma/)).toHaveValue('genitori');
  await page.getByLabel(/^Nome e cognome/).first().fill('Anna Bianchi');
  const foglio = page.getByRole('article', { name: 'Modulo di consenso da stampare' });
  await expect(foglio.getByRole('heading', { name: 'CONSENSO INFORMATO' })).toBeVisible();
  await expect(foglio).toContainText('☒ Genitori del minore Luca Bianchi, nato/a a Velletri');
  await expect(foglio).toContainText('Genitore 1: Anna Bianchi');
  await expect(foglio).toContainText('Genitore 2: ____________________'); // dato mancante → riga da compilare a penna
  await expect(foglio).toContainText('Dott. Mario Rossi, iscrizione n. 99999');
  await expect(foglio).toContainText(/Integrativo ENPAP [24]%/); // dalle regole dell'anno della firma

  // stampa: evento senza contenuti; i dati del genitore non finiscono da nessuna parte
  await page.evaluate(() => {
    window.print = () => undefined;
  });
  await page.getByRole('button', { name: 'Stampa o salva in PDF' }).click();
  await expect
    .poll(async () => (await admin.from('eventi_consensi').select('azione').eq('cliente_id', paziente)).data?.map((e) => e.azione))
    .toContain('modulo_preparato');
  expect(page.url()).not.toContain('Anna');
  expect(JSON.stringify(await page.evaluate(() => ({ ...localStorage, ...sessionStorage })))).not.toContain('Anna');
  const { data: righe } = await admin.from('firmatari_consenso').select('nome');
  expect(JSON.stringify(righe)).not.toContain('Anna');
});
