import { expect, test, type Page } from '@playwright/test';
import { eliminaUtente, type UtenteProva } from '../integration/_supabase-locale';
import { entraNelBrowser, utenteConTelefono } from './_aiuti';

// Specifica 019: scuro dalle 18 alle 9, scelta a mano fino al cambio successivo, stampa chiara.
const schema = (page: Page) => page.evaluate(() => document.documentElement.style.colorScheme);
test.use({ timezoneId: 'Europe/Rome' });

test('tema: cambia da solo alle 18, a mano fino alle 9', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-03T17:58:00+01:00') });
  await page.goto('/app/accesso/');
  await expect.poll(() => schema(page)).toBe('light');
  const email = page.getByLabel(/^E-mail/);
  await email.fill('prova@example.test');
  await page.clock.fastForward('03:00');
  await expect.poll(() => schema(page)).toBe('dark');
  await expect(email).toHaveValue('prova@example.test');

  // in stampa colori chiari, già durante l'evento
  expect(
    await page.evaluate(() => {
      window.dispatchEvent(new Event('beforeprint'));
      return document.documentElement.style.colorScheme;
    }),
  ).toBe('light');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect.poll(() => schema(page)).toBe('dark');

  // scelta salvata: resta dopo la ricarica, finisce alla scadenza
  await page.evaluate(() => {
    localStorage.setItem('fiscal.tema', `chiaro|${new Date(2026, 11, 4, 9).getTime()}`);
  });
  await page.reload();
  await expect.poll(() => schema(page)).toBe('light');
  await page.clock.setSystemTime(new Date('2026-12-04T18:00:00+01:00'));
  await page.clock.runFor('01:00');
  await expect.poll(() => schema(page)).toBe('dark');
});

let utente: UtenteProva | undefined;
test.afterEach(async () => {
  await eliminaUtente(utente);
  utente = undefined;
});

test('tema: il pulsante cambia e la scelta resta dopo la ricarica', async ({ page }) => {
  const u = await utenteConTelefono();
  utente = u.utente;
  await entraNelBrowser(page, u.utente, u.codice);
  const prima = await schema(page); // dipende dall'ora in cui gira il test
  const dopo = prima === 'dark' ? 'light' : 'dark';
  await page.getByRole('button', { name: /^Passa al tema/ }).click();
  await expect.poll(() => schema(page)).toBe(dopo);
  await page.reload();
  await expect(page.getByRole('button', { name: prima === 'dark' ? 'Passa al tema scuro' : 'Passa al tema chiaro' })).toBeVisible();
  expect(await schema(page)).toBe(dopo);
});
