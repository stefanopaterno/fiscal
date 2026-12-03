import { expect, test } from '@playwright/test';
import { admin, eliminaUtente, type UtenteProva } from '../integration/_supabase-locale';
import { entraNelBrowser, utenteConTelefono } from './_aiuti';

// Specifica 017: elenco dalle Impostazioni, spunte in home, senza connessione la casella torna com'era.
let utente: UtenteProva | undefined;
test.afterEach(async () => {
  await eliminaUtente(utente);
  utente = undefined;
});

const giorno = (tra: number) => {
  const d = new Date();
  d.setDate(d.getDate() + tra);
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

test('cose da fare: proposte, spunta, ordine, nome, eliminazione', async ({ page }) => {
  test.setTimeout(120_000);
  const u = await utenteConTelefono();
  utente = u.utente;
  await entraNelBrowser(page, u.utente, u.codice);
  const riquadro = page.getByRole('region', { name: 'Cose da fare' });
  await expect(riquadro.getByText(/L'elenco è vuoto/)).toBeVisible();

  // Impostazioni: voci proposte
  await riquadro.getByRole('link', { name: "Crea l'elenco" }).click();
  await page.getByRole('button', { name: 'Aggiungi le voci proposte' }).click();
  await expect(page.getByText('Voci aggiunte: le trovi in home.')).toBeVisible();

  // Doppione rifiutato, poi una voce nuova
  const campo = page.getByRole('textbox', { name: 'Cosa da fare' });
  await campo.fill('affitto STANZA');
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await expect(page.getByText("Questa voce c'è già.")).toBeVisible();
  await campo.fill('Voce in più');
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click();
  await expect(page.getByText('Voce aggiunta: la trovi in home.')).toBeVisible();
  await page.getByRole('button', { name: 'Sposta su Affitto stanza' }).click();
  await expect(page.getByText('Ordine aggiornato.')).toBeVisible();
  await page.getByRole('button', { name: 'Modifica Affitto stanza' }).click();
  await campo.fill('Affitto studio');
  await page.getByRole('combobox', { name: 'Priorità' }).selectOption('Subito');
  const data = page.getByRole('combobox', { name: /Scadenza/ });
  await data.fill(giorno(1));
  await data.press('Enter');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByText('Voce aggiornata.')).toBeVisible();
  await page.getByRole('button', { name: 'Elimina Voce in più' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Elimina' }).click();
  await expect(page.getByText('Voce eliminata.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await expect(page.getByText('Scade domani')).toBeVisible();

  // Scadenza passata, poi tolta; una data non valida non cancella quella salvata
  await page.getByRole('button', { name: 'Modifica eSIM per il telefono' }).click();
  await data.fill('01/02/2020');
  await data.press('Enter');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByText('Scaduta il 01/02/2020')).toBeVisible();
  await page.getByRole('button', { name: 'Modifica eSIM per il telefono' }).click();
  await data.fill('99/99/2020');
  await data.press('Tab');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByText('Voce aggiornata.')).toBeVisible();
  await expect(page.getByText('Scaduta il 01/02/2020')).toBeVisible();
  await page.getByRole('button', { name: 'Modifica eSIM per il telefono' }).click();
  await page.getByRole('button', { name: 'Togli la scadenza' }).click();
  await expect(data).toHaveValue('');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByText('Scaduta il 01/02/2020')).toHaveCount(0);

  // Home
  await page.goto('/app/home/');
  await expect(riquadro.getByText('0 di 4 fatte')).toBeVisible();
  await expect(riquadro.getByRole('checkbox').first()).toHaveAccessibleName('Affitto studio');
  await expect(riquadro.getByText('Subito', { exact: true })).toBeVisible();
  await expect(riquadro.getByText('A breve', { exact: true })).toHaveCount(3);
  await expect(riquadro.getByText('Scade domani')).toBeVisible();
  await expect(riquadro.getByRole('progressbar')).toBeVisible();
  // casella allineata alla prima riga di testo (018, SC-001), anche quando il testo va a capo a 360 px
  const largo = page.viewportSize()!;
  for (const misura of [largo, { width: 360, height: 740 }]) {
    await page.setViewportSize(misura);
    const scarti = await riquadro.getByRole('listitem').evaluateAll((righe) =>
      righe.map((r) => {
        const q = r.querySelector('.fui-Checkbox__indicator')!.getBoundingClientRect();
        const t = r.querySelector('label span')!.getClientRects()[0]!;
        return Math.abs(q.top + q.height / 2 - (t.top + t.height / 2));
      }),
    );
    expect(Math.max(...scarti)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (process.env.FOTO) await riquadro.screenshot({ path: `${process.env.FOTO}/${misura.width}.png` });
  }
  await page.setViewportSize(largo);
  await riquadro.getByRole('checkbox', { name: 'Affitto studio' }).click();
  await expect(riquadro.getByText('Scade domani')).toHaveCount(0);
  await expect(riquadro.getByText('1 di 4 fatte')).toBeVisible();
  await expect
    .poll(async () => (await admin.from('cose_da_fare').select('fatta_il').eq('owner_id', u.utente.id).not('fatta_il', 'is', null)).data?.length)
    .toBe(1);
  await page.reload();
  await expect(riquadro.getByRole('checkbox', { name: 'Affitto studio' })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const r of await riquadro.getByRole('listitem').all())
    expect((await r.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  // Senza connessione torna com'era
  await page.route('**/rest/v1/cose_da_fare*', (r) => r.abort());
  await riquadro.getByRole('checkbox', { name: 'eSIM per il telefono' }).click();
  await expect(riquadro.getByText(/controlla la connessione/)).toBeVisible({ timeout: 20_000 });
  await expect(riquadro.getByRole('checkbox', { name: 'eSIM per il telefono' })).not.toBeChecked();
  await page.unroute('**/rest/v1/cose_da_fare*');

  // Tutto fatto, poi si toglie una spunta
  for (const n of ['Apertura partita IVA', 'eSIM per il telefono', /^Modifica del sito/])
    await riquadro.getByRole('checkbox', { name: n }).click();
  await expect(riquadro.getByText('Tutto fatto')).toBeVisible();
  await expect(riquadro.getByRole('checkbox')).toHaveCount(0);
  await riquadro.getByRole('button', { name: "Rivedi l'elenco" }).click();
  await riquadro.getByRole('checkbox', { name: 'Affitto studio' }).click();
  await expect(riquadro.getByText('3 di 4 fatte')).toBeVisible();
});
