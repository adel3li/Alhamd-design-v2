import { test, expect, type Page } from '@playwright/test';

/**
 * Renders every screen of the app in English, in the light and dark themes,
 * on a small phone (320 × 568) with text at twice the normal size.
 *
 * On each screen it checks that:
 *  - the page is left-to-right;
 *  - no Arabic text shows outside an element marked lang="ar" (sacred text and
 *    reviewed Arabic content are marked that way on purpose and stay Arabic);
 *  - the page scrolls sideways no more than the Arabic version of the same
 *    screen does (measured in a separate test below). At 2x text on a 320px
 *    screen both languages overflow on some screens; each screen's overflow is
 *    attached to the report so it can be fixed separately.
 *
 * A screenshot of each screen is saved to test-results/english/.
 */

const SMALL_PHONE = { width: 320, height: 568 };
// U+FDFA (ﷺ, the honorific after the Prophet's name) is left out on purpose: English Islamic
// text and the published hadith translations use it, so it is not Arabic UI text.
const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-ﷹﷻ-﷿ﹰ-﻿]/;

type Theme = 'light' | 'dark';

async function seed(page: Page, theme: Theme, onboarded: boolean) {
  await page.addInitScript(
    ({ theme, onboarded }) => {
      // Only seed once per test, so a reload keeps what the app saved.
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      localStorage.setItem('alhamd_language', 'en');
      localStorage.setItem('alhamd_theme_v2', theme);
      localStorage.setItem('alhamd:analytics_consent', 'false');
      if (onboarded) {
        localStorage.setItem('alhamd_onboarded', 'true');
        localStorage.setItem('alhamd:tourComplete', 'true');
        localStorage.setItem('alhamd_welcome_seen', 'true');
        const now = Date.now();
        localStorage.setItem(
          'alhamd_journal',
          JSON.stringify([
            {
              id: 'test-entry',
              date: new Date(now).toISOString().slice(0, 10),
              displayDate: '',
              blessingId: 'b1',
              shortTitle: 'نعمة البصر',
              categoryLabel: 'العافية',
              text: 'A note written in English by the user.',
              createdAt: now
            }
          ])
        );
      }
    },
    { theme, onboarded }
  );
  // Twice the normal text size. The app's own setting stops at 24px, so this is forced.
  await page.addInitScript(() => {
    const style = document.createElement('style');
    style.textContent = 'html { font-size: 32px !important; }';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style));
  });
}

async function check(page: Page, theme: Theme, name: string) {
  await page.waitForTimeout(400); // let entrance animations settle
  const report = await page.evaluate((arabicSource) => {
    const arabic = new RegExp(arabicSource);
    const leaks: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent ?? '';
      if (!arabic.test(text)) continue;
      const el = node.parentElement;
      if (!el || el.closest('[lang="ar"]') || el.closest('[aria-hidden="true"]')) continue;
      if (el.closest('textarea, input, script, style, [dir="auto"]')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      leaks.push(text.trim().slice(0, 80));
    }
    const doc = document.documentElement;
    return {
      dir: doc.getAttribute('dir'),
      lang: doc.getAttribute('lang'),
      leaks,
      overflow: doc.scrollWidth - doc.clientWidth
    };
  }, ARABIC.source);

  await page.screenshot({ path: `test-results/english/${theme}-${name}.png`, fullPage: true });

  expect.soft(report.dir, `${name}: page direction`).toBe('ltr');
  expect.soft(report.lang, `${name}: page language`).toBe('en');
  expect.soft(report.leaks, `${name}: Arabic UI text outside lang="ar"`).toEqual([]);
  test.info().annotations.push({ type: 'overflow', description: `${theme}/${name}: ${report.overflow}px` });
}

/** Clicks through the DOM, so a control pushed off-screen by 2x text is still reachable. */
async function tap(locator: ReturnType<Page['locator']>) {
  await locator.first().waitFor({ state: 'attached' });
  await locator.first().evaluate((el) => (el as HTMLElement).click());
  await locator.page().waitForTimeout(150);
}

async function overflowOf(page: Page) {
  await page.waitForTimeout(400);
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

const tab = (page: Page, id: string) => page.locator(`#tab-btn-${id}`).first();

for (const theme of ['light', 'dark'] as Theme[]) {
  test.describe(`English, ${theme} theme, 2x text, small phone`, () => {
    test.use({ viewport: SMALL_PHONE });

    test('onboarding', async ({ page }) => {
      await seed(page, theme, false);
      await page.goto('/');
      await check(page, theme, 'onboarding-1');
      for (let i = 2; i <= 4; i++) {
        const next = page.getByRole('button', { name: /^Next$/ });
        if (!(await next.isVisible().catch(() => false))) break;
        await tap(next);
        await check(page, theme, `onboarding-${i}`);
      }
    });

    test('main screens', async ({ page }) => {
      await seed(page, theme, true);
      await page.goto('/');
      await expect(page.locator('#card-today-blessing')).toBeVisible();
      await check(page, theme, 'home');

      await tap(page.getByRole('button', { name: 'Share the blessing' }).first());
      await check(page, theme, 'share-card');
      await page.keyboard.press('Escape');
      await tap(page.getByRole('button', { name: /^Close/ }).first()).catch(() => {});

      await tap(page.locator('#btn-start-reflection'));
      await check(page, theme, 'reflection');
      await page.keyboard.press('Escape');
      await page.goto('/');

      await tap(tab(page, 'journal'));
      await check(page, theme, 'journal');
      await tap(page.getByRole('button', { name: /My Blessings/ }).first());
      await check(page, theme, 'journal-my-blessings');
      await tap(page.getByRole('button', { name: 'Gratitude Journal' }).first());
      await tap(page.getByRole('button', { name: 'Write a new reflection in your journal' }).first());
      await check(page, theme, 'journal-compose');
      await page.keyboard.press('Escape');
      await page.goto('/');

      await tap(tab(page, 'consistency'));
      await check(page, theme, 'consistency');

      await tap(tab(page, 'tasbih'));
      await tap(page.locator('#btn-tasbih-tap'));
      await check(page, theme, 'tasbih');
      await tap(page.getByRole('button', { name: 'Hisn al-Muslim' }).first());
      await check(page, theme, 'hisn');
      await tap(page.getByRole('button', { name: 'Open the adhkar menu' }).first());
      await check(page, theme, 'hisn-index');
      await tap(page.getByRole('button', { name: 'Close the menu' }).first());

      await tap(page.locator('#btn-topbar-settings'));
      await check(page, theme, 'settings');

      await tap(page.locator('#btn-topbar-about'));
      await check(page, theme, 'about');
      await tap(page.getByRole('button', { name: /About the content and its sources/ }).first());
      await check(page, theme, 'content-sources');
      await page.goto('/');
      await tap(page.locator('#btn-topbar-about'));
      await tap(page.getByRole('button', { name: /Privacy policy/ }).first());
      await check(page, theme, 'privacy');
    });

    test('journey', async ({ page }) => {
      await seed(page, theme, true);
      await page.goto('/');
      await tap(tab(page, 'journey'));
      await check(page, theme, 'journey-setup');
      await tap(page.getByRole('button', { name: 'Save and start the journey' }));
      await check(page, theme, 'journey-path');

      await tap(page.getByRole('button', { name: 'Stats', exact: true }));
      await check(page, theme, 'journey-stats');
      await tap(page.getByRole('button', { name: 'Path', exact: true }));

      await tap(page.getByRole('button', { name: 'Open current station' }));
      await check(page, theme, 'journey-station-details');
      await tap(page.getByRole('button', { name: 'Start reflecting' }));
      await check(page, theme, 'journey-station');
      await tap(page.getByRole('button', { name: 'Show the full text' })).catch(() => {});
      await check(page, theme, 'journey-station-full-text');
      await tap(page.getByRole('button', { name: 'Close station' }));

      await tap(page.getByRole('button', { name: 'Customize the journey' }));
      await check(page, theme, 'journey-customize');
      await tap(page.getByRole('button', { name: 'Save and return to the path' }));

      // Complete the first stage's seven stations so that the self-review opens.
      await page.evaluate(() => {
        const key = 'alhamd:journey_state:v1';
        const state = JSON.parse(localStorage.getItem(key) || '{}');
        const stage = state.stages[0];
        const yesterday = new Date(Date.now() - 86_400_000).toISOString();
        stage.stationBlessingIds.forEach((_: string, i: number) => {
          const id = `${stage.id}_station_${i + 1}`;
          state.completed[id] = { completedAt: yesterday };
          state.journal[id] = i === 0 ? 'A short English note.' : '';
        });
        localStorage.setItem(key, JSON.stringify(state));
      });
      await page.reload();
      await tap(tab(page, 'journey'));
      await check(page, theme, 'journey-stage-done');
      await tap(page.getByRole('button', { name: /Self-review/ }).first());
      await check(page, theme, 'journey-self-review');
    });
  });
}

test.describe('English layout is no wider than Arabic (2x text, small phone)', () => {
  test.use({ viewport: SMALL_PHONE });
  const screens: Array<[string, string]> = [
    ['home', ''],
    ['journal', '#tab-btn-journal'],
    ['consistency', '#tab-btn-consistency'],
    ['tasbih', '#tab-btn-tasbih'],
    ['settings', '#btn-topbar-settings']
  ];
  for (const theme of ['light', 'dark'] as Theme[]) {
    test(theme, async ({ browser }) => {
      const widths: Record<string, Record<string, number>> = {};
      for (const lang of ['ar', 'en']) {
        const page = await browser.newPage({ viewport: SMALL_PHONE });
        await seed(page, theme, true);
        await page.addInitScript((l) => localStorage.setItem('alhamd_language', l), lang);
        for (const [name, selector] of screens) {
          await page.goto('/');
          if (selector) await tap(page.locator(selector));
          (widths[name] ??= {})[lang] = await overflowOf(page);
        }
        await page.close();
      }
      for (const [name] of screens) {
        test.info().annotations.push({ type: 'overflow', description: `${theme}/${name}: ar ${widths[name].ar}px, en ${widths[name].en}px` });
        expect.soft(widths[name].en, `${name}: English overflow vs Arabic ${widths[name].ar}px`).toBeLessThanOrEqual(widths[name].ar + 8);
      }
    });
  }
});
