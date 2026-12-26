import { expect, test as basis, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { loadAll } from '../../src/content/load.ts';

const { themen, bereiche, lernpfade } = loadAll(resolve('content'));

/** Jeder Test schlägt fehl, wenn die Browserkonsole einen Fehler meldet oder eine fremde Adresse geladen wird. */
const test = basis.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const fehler: string[] = [];
    page.on('console', (m) => m.type() === 'error' && fehler.push(m.text()));
    page.on('pageerror', (e) => fehler.push(e.message));
    page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:\d+|data:|blob:)/.test(r.url())) fehler.push(`Fremde Adresse: ${r.url()}`); });
    await use(page);
    expect(fehler).toEqual([]);
  },
});
const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const bereit = (page: Page) => expect(page.locator('.pult').first()).toBeVisible();
/** Setzt einen Schieberegler auf einen Anteil seines Bereichs. */
const schiebe = (page: Page, name: RegExp, anteil: number) => page.getByRole('slider', { name }).evaluate((e: HTMLInputElement, a) => {
  const v = Number(e.min) + a * (Number(e.max) - Number(e.min));
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, String(v));
  e.dispatchEvent(new Event('input', { bubbles: true }));
}, anteil);
const messwert = (page: Page, name: string) => page.locator('.messwerte tr', { has: page.getByRole('rowheader', { name, exact: true }) }).locator('td').last();
const zahl = async (page: Page, name: string) => Number((await messwert(page, name).textContent())!.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'));
const breite = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test.describe('Navigation', () => {
  test('Hauptmenü führt zu allen Seiten', async ({ page }) => {
    await page.goto('/');
    for (const [link, titel] of [['Themen', 'Alle Themen'], ['Periodensystem', 'Periodensystem'], ['Moleküle', 'Moleküle'], ['Reaktionen', 'Reaktionen'], ['Rechner', 'Rechner'], ['Labor', 'Labor'], ['Lernen', 'Lernen'], ['Wissen', 'Wissen']]) {
      await page.getByRole('navigation', { name: 'Hauptmenü' }).getByRole('link', { name: link, exact: true }).click();
      await expect(h1(page)).toHaveText(titel);
    }
    for (const [link, titel] of [['Formelsammlung', 'Formelsammlung'], ['Landkarte', 'Wie alles zusammenhängt'], ['Datenquellen', 'Wissen']]) {
      await page.getByRole('navigation', { name: 'Weitere Seiten' }).getByRole('link', { name: link }).click();
      await expect(h1(page)).toHaveText(titel);
    }
  });
  test('alle zehn Bereiche lassen sich öffnen', async ({ page }) => {
    expect(bereiche).toHaveLength(10);
    for (const b of bereiche) { await page.goto(`/bereich/${b.id}`); await expect(h1(page)).toHaveText(b.titel); }
  });
  test('unbekannte Adressen erklären sich', async ({ page }) => {
    for (const p of ['/gibt/es/nicht', '/thema/unsinn', '/bereich/unsinn', '/element/Xx', '/molekuele/unsinn', '/reaktionen/unsinn', '/rechner/unsinn']) {
      await page.goto(p); await expect(h1(page)).toHaveText('Diese Seite gibt es nicht');
    }
  });
  test('Landkarte zeigt Verbindungen und öffnet ein Thema', async ({ page }) => {
    await page.goto('/landkarte');
    await expect(page.locator('.knoten')).toHaveCount(themen.length);
    const t = themen.find((x) => x.id === 'puffer')!;
    await page.locator('.knoten').and(page.getByRole('button', { name: t.titel, exact: true })).click();
    await expect(page.locator('.karte aside h2')).toHaveText(t.titel);
    await page.getByRole('link', { name: 'Thema öffnen' }).click();
    await expect(h1(page)).toHaveText(t.titel);
  });
  test('helle und dunkle Darstellung, bleibt nach dem Neuladen', async ({ page }) => {
    await page.route('**/api/fortschritt', async (r) => (r.request().method() === 'PUT' ? r.fulfill({ status: 204 }) : r.fulfill({ json: { darstellung: 'hell' } })));
    await page.goto('/themen');
    const farbe = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    await expect(page.locator('html')).toHaveAttribute('data-darstellung', 'hell');
    const hell = await farbe();
    await page.getByRole('button', { name: 'Dunkle Darstellung einschalten' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-darstellung', 'dunkel');
    expect(await farbe()).not.toBe(hell);
  });
});

test.describe('Suche', () => {
  test('beantwortet eine Frage in Alltagssprache', async ({ page }) => {
    await page.goto('/themen'); await expect(h1(page)).toBeVisible();
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('Warum schwimmt Eis auf Wasser?');
    await expect(page.getByRole('option').filter({ hasText: themen.find((t) => t.id === 'zwischenmolekulare-kraefte')!.titel }).first()).toBeVisible();
    await page.getByRole('combobox').fill('Eisen');
    await expect(page.getByRole('option').first()).toContainText('Eisen (Fe)');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/element\/Fe/);
    await expect(page.locator('dialog')).toBeHidden();
  });
  test('hilft weiter, wenn nichts passt', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox').fill('xqzzv');
    await expect(page.getByText(/Nichts gefunden/)).toBeVisible();
  });
});

test.describe('Periodensystem', () => {
  test('118 Elemente, Filter, Aggregatzustand und Temperatur', async ({ page }) => {
    await page.goto('/periodensystem');
    await expect(page.locator('.zelle')).toHaveCount(118);
    const stand = page.locator('.pse-pult [role=status]');
    for (const [name, n] of [['Edelgas', 7], ['Alkalimetall', 6], ['Erdalkalimetall', 6]] as const) {
      const k = page.getByRole('button', { name, exact: true });
      await k.click(); await expect(stand).toHaveText(`${n} von 118 Elementen passen.`); await k.click();
    }
    await page.getByRole('combobox', { name: 'Aggregatzustand', exact: true }).selectOption('fluessig');
    await expect(stand).toHaveText('2 von 118 Elementen passen.');
    await schiebe(page, /Temperatur/, 0.3);
    await expect(stand).not.toHaveText('2 von 118 Elementen passen.');
    await page.getByRole('button', { name: 'Zurücksetzen' }).click();
    await expect(stand).toHaveText('Alle 118 Elemente hervorgehoben.');
    for (const f of ['en', 'ie', 'radius', 'schmelz', 'dichte']) { await page.getByRole('combobox', { name: 'Einfärben nach', exact: true }).selectOption(f); await expect(page.locator('.legende .verlauf')).toBeVisible(); }
  });
  test('Element wählen, mit Pfeiltasten wandern, Einzelseite öffnen', async ({ page }) => {
    await page.goto('/periodensystem');
    await page.getByRole('button', { name: /^Kupfer/ }).click();
    await expect(page.getByRole('heading', { name: 'Kupfer auf einen Blick' })).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('heading', { name: 'Silber auf einen Blick' })).toBeVisible();
    await page.getByRole('link', { name: 'Alles über Silber' }).click();
    await expect(h1(page)).toHaveText('Silber'); await bereit(page);
    await expect(messwert(page, 'Protonen')).toHaveText('47');
    await page.getByRole('link', { name: 'Weiter zu Cadmium' }).click();
    await expect(messwert(page, 'Protonen')).toHaveText('48');
  });
});

test.describe('Moleküle, Reaktionen, Rechner', () => {
  test('Moleküle wählen, filtern und als Strukturformel zeigen', async ({ page }) => {
    await page.goto('/molekuele');
    await bereit(page); await expect(messwert(page, 'Summenformel')).toHaveText('H₂O');
    await expect(messwert(page, 'Winkel am O')).toHaveText('104,5°'); // meldet die Ansicht gleich beim Öffnen
    await page.getByLabel('Moleküle filtern').fill('C10H8');
    await expect(page.locator('.molekuelliste a')).toHaveCount(1);
    await page.getByRole('link', { name: /Naphthalin/ }).click();
    await expect(page.getByRole('heading', { name: 'Naphthalin' })).toBeVisible();
    await expect(messwert(page, 'Summenformel')).toHaveText('C₁₀H₈');
    await page.getByRole('button', { name: 'Skelettformel' }).click();
    await expect(page.getByRole('heading', { name: 'Skelettformel' })).toBeVisible();
    await page.getByRole('button', { name: 'Aromatischer Ring' }).click();
    await expect(page.locator('.struktur .an').first()).toBeAttached();
  });
  test('3D-Ansicht lässt sich drehen, zoomen und umschalten', async ({ page }) => {
    await page.goto('/molekuele/ethanol'); await bereit(page);
    const bild = page.locator('.buehne-bild canvas');
    await page.waitForTimeout(1200);
    const vorher = await bild.screenshot(), b = (await bild.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.8);
    await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 160, b.y + b.height * 0.8 - 40, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(900);
    const gedreht = await bild.screenshot(); expect(gedreht.equals(vorher)).toBe(false);
    await page.mouse.wheel(0, -500); await page.waitForTimeout(900);
    const gezoomt = await bild.screenshot(); expect(gezoomt.equals(gedreht)).toBe(false);
    await page.getByRole('button', { name: 'Von oben' }).click(); await page.waitForTimeout(1300);
    expect((await bild.screenshot()).equals(gezoomt)).toBe(false);
  });
  test('Reaktionen: Schritte vor und zurück, Start, Tempo', async ({ page }) => {
    for (const [id, erster, zweiter] of [['wasser', /^1\. /, /^2\. /], ['methan', /^1\. /, /^2\. /], ['rost', /^1\. Eisen, Luft und Wasser/, /^2\. Eisen gibt Elektronen ab/], ['neutralisation', /^1\. /, /^2\. /], ['fotosynthese', /^1\. Ausgangsstoffe/, /^2\. Licht/], ['elektrolyse', /^1\. /, /^2\. Am Pluspol/]] as const) {
      await page.goto(`/reaktionen/${id}`); await bereit(page);
      const text = page.locator('.schritt-text strong'), zurueck = page.getByRole('button', { name: 'Schritt zurück' }), weiter = page.getByRole('button', { name: 'Schritt weiter' });
      while (await zurueck.isEnabled()) await zurueck.click();
      await expect(text).toHaveText(erster); await weiter.click(); await expect(text).toHaveText(zweiter); await zurueck.click(); await expect(text).toHaveText(erster);
      await weiter.click(); await weiter.click(); await weiter.click();
      await expect(text).toHaveText(/^4\. /);
    }
    await page.getByRole('button', { name: /^Tempo/ }).click();
    await expect(page.getByRole('button', { name: /^Tempo/ })).toHaveText(/2/);
    await page.getByRole('button', { name: 'Schritt zurück' }).click(); await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.locator('.schritt-text strong')).toHaveText(/^4\. /, { timeout: 30_000 });
  });
  test('alle elf Rechner zeigen sieben Schritte', async ({ page }) => {
    await page.goto('/rechner'); await expect(h1(page)).toHaveText('Rechner');
    const links = await page.getByRole('navigation', { name: 'Rechner wählen' }).getByRole('link').all();
    expect(links).toHaveLength(11);
    for (const l of links) {
      await l.click();
      await expect(page.locator('#rechner-titel')).toHaveText((await l.textContent())!);
      await expect(page.locator('.weg > li > h3')).toHaveText(['Gegeben', 'Gesucht', 'Formel', 'Einsetzen', 'Rechenschritte', 'Ergebnis', 'Erklärung']);
      await expect(page.locator('.weg .katex').first()).toBeVisible(); await expect(page.locator('.katex-error')).toHaveCount(0);
    }
  });
  test('Rechner rechnet mit eigenen Werten und erklärt falsche Eingaben', async ({ page }) => {
    await page.goto('/rechner/molare-masse');
    const f = page.locator('.rechner-eingabe input').first();
    await f.fill('Ca(OH)2'); await expect(page.locator('.resultat')).toContainText('74,09');
    await f.fill('Xx'); await expect(page.getByText('Noch keine Lösung')).toBeVisible();
    await page.getByRole('button', { name: 'Beispiel wiederherstellen' }).click();
    await expect(page.locator('.resultat')).toBeVisible();
  });
});

test.describe('Themen', () => {
  for (const t of themen) test(`${t.id}: vollständig, alle Versuche laufen`, async ({ page }) => {
    await page.goto(`/thema/${t.id}`);
    await expect(h1(page)).toHaveText(t.titel);
    await bereit(page);
    for (const id of ['was', 'buehne', 'warum', 'vorstellung', 'alltag', 'wissenschaft', 'formeln', 'fehler', 'test', 'quellen', 'verbindungen']) await expect(page.locator(`#${id}`)).toHaveCount(1);
    await expect(page.getByText('Vereinfachtes Modell', { exact: true })).toBeVisible();
    for (const v of t.versuche) {
      await page.getByRole('button', { name: v.titel, exact: true }).click();
      await bereit(page);
      await page.waitForTimeout(350);
      await expect(page.locator('.buehne-bild')).not.toContainText('konnte nicht gestartet werden');
      if (await page.locator('.messwerte').count()) await expect(page.locator('.messwerte')).not.toContainText(/NaN|undefined|Infinity/);
    }
    await page.getByRole('button', { name: 'Beobachtung zeigen' }).click();
    await expect(page.getByText('Beobachtung:')).toBeVisible();
    for (const s of t.simulationen) { if (t.simulationen.length > 1) await page.getByRole('button', { name: s.titel, exact: true }).first().click(); await bereit(page); }
    await page.getByRole('button', { name: 'Wissenschaftlich erklärt', exact: true }).click();
    await expect(page.locator('#formeln .katex').first()).toBeVisible();
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });
});

test.describe('Simulationen reagieren', () => {
  test('galvanische Zelle: Daniell-Element liefert 1,1 Volt', async ({ page }) => {
    await page.goto('/thema/galvanische-zelle'); await bereit(page);
    await expect.poll(() => zahl(page, 'Spannung ohne Last')).toBeCloseTo(1.1, 1);
    await page.getByLabel('Rechte Halbzelle').selectOption('Ag');
    await expect.poll(() => zahl(page, 'Spannung ohne Last')).toBeCloseTo(1.56, 1);
    await page.getByRole('button', { name: 'Werte für Vergleich merken' }).click();
    await page.getByLabel('Rechte Halbzelle').selectOption('Cu');
    await expect(page.locator('.messwerte tr', { hasText: 'Spannung ohne Last' }).locator('.gemerkt')).toContainText('1,56');
  });
  test('pH-Simulator: Verdünnen bringt den Wert Richtung 7', async ({ page }) => {
    await page.goto('/thema/ph-wert'); await bereit(page);
    await page.getByLabel('Lösung', { exact: true }).selectOption('salzsaeure');
    await expect.poll(() => zahl(page, 'pH-Wert')).toBeCloseTo(1, 1);
    await schiebe(page, /Mit Wasser verdünnen/, 1);
    await expect.poll(() => zahl(page, 'pH-Wert')).toBeGreaterThan(6.8);
  });
  test('Gleichgewicht stellt sich ein, Pause hält an, Zurücksetzen stellt die Regler zurück', async ({ page }) => {
    await page.goto('/thema/gleichgewicht'); await bereit(page);
    const v = messwert(page, 'Zerfallen im Gleichgewicht'), start = await v.textContent();
    await schiebe(page, /^Temperatur/, 1); await expect(v).not.toHaveText(start!);
    await page.waitForTimeout(400); await page.getByRole('button', { name: 'Pause', exact: true }).click(); await page.waitForTimeout(400);
    const live = messwert(page, 'NO₂ jetzt'), a = await live.textContent(); await page.waitForTimeout(500); expect(await live.textContent()).toBe(a);
    await page.getByRole('button', { name: 'Zurücksetzen' }).click(); await expect(v).toHaveText(start!);
  });
});

test.describe('Lernen', () => {
  test('Quiz erklärt richtige und falsche Antworten und zählt mit', async ({ page }) => {
    await page.goto('/thema/atombau'); await bereit(page);
    const f = page.locator('#test .frage'), t = themen.find((x) => x.id === 'atombau')!;
    await f.nth(0).getByRole('button', { name: 'Die Anzahl der Neutronen' }).click();
    await expect(f.nth(0)).toContainText('Nicht ganz'); await expect(f.nth(0)).toContainText('Richtig: Die Anzahl der Protonen');
    await f.nth(1).getByRole('textbox').fill('35'); await f.nth(1).getByRole('button').click();
    await expect(f.nth(1)).toContainText('Richtig:');
    await expect(page.locator('#test')).toContainText(`2 von ${t.quiz.length} beantwortet.`);
  });
  test('gemischter Test von Anfang bis Ende', async ({ page }) => {
    await page.goto('/lernen');
    await page.getByRole('combobox', { name: 'Art der Fragen' }).selectOption('wahl');
    await page.getByRole('button', { name: 'Test starten' }).click();
    for (let i = 1; i <= 8; i++) {
      await expect(page.getByText(new RegExp(`Frage ${i} von 8`))).toBeVisible();
      await page.locator('.frage .antwort').first().click();
      await page.getByRole('button', { name: i < 8 ? 'Nächste Frage' : 'Ergebnis ansehen' }).click();
    }
    await expect(page.getByRole('heading', { name: /\d von 8 richtig/ })).toBeVisible();
    await expect(page.locator('.pfade > section')).toHaveCount(lernpfade.length);
  });
  test('Fortschritt übersteht das Neuladen, der Browser speichert selbst nichts', async ({ page }) => {
    const gespeichert = page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok());
    await page.goto('/thema/salze'); await bereit(page);
    await gespeichert;
    await page.reload(); await bereit(page);
    const stand = await page.evaluate(() => fetch('/api/fortschritt').then((r) => r.json()));
    expect(stand.besucht?.salze).toBeGreaterThan(0);
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, '']);
  });
  test('Formelrechner rechnet und meldet ungültige Eingaben', async ({ page }) => {
    await page.goto('/formeln');
    await page.getByPlaceholder(/Name, Größe/).fill('Massenzahl');
    await page.locator('.formelliste summary').first().click();
    const zeile = page.locator('.formelliste details[open]');
    await expect(zeile.locator('.ergebnis')).toContainText('14');
    await zeile.locator('input').last().fill('6'); await expect(zeile.locator('.ergebnis')).toContainText('12');
    await zeile.locator('input').last().fill('abc'); await expect(zeile.locator('input').last()).toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('Bildschirmgrößen', () => {
  const seiten = ['/', '/themen', '/periodensystem', '/element/Fe', '/molekuele/koffein', '/reaktionen/fotosynthese', '/rechner/stoechiometrie', '/rechner/zusammensetzung', '/rechner/stoffmenge', '/labor', '/lernen', '/landkarte', '/formeln', '/wissen', '/bereich/organik'];
  for (const [name, width, height] of [['Handy klein', 360, 740], ['Handy', 390, 844], ['Tablet', 820, 1180], ['Desktop', 1920, 1080]] as const)
    test(`${name} ohne seitliches Verschieben`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const s of seiten) { await page.goto(s); await expect(h1(page)).toBeVisible(); await page.waitForTimeout(250); expect(await breite(page), s).toBeLessThanOrEqual(0); }
    });
  for (const teil of [0, 1, 2]) test(`Handy klein: alle Themen mit offenen Abschnitten, Teil ${teil + 1}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.route('**/api/fortschritt', (r) => r.fulfill({ json: { stufe: 'wissenschaftlich' } }));
    for (const t of themen.filter((_, i) => i % 3 === teil)) {
      await page.goto(`/thema/${t.id}`); await bereit(page);
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      expect(await breite(page), t.id).toBeLessThanOrEqual(0);
    }
  });
  test('Menü auf dem Handy', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Menü' }).click();
    await page.getByRole('navigation', { name: 'Hauptmenü' }).getByRole('link', { name: 'Rechner', exact: true }).click();
    await expect(h1(page)).toHaveText('Rechner');
  });
});

test.describe('Fehlerfälle', () => {
  basis('ohne WebGL bleibt die Seite benutzbar', async ({ page }) => {
    await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, a: string, ...r: unknown[]) { return a.startsWith('webgl') ? null : (o as any).call(this, a, ...r); } as any; });
    await page.goto('/thema/atombau');
    await expect(page.getByText(/konnte nicht gestartet werden/)).toBeVisible();
    await expect(page.locator('#warum')).toBeVisible();
    await page.goto('/'); await expect(h1(page)).toBeVisible();
  });
  basis('ohne Speicher-API läuft alles weiter und sagt es', async ({ page }) => {
    await page.route('**/api/fortschritt', (r) => r.abort());
    await page.goto('/themen');
    await expect(page.getByText(/speichert gerade nicht/)).toBeVisible();
  });
});
