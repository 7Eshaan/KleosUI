import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || undefined;
const SLUGS = [
  'scroll-reveal', 'expanding-dock', 'member-spotlight', 'contribution-map',
  'perspective-grid', 'now-playing', 'ascii-footer',
  'image-accordion', 'liquid-toggle', 'card-swap', 'chromatic-text', 'huddle',
  'slide-to-confirm', 'before-after', 'loader', 'aspect-ratio', 'tabs',
  'checkbox', 'morph-modal', 'tooltip', 'text-reveal',
  'tilt-card', 'particles', 'signature-pad', 'range-histogram-slider',
  'expandable-card', 'carousel', 'elastic-slider',
];
const HYDRATION_RE = /hydrat|did not match|mismatch|minified react error|uncaught/i;

async function waitUntil(fn, label, timeout = 3000) {
  const deadline = Date.now() + timeout;
  let lastErr;
  while (Date.now() < deadline) {
    try { const val = await fn(); if (val) return val; } catch (err) { lastErr = err; }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Timed out waiting for ${label}${lastErr ? `: ${lastErr.message}` : ''}`);
}

async function openContext(browser, opts, errors) {
  const ctx = await browser.newContext({ colorScheme: 'light', ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => errors.push(`pageerror [${page.url()}]: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || (msg.type() === 'warning' && HYDRATION_RE.test(msg.text())))
      errors.push(`console.${msg.type()} [${page.url()}]: ${msg.text()}`);
  });
  return { ctx, page };
}

async function waitForHydration(page) {
  await waitUntil(
    () =>
      page.evaluate(() => {
        const probe = document.querySelector('header button, main button, main [role]');
        return Boolean(
          probe &&
            Object.keys(probe).some(
              (k) => k.startsWith('__reactProps$') || k.startsWith('__reactFiber$'),
            ),
        );
      }),
    'React hydration',
    10000,
  );
  // Let post-hydration effects (e.g. global Ctrl+K listener) attach before interacting.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );
}

const gotoOk = async (page, path) => {
  assert.equal((await page.goto(`${BASE_URL}${path}`, { waitUntil: 'load' }))?.status(), 200, `GET ${path}`);
  await waitForHydration(page);
};

const reloadOk = async (page, label) => {
  assert.equal((await page.reload({ waitUntil: 'load' }))?.status(), 200, label);
  await waitForHydration(page);
};

const centerInView = async (locator) => {
  await locator.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  });
};

const assertNoOverflow = async (page, label) => {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  assert(sw <= cw + 1, `${label}: horizontal overflow (${sw}px > ${cw}px)`);
};
const drag = async (page, x1, y1, x2, y2, steps = 8) => {
  await page.mouse.move(x1, y1); await page.mouse.down();
  await page.mouse.move(x2, y2, { steps }); await page.mouse.up();
};
const stage = (page, slug) =>
  page
    .locator('article:not(article article)')
    .filter({ has: page.locator(`a[href="/components/${slug}"]`) })
    .first()
    .locator('> div')
    .first();

const readTheme = (page) =>
  page.evaluate(() => document.documentElement.getAttribute('data-theme'));

const waitForTheme = (page, expected, label) =>
  waitUntil(async () => (await readTheme(page)) === expected, label ?? `html[data-theme="${expected}"]`);

const headerThemeButton = (page, targetTheme) =>
  page.locator('header').getByRole('button', { name: `Switch to ${targetTheme} mode`, exact: true }).first();

const readSlider = (slider) =>
  slider.evaluate((el) => {
    const rawVal = el.getAttribute('aria-valuenow') ?? ('value' in el ? String(el.value) : null);
    const rawMax = el.getAttribute('aria-valuemax') ?? ('max' in el ? String(el.max) : null);
    return {
      val: rawVal,
      atMax:
        rawVal !== null &&
        rawMax !== null &&
        rawMax !== '' &&
        Number.isFinite(Number(rawVal)) &&
        Number.isFinite(Number(rawMax)) &&
        Number(rawVal) >= Number(rawMax),
    };
  });

async function checkRegistry() {
  const manifestRes = await fetch(`${BASE_URL}/registry.json`);
  assert.equal(manifestRes.status, 200, 'GET /registry.json');
  const names = new Set(((await manifestRes.json()).items ?? []).map((i) => i.name));
  for (const slug of SLUGS) assert(names.has(slug), `/registry.json missing ${slug}`);
  await Promise.all(SLUGS.map(async (slug) => {
    const [regRes, srcRes] = await Promise.all([fetch(`${BASE_URL}/r/${slug}.json`), fetch(`${BASE_URL}/source/${slug}.tsx`)]);
    assert.equal(regRes.status, 200, `/r/${slug}.json`);
    assert.equal(srcRes.status, 200, `/source/${slug}.tsx`);
    const [reg, raw] = await Promise.all([regRes.json(), srcRes.text()]);
    assert.equal(reg.name, slug, `/r/${slug}.json name`);
    assert(raw.trim().length > 0, `/source/${slug}.tsx empty`);
    assert.equal(reg.files?.[0]?.content, raw, `raw source !== registry content for ${slug}`);
  }));
  console.log(`PASS registry & raw source parity (${SLUGS.length} slugs)`);
}

async function testOverlay(page, root, kind) {
  const trigger = root.locator(kind === 'tooltip' ? 'button:not([disabled]), [tabindex="0"]' : 'button:not([disabled])').first();
  if ((await trigger.count()) === 0) return false;
  await centerInView(trigger);
  if (kind === 'tooltip') {
    await trigger.hover();
    await trigger.focus();
    const tip = page.locator('[role="tooltip"]').first();
    await waitUntil(async () => (await tip.count()) > 0 && Boolean((await tip.textContent())?.trim()), 'tooltip open');
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0);
    await waitUntil(async () => (await page.locator('[role="tooltip"]').count()) === 0, 'tooltip close');
  } else {
    await trigger.click();
    const dialog = page.locator('[role="dialog"], [role="alertdialog"]').first();
    await dialog.waitFor({ state: 'visible', timeout: 3000 });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 3000 });
  }
  return true;
}

async function checkDesktopHome(browser, errors) {
  const { ctx, page } = await openContext(browser, { viewport: { width: 1440, height: 900 } }, errors);
  await gotoOk(page, '/');
  await page.locator('h1').first().waitFor({ state: 'visible' });
  for (const slug of SLUGS) assert(await stage(page, slug).isVisible(), `Home card missing: ${slug}`);
  assert.equal(await page.getByText(/preview unavailable/i).count(), 0, 'Error boundary triggered on home');
  await assertNoOverflow(page, 'desktop home');

  // Ctrl+K search + filter + Escape (textbox + actual result buttons)
  await page.keyboard.press('Control+k');
  const searchDialog = page.getByRole('dialog').first();
  await searchDialog.waitFor({ state: 'visible', timeout: 3000 });
  const searchInput = searchDialog.getByRole('textbox').first();
  await searchInput.waitFor({ state: 'visible' });
  const resultButtons = searchDialog.locator('#kleos-command-list button, [data-search-index]');
  const totalResults = await resultButtons.count();
  assert(totalResults > 1, `Expected multiple search results, got ${totalResults}`);
  await searchInput.fill('toggle');
  await waitUntil(async () => { const n = await resultButtons.count(); return n > 0 && n < totalResults; }, 'search filter');
  assert(await resultButtons.filter({ hasText: /liquid toggle/i }).first().isVisible(), 'filtered search missing Liquid Toggle');
  await page.keyboard.press('Escape');
  await searchDialog.waitFor({ state: 'hidden', timeout: 3000 });

  // Tilt Card gallery preview: displays only "Kleos" (no credit-card details)
  const tiltStage = stage(page, 'tilt-card');
  await centerInView(tiltStage);
  await tiltStage.getByText('Kleos').first().waitFor({ state: 'visible', timeout: 3000 });
  const tiltText = (await tiltStage.innerText()).replace(/\s+/g, ' ').trim();
  assert.match(
    tiltText,
    /^kleos$/i,
    `Tilt Card gallery preview should display only "Kleos", got ${JSON.stringify(tiltText)}`,
  );

  // Liquid Toggle & Checkbox (pointer click + Space)
  for (const [slug, role, pick] of [['liquid-toggle', 'switch', 'first'], ['checkbox', 'checkbox', 'last']]) {
    const loc = stage(page, slug).getByRole(role)[pick]();
    await centerInView(loc);
    const read = () => loc.evaluate((el) => el.getAttribute('aria-checked') ?? String(el.checked));
    const v0 = await read();
    await loc.click();
    await waitUntil(async () => (await read()) !== v0, `${slug} click`);
    await loc.focus();
    await page.keyboard.press('Space');
    await waitUntil(async () => (await read()) === v0, `${slug} Space`);
  }

  // Huddle (join -> mute -> leave)
  const hud = stage(page, 'huddle');
  await centerInView(hud);
  const leaveBtn = hud.getByRole('button', { name: /leave/i }).first();
  if (await leaveBtn.isVisible().catch(() => false)) await leaveBtn.click();
  const joinBtn = hud.getByRole('button', { name: /join/i }).first();
  await joinBtn.waitFor({ state: 'visible' });
  const beforeJoin = await hud.getByRole('listitem').count();
  await joinBtn.click();
  const muteBtn = hud.locator('button[aria-pressed]').first();
  await muteBtn.waitFor({ state: 'visible' });
  assert((await hud.getByRole('listitem').count()) >= beforeJoin + 1, 'huddle join adds participant');
  const muted0 = await muteBtn.getAttribute('aria-pressed');
  await muteBtn.click();
  await waitUntil(async () => (await muteBtn.getAttribute('aria-pressed')) !== muted0, 'huddle mute');
  await leaveBtn.click();
  await joinBtn.waitFor({ state: 'visible' });

  // Image Accordion & Tabs (pointer click + ArrowLeft)
  for (const [slug, checkPanel] of [['image-accordion', false], ['tabs', true]]) {
    const s = stage(page, slug);
    await centerInView(s);
    const tabs = s.getByRole('tab');
    assert((await tabs.count()) >= 2, `${slug} tabs`);
    await tabs.nth(1).click();
    await waitUntil(async () => (await tabs.nth(1).getAttribute('aria-selected')) === 'true', `${slug} click`);
    if (checkPanel) assert(await s.getByRole('tabpanel').first().isVisible(), `${slug} tabpanel`);
    await tabs.nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    await waitUntil(async () => (await tabs.nth(0).getAttribute('aria-selected')) === 'true', `${slug} ArrowLeft`);
  }

  // Before & After compare slider (keyboard + pointer drag)
  const cmp = stage(page, 'before-after').getByRole('slider').first();
  await centerInView(cmp);
  const cmp0 = Number(await cmp.getAttribute('aria-valuenow'));
  await cmp.focus();
  await page.keyboard.press(cmp0 >= 90 ? 'Shift+ArrowLeft' : 'Shift+ArrowRight');
  const cmp1 = await waitUntil(async () => { const v = Number(await cmp.getAttribute('aria-valuenow')); return v !== cmp0 ? v : false; }, 'compare keyboard');
  const cmpBox = await cmp.boundingBox();
  assert(cmpBox, 'compare slider box');
  await drag(page, cmpBox.x + cmpBox.width * 0.5, cmpBox.y + cmpBox.height / 2, cmpBox.x + cmpBox.width * (cmp1 > 50 ? 0.2 : 0.8), cmpBox.y + cmpBox.height / 2);
  await waitUntil(async () => Number(await cmp.getAttribute('aria-valuenow')) !== cmp1, 'compare pointer drag');

  // Slide to Confirm (partial drag cancel + full drag success)
  const slideStage = stage(page, 'slide-to-confirm');
  await centerInView(slideStage);
  const grip = slideStage.getByRole('slider').first();
  const [trackBox, gripBox] = await Promise.all([grip.locator('..').boundingBox(), grip.boundingBox()]);
  assert(trackBox && gripBox, 'slide-to-confirm geometry');
  const [gx, gy] = [gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2];
  await drag(page, gx, gy, trackBox.x + trackBox.width * 0.35, gy, 8);
  await waitUntil(async () => { const b = await grip.boundingBox(); return Number(await grip.getAttribute('aria-valuenow')) === 0 && b && Math.abs(b.x - gripBox.x) < 2; }, 'slide cancel');
  assert.equal(await slideStage.getByRole('status').count(), 0, 'partial slide must not confirm');
  await drag(page, gx, gy, trackBox.x + trackBox.width - 6, gy, 12);
  await slideStage.getByRole('status').first().waitFor({ state: 'visible', timeout: 3000 });

  // Card Swap deck (real front card hit-test + pointer click + ArrowLeft keyboard)
  const cardStage = stage(page, 'card-swap');
  await centerInView(cardStage);
  const deck = cardStage.getByRole('region').first();
  const readFront = () => deck.evaluate((el) => {
    const cards = [...el.querySelectorAll('img')]
      .map((img) => ({ img, card: img.parentElement?.parentElement }))
      .filter((c) => c.card);
    const front = cards.find((c) => getComputedStyle(c.card).pointerEvents !== 'none');
    if (!front) return null;
    const rect = front.card.getBoundingClientRect();
    const topEl = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      key: `${front.img.getAttribute('src')}|${front.img.getAttribute('alt')}`,
      rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
      frontIsTopmost: Boolean(topEl && front.card.contains(topEl)),
    };
  });
  const card0 = await readFront();
  assert(card0?.key, 'card-swap front card');
  assert(card0.frontIsTopmost, 'card-swap front card must be topmost and unobstructed');
  await page.mouse.click(card0.rect.x + card0.rect.width / 2, card0.rect.y + card0.rect.height / 2);
  await waitUntil(async () => {
    const cur = await readFront();
    return Boolean(cur?.key && cur.key !== card0.key && cur.frontIsTopmost);
  }, 'deck pointer swap');
  await deck.focus();
  await page.keyboard.press('ArrowLeft');
  await waitUntil(async () => {
    const cur = await readFront();
    return Boolean(cur?.key === card0.key && cur.frontIsTopmost);
  }, 'deck ArrowLeft');

  // Aspect Ratio (all compact preset buttons visible inside stage + accurate animated geometry)
  const arStage = stage(page, 'aspect-ratio');
  await centerInView(arStage);
  const arStageBox = await arStage.boundingBox();
  assert(arStageBox, 'aspect-ratio stage box');
  const arImg = arStage.locator('img').first();
  for (const [label, expectedRatio] of [['16:9', 16 / 9], ['1:1', 1], ['3:4', 3 / 4], ['4:3', 4 / 3]]) {
    const btn = arStage.getByRole('button', { name: label, exact: true });
    await btn.waitFor({ state: 'visible', timeout: 3000 });
    const btnBox = await btn.boundingBox();
    assert(
      btnBox &&
        btnBox.y >= arStageBox.y - 1 &&
        btnBox.y + btnBox.height <= arStageBox.y + arStageBox.height + 1,
      `aspect-ratio preset ${label} clipped outside stage`,
    );
    await btn.click();
    await waitUntil(async () => (await btn.getAttribute('aria-pressed')) === 'true', `aspect-ratio ${label} pressed`);
    await waitUntil(async () => {
      const box = await arImg.boundingBox();
      if (!box || box.width <= 0 || box.height <= 0) return false;
      const ratio = box.width / box.height;
      const insideStage =
        box.y >= arStageBox.y - 1 &&
        box.y + box.height <= btnBox.y + 1 &&
        box.height <= 156;
      return insideStage && Math.abs(ratio - expectedRatio) < 0.04;
    }, `aspect-ratio ${label} geometry`);
  }

  const tested = { tooltip: await testOverlay(page, stage(page, 'tooltip'), 'tooltip'), modal: await testOverlay(page, stage(page, 'morph-modal'), 'modal') };
  await ctx.close();
  console.log('PASS desktop home health, Ctrl+K search, and interactive widget checks');
  return tested;
}

async function checkTheme(browser, errors) {
  const sizes = [
    ['desktop', { width: 1440, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ];
  for (const [size, viewport] of sizes) {
    for (const [systemScheme, toggledScheme] of [['dark', 'light'], ['light', 'dark']]) {
      const { ctx, page } = await openContext(browser, { viewport, colorScheme: systemScheme }, errors);
      try {
        await gotoOk(page, '/');
        await waitForTheme(page, systemScheme, `${size} system ${systemScheme} theme`);
        const toggleBtn = headerThemeButton(page, toggledScheme);
        await toggleBtn.waitFor({ state: 'visible', timeout: 3000 });
        await toggleBtn.click();
        await waitForTheme(page, toggledScheme, `${size} switch to ${toggledScheme} theme`);
        const reverseBtn = headerThemeButton(page, systemScheme);
        await reverseBtn.waitFor({ state: 'visible', timeout: 3000 });
        await reloadOk(page, `${size} reload in ${toggledScheme} theme`);
        await waitForTheme(page, toggledScheme, `${size} ${toggledScheme} theme persists on refresh`);
        await reverseBtn.waitFor({ state: 'visible', timeout: 3000 });
      } finally {
        await ctx.close();
      }
    }
  }
  console.log('PASS theme preference, header toggle, and refresh persistence (desktop & mobile)');
}

async function checkLiquidTogglePlaygroundCopy(browser, errors) {
  const { ctx, page } = await openContext(
    browser,
    {
      viewport: { width: 1440, height: 900 },
      colorScheme: 'light',
      permissions: ['clipboard-read', 'clipboard-write'],
    },
    errors,
  );
  try {
    await gotoOk(page, '/components/liquid-toggle');
    await page.bringToFront();

    const copyBtn = page.getByRole('button', { name: 'Copy code', exact: true }).first();
    await copyBtn.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(copyBtn);

    const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
    const sentinel = `__kleos_clipboard_probe_${Date.now()}__`;
    await page.evaluate((value) => navigator.clipboard.writeText(value), sentinel);

    await copyBtn.click();
    const initialCode = await waitUntil(async () => {
      const text = await readClipboard();
      return text.trim().length > 0 && text !== sentinel ? text : false;
    }, 'liquid-toggle initial copied code', 5000);
    assert(/\bimport\b/.test(initialCode), 'Initial Liquid Toggle playground code missing import');

    const slider = page.locator('main').getByRole('slider', { name: /speed|stretch/i }).first();
    await slider.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(slider);
    const before = await readSlider(slider);
    await slider.focus();
    await slider.press(before.atMax ? 'ArrowLeft' : 'ArrowRight');
    await waitUntil(async () => (await readSlider(slider)).val !== before.val, 'liquid-toggle range adjustment', 3000);

    await copyBtn.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(copyBtn);
    await copyBtn.click();
    const updatedCode = await waitUntil(async () => {
      const text = await readClipboard();
      return text.trim().length > 0 && text !== sentinel && text !== initialCode ? text : false;
    }, 'liquid-toggle updated copied code', 5000);
    assert.notEqual(updatedCode, initialCode, 'Liquid Toggle copied code did not change after range key adjustment');
    assert(/\bimport\b/.test(updatedCode), 'Updated Liquid Toggle playground code missing import');
  } finally {
    await ctx.close();
  }
  console.log('PASS Liquid Toggle playground copy updates after range key adjustment');
}

async function checkTiltCardColorCustomization(browser, errors) {
  const { ctx, page } = await openContext(
    browser,
    {
      viewport: { width: 1440, height: 900 },
      colorScheme: 'light',
      permissions: ['clipboard-read', 'clipboard-write'],
    },
    errors,
  );
  try {
    await gotoOk(page, '/components/tilt-card');
    await page.bringToFront();

    const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
    const copyOnce = async (btn, tag, label) => {
      await btn.waitFor({ state: 'visible', timeout: 5000 });
      await centerInView(btn);
      const sentinel = `__kleos_clipboard_${tag}_${Date.now()}__`;
      await page.evaluate((value) => navigator.clipboard.writeText(value), sentinel);
      await btn.click();
      return waitUntil(async () => {
        const text = await readClipboard();
        return text.trim().length > 0 && text !== sentinel ? text : false;
      }, label, 5000);
    };

    const copyBtn = page.getByRole('button', { name: 'Copy code', exact: true }).first();
    const originalCode = await copyOnce(copyBtn, 'tilt_initial', 'tilt-card initial copied code');
    assert(/\bimport\b/.test(originalCode), 'Initial Tilt Card playground code missing import');

    const customHex = '#ba3478';
    const customHexRe = /#ba3478/i;
    assert(
      !customHexRe.test(originalCode),
      'Initial Tilt Card playground code unexpectedly already contains #ba3478',
    );

    const preview = page.locator('main section').first();
    const colorInput = preview.locator('input[type="color"]').first();
    await colorInput.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(colorInput);
    await colorInput.fill(customHex);
    await waitUntil(
      async () => (await colorInput.inputValue()).toLowerCase() === customHex,
      'tilt-card color input value #ba3478',
      3000,
    );

    let customizedCode = '';
    await waitUntil(async () => {
      customizedCode = await copyOnce(copyBtn, 'tilt_custom', 'tilt-card customized copied code');
      return customizedCode !== originalCode && customHexRe.test(customizedCode);
    }, 'tilt-card customized code containing #ba3478', 5000);
    assert(/\bimport\b/.test(customizedCode), 'Customized Tilt Card playground code missing import');
    assert(customHexRe.test(customizedCode), 'Customized Tilt Card copied code missing #ba3478');

    const copyPromptBtn = page.getByRole('button', { name: /copy ai prompt/i }).first();
    const aiPrompt = await copyOnce(copyPromptBtn, 'tilt_prompt', 'tilt-card AI prompt copy');
    assert(
      aiPrompt.includes(customizedCode.trim()),
      'Copied AI prompt does not include customized Tilt Card example',
    );
    assert(customHexRe.test(aiPrompt), 'Copied AI prompt missing custom hex #ba3478');

    const resetBtn = page.getByRole('button', { name: 'Reset playground', exact: true }).first();
    await resetBtn.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(resetBtn);
    await resetBtn.click();
    await waitUntil(
      async () => (await colorInput.inputValue()).toLowerCase() !== customHex,
      'tilt-card color input reset',
      3000,
    );

    let resetCode = '';
    await waitUntil(async () => {
      resetCode = await copyOnce(copyBtn, 'tilt_reset', 'tilt-card reset copied code');
      return resetCode === originalCode;
    }, 'tilt-card reset restores original code', 5000);
    assert.equal(resetCode, originalCode, 'Reset playground did not restore original Tilt Card code');
  } finally {
    await ctx.close();
  }
  console.log('PASS Tilt Card color customization, AI prompt sync, and playground reset');
}

async function checkPlaygroundRangeInputs(browser, errors) {
  const { ctx, page } = await openContext(
    browser,
    { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' },
    errors,
  );
  try {
    await gotoOk(page, '/components/scroll-reveal');
    await waitForTheme(page, 'dark', 'scroll-reveal dark theme');

    const progressSlider = page.locator('#sr-progress');
    const bloomSlider = page.locator('#sr-bloom');
    await bloomSlider.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(bloomSlider);

    const normalizeHexColor = (raw) => {
      const value = String(raw ?? '').trim().toLowerCase();
      const shortHex = /^#([0-9a-f]{3})$/.exec(value);
      if (shortHex) {
        const [r, g, b] = shortHex[1];
        return `#${r}${r}${g}${g}${b}${b}`;
      }
      const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(value);
      if (rgb) {
        return `#${rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
      }
      return value;
    };

    const inspectRange = async (loc) => {
      const raw = await loc.evaluate((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          value: Number(el.value),
          appearance: style.appearance || style.webkitAppearance,
          height: rect.height,
          fillToken: style.getPropertyValue('--kleos-range-fill'),
          trackToken: style.getPropertyValue('--kleos-range-track'),
          progressVar: el.style.getPropertyValue('--kleos-range-progress').trim(),
          stopVar: el.style.getPropertyValue('--kleos-range-stop').trim(),
          outlineStyle: style.outlineStyle,
          outlineWidth: parseFloat(style.outlineWidth) || 0,
        };
      });
      return {
        ...raw,
        fillToken: normalizeHexColor(raw.fillToken),
        trackToken: normalizeHexColor(raw.trackToken),
      };
    };

    const sampleRangeTrackPixels = async (loc) => {
      const b64 = (await loc.screenshot()).toString('base64');
      return page.evaluate(async (encoded) => {
        const img = new Image();
        img.src = `data:image/png;base64,${encoded}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx2d = canvas.getContext('2d');
        ctx2d.drawImage(img, 0, 0);
        const y = Math.floor(img.height / 2);
        const left = [...ctx2d.getImageData(Math.round(img.width * 0.25), y, 1, 1).data.slice(0, 3)];
        const right = [...ctx2d.getImageData(Math.round(img.width * 0.75), y, 1, 1).data.slice(0, 3)];
        return { left, right };
      }, b64);
    };

    const bloomDark = await inspectRange(bloomSlider);
    assert.equal(bloomDark.appearance, 'none', 'Playground range input must override native appearance');
    assert(bloomDark.height >= 20, `Expected comfortable range hit target >= 20px, got ${bloomDark.height}px`);
    assert.equal(bloomDark.fillToken, '#ffffff', `Dark range fill token mismatch: ${bloomDark.fillToken}`);
    assert.equal(bloomDark.trackToken, '#404040', `Dark range empty track token mismatch: ${bloomDark.trackToken}`);
    assert.equal(bloomDark.progressVar, '50.00%', `Initial #sr-bloom progress mismatch: ${bloomDark.progressVar}`);

    const darkPixels = await sampleRangeTrackPixels(bloomSlider);
    assert(
      darkPixels.left[0] > 230 && darkPixels.left[1] > 230 && darkPixels.left[2] > 230,
      `Dark filled track should render bright white, got rgb(${darkPixels.left.join(', ')})`,
    );
    assert(
      darkPixels.right[0] < 95 && darkPixels.right[1] < 95 && darkPixels.right[2] < 95,
      `Dark empty track should render subdued #404040 (not white), got rgb(${darkPixels.right.join(', ')})`,
    );

    const progressInitial = await inspectRange(progressSlider);
    assert.equal(progressInitial.progressVar, '0.00%', `Initial #sr-progress progress mismatch: ${progressInitial.progressVar}`);
    assert.equal(progressInitial.stopVar, '0%', `Initial #sr-progress stop should be 0% without bleed, got: ${progressInitial.stopVar}`);

    // Keyboard interaction updates value, synced progress variable, and shows focus-visible outline
    await bloomSlider.focus();
    await page.keyboard.press('ArrowRight');
    await waitUntil(async () => {
      const next = await inspectRange(bloomSlider);
      return next.value > bloomDark.value && parseFloat(next.progressVar) > 50;
    }, 'range keyboard ArrowRight progress sync');
    const bloomFocused = await inspectRange(bloomSlider);
    assert(
      bloomFocused.outlineStyle !== 'none' && bloomFocused.outlineWidth >= 2,
      `Range input missing visible keyboard focus outline (${bloomFocused.outlineStyle} ${bloomFocused.outlineWidth}px)`,
    );

    // Programmatic update via scene button updates #sr-progress filled track
    const scene03Btn = page
      .getByRole('group', { name: 'Jump to scene' })
      .getByRole('button', { name: '03', exact: true });
    await centerInView(scene03Btn);
    await scene03Btn.click();
    await waitUntil(async () => {
      const next = await inspectRange(progressSlider);
      return next.value > 0.6 && parseFloat(next.progressVar) > 60;
    }, 'programmatic scene jump range progress sync');

    // Playground Reset restores range values and progress variables
    const resetBtn = page.getByRole('button', { name: 'Reset playground', exact: true }).first();
    await centerInView(resetBtn);
    await resetBtn.click();
    await waitUntil(async () => {
      const [prog, bloom] = await Promise.all([
        inspectRange(progressSlider),
        inspectRange(bloomSlider),
      ]);
      return (
        prog.value === 0 &&
        prog.progressVar === '0.00%' &&
        bloom.value === 0.5 &&
        bloom.progressVar === '50.00%'
      );
    }, 'playground reset range progress sync');

    // Light mode reverses filled/empty track polarity
    const lightBtn = headerThemeButton(page, 'light');
    await lightBtn.click();
    await waitForTheme(page, 'light', 'scroll-reveal light theme');
    await waitUntil(async () => {
      const next = await inspectRange(bloomSlider);
      return next.fillToken === '#0a0a0a' && next.trackToken === '#d4d4d4';
    }, 'light mode range token reversal');
    await centerInView(bloomSlider);
    const lightPixels = await sampleRangeTrackPixels(bloomSlider);
    assert(
      lightPixels.left[0] < 35 && lightPixels.left[1] < 35 && lightPixels.left[2] < 35,
      `Light filled track should render dark ink, got rgb(${lightPixels.left.join(', ')})`,
    );
    assert(
      lightPixels.right[0] > 180 && lightPixels.right[0] < 235,
      `Light empty track should render subdued gray, got rgb(${lightPixels.right.join(', ')})`,
    );

    // Compact gallery preview with native range input (perspective-grid) also gets styled & synced
    await gotoOk(page, '/');
    const pgStage = stage(page, 'perspective-grid');
    await centerInView(pgStage);
    const pgRange = pgStage.locator('input[type="range"]').first();
    await pgRange.waitFor({ state: 'visible', timeout: 5000 });
    const pgBefore = await inspectRange(pgRange);
    assert.equal(pgBefore.appearance, 'none', 'Compact preview range input must override native appearance');
    assert(pgBefore.height >= 20, `Compact range hit target should be >= 20px, got ${pgBefore.height}px`);
    assert.equal(
      pgBefore.progressVar,
      `${(pgBefore.value * 100).toFixed(2)}%`,
      `Compact perspective-grid range initial progress mismatch: ${pgBefore.progressVar} for value ${pgBefore.value}`,
    );
    await pgStage.getByRole('button', { name: /unfurl|fold 3d/i }).first().click();
    await waitUntil(async () => {
      const next = await inspectRange(pgRange);
      return (
        Math.abs(next.value - pgBefore.value) > 0.2 &&
        next.progressVar === `${(next.value * 100).toFixed(2)}%`
      );
    }, 'compact preview programmatic Unfurl range progress sync');
  } finally {
    await ctx.close();
  }
  console.log('PASS playground & compact range input styling, contrast, keyboard, programmatic & reset sync');
}

async function checkReducedMotionAndMobile(browser, errors, tested) {
  const rm = await openContext(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, errors);
  await gotoOk(rm.page, '/');
  assert(await rm.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'reduced motion active');
  const sw = stage(rm.page, 'liquid-toggle').getByRole('switch').first();
  await centerInView(sw);
  const s0 = await sw.getAttribute('aria-checked');
  await sw.click();
  await waitUntil(async () => (await sw.getAttribute('aria-checked')) !== s0, 'reduced-motion toggle');
  await rm.ctx.close();

  const mob = await openContext(browser, { viewport: { width: 390, height: 844 }, hasTouch: true }, errors);
  await gotoOk(mob.page, '/');
  await mob.page.locator('h1').first().waitFor({ state: 'visible' });
  await assertNoOverflow(mob.page, 'mobile home');

  // Carousel touch drag regression: horizontal touch drag transfers capture to viewport without cancelling
  const carouselStage = stage(mob.page, 'carousel');
  const carouselTrack = carouselStage.locator('[aria-label*="track"]').first();
  await carouselTrack.waitFor({ state: 'visible', timeout: 3000 });
  await centerInView(carouselTrack);
  const paginationDots = carouselStage.getByRole('group', { name: 'Slide pagination' }).locator('button');
  const readSelectedSlide = () =>
    paginationDots.evaluateAll((btns) => btns.findIndex((b) => b.getAttribute('aria-current') === 'true'));
  const slideBefore = await readSelectedSlide();
  assert(slideBefore >= 0, 'carousel initial pagination selection');
  const trackBox = await carouselTrack.boundingBox();
  assert(trackBox && trackBox.width > 0 && trackBox.height > 0, 'carousel track box');
  const y = Math.round(trackBox.y + trackBox.height / 2);
  const xs = [0.75, 0.56, 0.38, 0.2].map((frac) => Math.round(trackBox.x + trackBox.width * frac));
  const cdp = await mob.ctx.newCDPSession(mob.page);
  try {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: xs[0], y, id: 1 }],
    });
    for (const x of xs.slice(1)) {
      await new Promise((r) => setTimeout(r, 16));
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y, id: 1 }],
      });
    }
    await new Promise((r) => setTimeout(r, 16));
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
  await waitUntil(async () => {
    const next = await readSelectedSlide();
    return next >= 0 && next !== slideBefore;
  }, 'carousel touch drag pagination change');

  for (const slug of SLUGS) {
    await gotoOk(mob.page, `/components/${slug}`);
    const main = mob.page.locator('main').first();
    await main.locator('h1').first().waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await main.getByText(/preview unavailable/i).count(), 0, `Error boundary on /components/${slug}`);
    await assertNoOverflow(mob.page, `mobile /components/${slug}`);
    if (slug === 'tooltip' && !tested.tooltip) tested.tooltip = await testOverlay(mob.page, main.locator('section').first(), 'tooltip');
    if (slug === 'morph-modal' && !tested.modal) tested.modal = await testOverlay(mob.page, main.locator('section').first(), 'modal');
  }
  await mob.ctx.close();
  console.log(`PASS reduced motion, mobile home & ${SLUGS.length} detail pages`);
}

const errors = [];
const browser = await chromium.launch({ headless: true, ...(CHANNEL ? { channel: CHANNEL } : {}) });
try {
  await checkRegistry();
  const tested = await checkDesktopHome(browser, errors);
  await checkTheme(browser, errors);
  await checkLiquidTogglePlaygroundCopy(browser, errors);
  await checkTiltCardColorCustomization(browser, errors);
  await checkPlaygroundRangeInputs(browser, errors);
  await checkReducedMotionAndMobile(browser, errors, tested);
  assert.equal(errors.length, 0, `Runtime/hydration errors detected:\n${errors.join('\n')}`);
  console.log('ALL SMOKE CHECKS PASSED');
} finally { await browser.close(); }
