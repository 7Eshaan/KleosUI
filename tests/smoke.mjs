import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || undefined;
const studies = ['spiral-flux', 'tunnel-fold-slider', 'tunnel-hero'];
const collection = [
  'theme-toggle', 'dither-veil', 'arc-list', 'globe', 'voxel-arc', 'simple-graph',
  'circle-gallery', 'hover-preview', 'preloader', 'liquid-swap',
  'liquid-bars', 'gradient-bars', 'tumble-carousel', 'card-spread', 'shader-card',
  'chapter-rail',
  'context-meter',
  'activity-ribbon',
  'trim-range',
  'flex-carousel',
  'branched-menu',
  'hold-button',
  'rubber-segment',
  'laser-flow',
  'endless-board', 'photo-folder', 'trace-waterfall', 'wave-gallery', 'dust-reveal',
];
const SLUGS = [
  ...studies,
  ...collection,
  'heatmap', 'thinking-orbs', 'voice-glow', 'liquid-metal',
  'page-section-nav', 'ribbed-light', 'dither-timer', 'thread-chart',
  'hover-members', 'image-reveal', 'card-stack-scroll',
  'scroll-reveal', 'expanding-dock', 'contribution-map',
  'now-playing', 'ascii-footer',
  'image-accordion', 'liquid-toggle', 'card-swap', 'chromatic-text', 'huddle',
  'slide-to-confirm', 'before-after', 'loader', 'aspect-ratio',
  'checkbox', 'text-reveal',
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
      errors.push(`console.${msg.type()} [${page.url()}] ${msg.location().url}: ${msg.text()}`);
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

async function playground(page, slug) {
  await gotoOk(page, `/components/${slug}`);
  return page.locator(`[data-playground-preview="${slug}"]`);
}

async function checkNewCollection(browser, errors) {
  for (const mobile of [false, true]) {
    const {ctx, page} = await openContext(browser, {
      viewport: mobile ? {width: 360, height: 800} : {width: 1366, height: 850},
      hasTouch: mobile, isMobile: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference',
      colorScheme: mobile ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'],
    }, errors);
    try {
      const activate = async (el) => {
        await centerInView(el);
        if (mobile) await el.tap();
        else await el.press('Enter');
      };
      const copy = async (button) => {
        await page.evaluate(() => navigator.clipboard.writeText(''));
        await button.click();
        return waitUntil(() => page.evaluate(() => navigator.clipboard.readText()), 'clipboard update');
      };
      if (!mobile) {
        await gotoOk(page, '/');
        const arcPreview = stage(page, 'arc-list');
        await waitUntil(() => arcPreview.evaluate(node => {
          const image = node.querySelector('img')?.getBoundingClientRect();
          const title = node.querySelector('button[aria-current="true"]')?.getBoundingClientRect();
          return image && title && image.right < title.left && image.top < title.top && title.bottom < image.bottom;
        }), 'Arc List preview keeps the titles beside the image');
        for (const slug of collection) {
          const card = stage(page, slug).locator('..');
          const actual = await copy(card.getByRole('button', {name: /^Copy .* source$/}));
          const file = await readFile(new URL('../components/kleos/' + slug + '.tsx', import.meta.url), 'utf8');
          assert.equal(actual, file, slug + ' gallery source matches file');
        }
      }
      for (const slug of collection) {
        const demo = await playground(page, slug);
        const button = (name) => demo.getByRole('button', {name}).first();
        const attr = async (el, key, value) => waitUntil(async () => await el.getAttribute(key) === value, slug + ' ' + key + '=' + value);
        if (!mobile) {
          const active = page.locator('aside a[aria-current="page"]');
          await waitUntil(() => active.evaluate(el => {
            const {top,bottom}=el.getBoundingClientRect();
            return top>=76 && bottom<=innerHeight;
          }),'active sidebar link visible');
          const code = page.getByRole('button', {name: 'Copy code', exact: true}).first();
          const original = await copy(code);
          const control = demo.locator('[data-settings] input').first();
          if (await control.getAttribute('type') === 'range') await control.press('ArrowRight');
          else if (await control.getAttribute('type') === 'color') await control.fill('#ab4712');
          else await control.fill('Line "one" & <two>');
          await page.getByText('Configured', {exact:true}).first().waitFor({timeout:3000});
          const configured = await copy(code);
          assert.notEqual(original, configured, slug + ' code updates');
          const prompt = await copy(page.getByRole('button', {name:/copy ai prompt/i}).first());
          assert(prompt.includes(configured.trim()), slug + ' prompt includes usage');
          await page.getByRole('button', {name:'Reset playground'}).click();
          assert.equal(await copy(code), original, slug + ' resets usage');
        }
        switch (slug) {
          case 'theme-toggle': {
            const target = mobile ? 'light' : 'dark';
            const toggle = button(/Switch to (light|dark) mode/);
            await activate(toggle);
            await waitForTheme(page, target);
            await headerThemeButton(page, mobile ? 'dark' : 'light').waitFor();
            if (mobile) {
              assert.equal(await page.locator('html.theme-transitioning').count(), 0);
            } else {
              await waitUntil(() => page.evaluate(() => document.getAnimations().some(
                animation => animation.animationName === 'kleos-theme-sweep' &&
                  animation.effect.getTiming().duration === 900,
              )), 'portfolio theme sweep');
            }
            await page.waitForFunction(() => !document.documentElement.classList.contains('theme-transitioning'));
            await activate(toggle);
            await waitForTheme(page, mobile ? 'dark' : 'light');
            await page.waitForFunction(() => !document.documentElement.classList.contains('theme-transitioning'));
            break;
          }
          case 'dither-veil': {
            const veil = button('Hermes in iridescent chrome');
            const canvas = veil.locator('canvas');
            const centerAlpha = () => canvas.evaluate(el =>
              el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data[3]);
            await centerInView(veil);
            await waitUntil(async () => await centerAlpha() === 255, 'initial dither');
            if (!mobile) {
              await canvas.hover();
              await page.waitForTimeout(1150);
              assert.equal(await centerAlpha(), 0, 'stationary pointer keeps the reveal open');
              await page.mouse.move(1, 1);
              await waitUntil(async () => await centerAlpha() === 255, 'trail closes after leaving');
            }
            await activate(veil);
            if (!mobile) await attr(veil, 'aria-pressed', 'true');
            else await waitUntil(async () => await centerAlpha() === 0, 'touch reveals the photo');
            break;
          }
          case 'arc-list': {
            const first = button(/Reef break/);
            assert.equal(await first.evaluate(el => getComputedStyle(el).color), 'rgb(0, 188, 212)');
            if (mobile) await button(/Open water/).tap();
            else await first.press('ArrowDown');
            await attr(button(/Open water/), 'aria-current', 'true');
            break;
          }
          case 'globe': {
            const globe = demo.getByRole('slider', {name:/rotate the globe/});
            await centerInView(globe);
            const before = await globe.getAttribute('aria-valuenow');
            await globe.press('ArrowRight');
            await waitUntil(async () => (await globe.getAttribute('aria-valuenow')) !== before, 'globe turns');
            break;
          }
          case 'voxel-arc':
            await activate(button(/Send a ripple/));
            break;
          case 'simple-graph': {
            const plot = demo.getByRole('slider', {name:'Data series'});
            if (mobile) await plot.tap();
            else await plot.press('End');
            await waitUntil(async () => Number(await plot.getAttribute('aria-valuenow')) > 1, 'graph selects a point');
            break;
          }
          case 'circle-gallery': {
            const card = button('Drift');
            await activate(card);
            await attr(card,'aria-pressed','true');
            if (mobile) await card.tap();
            else await card.press('Escape');
            await attr(card,'aria-pressed','false');
            break;
          }
          case 'hover-preview': {
            const word = button('mountains');
            assert.equal(await word.evaluate(el => getComputedStyle(el).color), 'rgb(252, 2, 73)');
            await activate(word);
            const image = page.getByRole('img', {name:'First light'});
            await image.waitFor({timeout:3000});
            await word.press('Escape');
            await image.waitFor({state:'hidden'});
            break;
          }
          case 'preloader':
            await demo.locator('[aria-busy="false"]').waitFor();
            await activate(button('Replay'));
            await demo.locator('[aria-busy="true"]').waitFor();
            await demo.locator('[aria-busy="false"]').waitFor();
            break;
          case 'liquid-swap':
            await activate(button(/Show next image/));
            await button(/Show next image.*Cobalt/).waitFor({timeout:6000});
            break;
          case 'liquid-bars':
          case 'gradient-bars':
          case 'shader-card': {
            const surface = demo.locator('canvas').first();
            if (mobile) await surface.tap({position:{x:12,y:12},force:true});
            else await surface.hover({force:true});
            const pause = demo.getByRole('switch', {name:'Paused'});
            await pause.check();
            assert(await pause.isChecked());
            break;
          }
          case 'tumble-carousel':
            await activate(button('Next slide'));
            await attr(button('Glass Bloom'), 'aria-current', 'true');
            break;
          case 'card-spread':
            await activate(button('Portrait'));
            await attr(button('Portrait'), 'aria-pressed', 'true');
            break;
          case 'chapter-rail':
          case 'activity-ribbon':
          case 'trim-range': {
            const slider = demo.getByRole('slider').first();
            const old = await slider.getAttribute('aria-valuenow');
            if (mobile && slug !== 'trim-range') await slider.tap({position:{x:18,y:12}});
            else await slider.press('ArrowLeft');
            await waitUntil(async()=>await slider.getAttribute('aria-valuenow') !== old,slug+' scrub');
            if (slug === 'trim-range') {
              await activate(button('Play selection'));
              await button('Pause selection').waitFor({timeout:2000});
              await activate(button('Pause selection'));
            }
            break;
          }
          case 'context-meter':
          case 'branched-menu': {
            const toggle=demo.locator('button[aria-expanded]').first();
            const wasOpen=await toggle.getAttribute('aria-expanded');
            await activate(toggle);
            await attr(toggle,'aria-expanded',String(wasOpen!=='true'));
            break;
          }
          case 'flex-carousel':
            await activate(button('Next slide'));
            await demo.getByText('Still, 2 of 10', { exact:true }).waitFor({ state:'attached',timeout:5000 });
            await demo.getByRole('region', { name:'Image carousel' }).press('ArrowLeft');
            await demo.getByText('Iridescence, 1 of 10', { exact:true }).waitFor({ state:'attached',timeout:5000 });
            break;
          case 'hold-button': {
            const hold=button(/Hold to delete/);
            await hold.focus();
            await page.keyboard.down('Space');
            await page.keyboard.up('Space');
            assert.match(await hold.getAttribute('aria-label'),/Hold to delete/);
            await page.keyboard.down('Space');
            await button('Confirmed').waitFor({timeout:4000});
            await page.keyboard.up('Space');
            break;
          }
          case 'rubber-segment': {
            const month=demo.getByRole('radio',{name:'Month'});
            const options=demo.getByRole('radio');
            assert(await options.evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth)), 'Segment labels fit');
            if(mobile) await month.tap();
            else await demo.getByRole('radio',{name:'Week'}).press('ArrowRight');
            await attr(month,'aria-checked','true');
            break;
          }
          case 'laser-flow': {
            // WebGL discards its framebuffer after presentation. Sample the composited image.
            const beam = demo.locator('canvas');
            await centerInView(beam);
            await waitUntil(async () => {
              const png = (await beam.screenshot()).toString('base64');
              return page.evaluate(async data => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + data;
                await image.decode();
                const sample = document.createElement('canvas').getContext('2d');
                sample.drawImage(image, -Math.floor(.6*image.width), -Math.floor(.3*image.height));
                const [r,g,b] = sample.getImageData(0,0,1,1).data;
                return Math.min(r,g,b)>190 && Math.max(r,g,b)-Math.min(r,g,b)<5;
              }, png);
            }, 'white laser beam visible', 10000);
            break;
          }
          case 'endless-board': {
            const board = demo.locator('button[aria-expanded]');
            if (!mobile) await board.press('ArrowRight');
            await activate(board);
            await attr(board,'aria-expanded','true');
            if (mobile) await activate(board);
            else await board.press('Escape');
            await attr(board,'aria-expanded','false');
            break;
          }
          case 'photo-folder': {
            const print=button('View Reef break');
            await activate(print);
            const close=button(/Close Reef break/);
            await close.waitFor();
            if (mobile) await activate(close);
            else {
              await page.keyboard.press('Escape');
              await waitUntil(()=>print.evaluate(el=>el===document.activeElement),'folder restores focus');
            }
            await close.waitFor({state:'hidden'});
            break;
          }
          case 'trace-waterfall': {
            if (mobile) await activate(button(/Packages,/));
            else await button(/Checkout,/).press('ArrowDown');
            await demo.getByText('Cache restored').waitFor();
            break;
          }
          case 'wave-gallery': {
            if (!mobile) {
              await button('Next image').press('ArrowRight');
              await button('Next image').press('ArrowLeft');
              await waitUntil(async()=>await demo.locator('svg image').count()===1,'wave reverses');
              assert(await demo.getByText('Magnolia').isVisible());
            }
            await activate(button('Next image'));
            await demo.getByText('Night run').waitFor();
            await waitUntil(async()=>await demo.locator('svg image').count()===1,'wave completes');
            await activate(button('Previous image'));
            await demo.getByText('Magnolia').waitFor();
            break;
          }
          case 'dust-reveal': {
            const dust=demo.locator('button[aria-expanded]');
            await activate(dust);
            await attr(dust,'aria-expanded','true');
            await waitUntil(()=>dust.locator('span').evaluate(el=>el.style.clipPath==='none'),'dust clears');
            await activate(dust);
            await attr(dust,'aria-expanded','false');
            break;
          }
        }
        await assertNoOverflow(page,slug);
      }
      console.log('PASS collection on ' + (mobile?'touch with reduced motion':'keyboard, source copy and playground settings'));
    } finally { await ctx.close(); }
  }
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

  const word = page.locator('h1 .motion-word');
  assert.equal(await word.textContent(), 'motion.');
  assert.equal(await word.locator('.motion-wave').count(), 0);
  const ink = word.locator('.motion-ink');
  const reveal = await ink.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.animationName, style.animationIterationCount, style.fontFamily];
  });
  assert.equal(reveal[0], 'motion-reveal');
  assert.equal(reveal[1], '1', 'hero reveal plays once');
  assert.match(reveal[2], /Alex Brush/);
  await waitUntil(() => word.evaluate(el =>
    !el.getAnimations({ subtree: true }).length &&
    getComputedStyle(el).color === getComputedStyle(el.querySelector('.motion-ink')).color
  ), 'word settles into solid ink');

  const helix = stage(page, 'loader').locator('svg[viewBox="0 0 54 40"] circle');
  assert.equal(await helix.count(), 12);
  assert(await helix.evaluateAll(nodes => nodes.every(node =>
    ['cy', 'r', 'fill-opacity'].every(attr => /^\d+\.\d{5}$/.test(node.getAttribute(attr)))
  )), 'stable loader SVG precision');

  for (const slug of ['image-reveal', 'card-stack-scroll', 'scroll-reveal']) {
    const preview = stage(page, slug);
    await centerInView(preview);
    const viewport = preview.locator('.overflow-y-auto').first();
    await viewport.hover();
    const y = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 125);
    await waitUntil(() => viewport.evaluate(el => el.scrollTop > 50), slug + ' preview scroll');
    assert.equal(await page.evaluate(() => scrollY), y, slug + ' keeps page still');
    await page.mouse.wheel(0, -125);
    await waitUntil(() => viewport.evaluate(el => el.scrollTop < 5), slug + ' reverse');
  }

  const spiral = stage(page, 'spiral-flux').locator('canvas');
  await centerInView(spiral);
  const { x, y: spiralY, width, height } = await spiral.boundingBox();
  const spiralLabel = await spiral.getAttribute('aria-label');
  await drag(page, x + width * .8, spiralY + height / 2, x + width * .25, spiralY + height / 2);
  await waitUntil(async () => await spiral.getAttribute('aria-label') !== spiralLabel, 'gallery drag rotates in place');
  assert.equal(new URL(page.url()).pathname, '/');

  // A click anywhere on the preview opens its page, including over a rendered control.
  for (const slug of [...studies, 'liquid-toggle']) {
    const preview = stage(page, slug);
    await centerInView(preview);
    if (studies.includes(slug)) {
      const stageColor = await preview.locator('canvas').evaluate(el => getComputedStyle(el.parentElement).backgroundColor);
      assert.equal(stageColor, 'rgb(0, 0, 0)', slug + ' gallery background');
    }
    const box = await preview.boundingBox();
    assert.equal(await preview.locator('[data-gallery-preview] [tabindex="0"]').count(), 0);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL(`**/components/${slug}`, {timeout:5000});
    if (studies.includes(slug)) {
      const root = page.locator('[data-playground-preview]');
      const canvas = root.locator('canvas');
      await centerInView(canvas);
      const pause = root.getByRole('button',{name:'Pause'});
      if (await pause.count()) await pause.click();
      const read = () => canvas.getAttribute('aria-label');
      const first = await read();
      assert.equal(await canvas.evaluate(el => getComputedStyle(el.parentElement).backgroundColor), 'rgb(0, 0, 0)');
      if (slug === 'spiral-flux') {
        await canvas.hover();
        const y = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 160);
        await waitUntil(async () => await read() !== first, 'Spiral Flux vertical scroll');
        assert.equal(await page.evaluate(() => scrollY), y, 'wheel should rotate the gallery in place');
        await page.mouse.wheel(0, -160);
        await waitUntil(async () => await read() === first, 'Spiral Flux reverse scroll');
      }
      await canvas.press('ArrowRight');
      await waitUntil(async () => await read() !== first, slug+' keyboard');
      await root.getByRole('button',{name:'Previous image'}).click();
      await waitUntil(async () => await read() === first, slug+' reverse');
      const rect = await canvas.boundingBox();
      await drag(page,rect.x+rect.width*.75,rect.y+rect.height*.45,rect.x+rect.width*.25,rect.y+rect.height*.45);
      await waitUntil(async () => await read() !== first, slug+' drag');
    }
    await gotoOk(page,'/');
  }

  // Liquid Toggle & Checkbox (pointer click + Space)
  for (const [slug, role, pick] of [['liquid-toggle', 'switch', 'first'], ['checkbox', 'checkbox', 'last']]) {
    const loc = (await playground(page, slug)).getByRole(role)[pick]();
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
  const hud = await playground(page, 'huddle');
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

  // Image Accordion (pointer click + ArrowLeft)
  {
    const slug = 'image-accordion';
    const s = await playground(page, slug);
    await centerInView(s);
    const tabs = s.getByRole('tab');
    assert((await tabs.count()) >= 2, `${slug} tabs`);
    await tabs.nth(1).click();
    await waitUntil(async () => (await tabs.nth(1).getAttribute('aria-selected')) === 'true', `${slug} click`);
    await tabs.nth(1).focus();
    await page.keyboard.press('ArrowLeft');
    await waitUntil(async () => (await tabs.nth(0).getAttribute('aria-selected')) === 'true', `${slug} ArrowLeft`);
  }

  // Before & After compare slider (keyboard + pointer drag)
  const cmp = (await playground(page, 'before-after')).getByRole('slider').first();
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
  const slideStage = await playground(page, 'slide-to-confirm');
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
  const cardStage = await playground(page, 'card-swap');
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

  // Aspect Ratio (all playground preset buttons visible inside stage + accurate animated geometry)
  const arStage = await playground(page, 'aspect-ratio');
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
        box.height <= 251;
      return insideStage && Math.abs(ratio - expectedRatio) < 0.04;
    }, `aspect-ratio ${label} geometry`);
  }

  await ctx.close();
  console.log('PASS desktop home health, Ctrl+K search, and interactive widget checks');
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
        const y = Math.floor(img.height * .17);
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
      darkPixels.left[0] > darkPixels.right[0] + 5,
      `Dark fill should be lighter than its cell, got rgb(${darkPixels.left.join(', ')})`,
    );
    assert(
      darkPixels.right[0] < 95 && darkPixels.right[1] < 95 && darkPixels.right[2] < 95,
      `Dark empty track should render near black, got rgb(${darkPixels.right.join(', ')})`,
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
    await page.waitForFunction(() => !document.documentElement.classList.contains("theme-transitioning"));
    const lightPixels = await sampleRangeTrackPixels(bloomSlider);
    assert(
      lightPixels.left[0] < lightPixels.right[0] - 5,
      `Light fill should darken the cell, got rgb(${lightPixels.left.join(', ')})`,
    );
    assert(
      lightPixels.right[0] > 235,
      `Light empty track should render near white, got rgb(${lightPixels.right.join(', ')})`,
    );

    // Playground with native range input (endless-board) also gets styled & synced
    await gotoOk(page, '/');
    const pgStage = await playground(page, 'endless-board');
    await centerInView(pgStage);
    const pgRange = pgStage.locator('input[type="range"]').first();
    await pgRange.waitFor({ state: 'visible', timeout: 5000 });
    const pgBefore = await inspectRange(pgRange);
    assert.equal(pgBefore.appearance, 'none', 'Playground range input must override native appearance');
    assert(pgBefore.height >= 20, `Playground range hit target should be >= 20px, got ${pgBefore.height}px`);
    assert.equal(
      pgBefore.progressVar,
      `${((pgBefore.value - 3) * 50).toFixed(2)}%`,
      `Playground endless-board range initial progress mismatch: ${pgBefore.progressVar} for value ${pgBefore.value}`,
    );
    await pgRange.press('End');
    await waitUntil(async () => {
      const next = await inspectRange(pgRange);
      return (
        Math.abs(next.value - pgBefore.value) > 0.2 &&
        next.progressVar === '100.00%'
      );
    }, 'playground keyboard range progress sync');
  } finally {
    await ctx.close();
  }
  console.log('PASS playground & compact range input styling, contrast, keyboard, programmatic & reset sync');
}

async function checkReducedMotionAndMobile(browser, errors) {
  const rm = await openContext(browser, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, errors);
  await gotoOk(rm.page, '/');
  assert(await rm.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'reduced motion active');
  assert.equal(await rm.page.locator('.motion-word').evaluate(el =>
    el.getAnimations({ subtree: true }).length), 0, 'motion word respects reduced motion');
  const sw = (await playground(rm.page, 'liquid-toggle')).getByRole('switch').first();
  await centerInView(sw);
  const s0 = await sw.getAttribute('aria-checked');
  await sw.click();
  await waitUntil(async () => (await sw.getAttribute('aria-checked')) !== s0, 'reduced-motion toggle');
  await rm.ctx.close();

  const mob = await openContext(browser, { viewport: { width: 390, height: 844 }, hasTouch: true }, errors);
  await gotoOk(mob.page, '/');
  await mob.page.locator('h1').first().waitFor({ state: 'visible' });
  await assertNoOverflow(mob.page, 'mobile home');

  // Gallery touch scrolling should stay on the page until a separate tap.
  const galleryReveal = stage(mob.page, 'image-reveal').locator('.overflow-y-auto');
  await centerInView(galleryReveal);
  await dispatchVerticalTouchSwipe(mob.ctx, mob.page, await galleryReveal.boundingBox(), .75, .25);
  await waitUntil(() => galleryReveal.evaluate(el => el.scrollTop > 40), 'gallery touch reveal');
  assert.equal(new URL(mob.page.url()).pathname, '/');
  // Let any native inertial scrolling settle before tapping.
  await galleryReveal.evaluate(el => { el.scrollTop = 0; });
  await galleryReveal.tap();
  await mob.page.waitForURL('**/components/image-reveal', { timeout: 5000 });

  // Carousel touch drag regression: horizontal touch drag transfers capture to viewport without cancelling
  const carouselStage = await playground(mob.page, 'carousel');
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
  }
  await mob.ctx.close();
  console.log(`PASS reduced motion, mobile home & ${SLUGS.length} detail pages`);
}

async function dispatchVerticalTouchSwipe(ctx, page, box, fromYFrac, toYFrac, steps = 10) {
  const x = Math.round(box.x + box.width * 0.5);
  const startY = Math.round(box.y + box.height * fromYFrac);
  const endY = Math.round(box.y + box.height * toYFrac);
  const cdp = await ctx.newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: startY, id: 1 }],
    });
    for (let i = 1; i <= steps; i += 1) {
      await new Promise((r) => setTimeout(r, 16));
      const y = Math.round(startY + ((endY - startY) * i) / steps);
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
}

async function checkNewComponentRegressions(browser, errors) {
  // 1. Hover Members desktop: hover/leave, floating cursor disk size & non-clipping, keyboard + Escape
  const desk = await openContext(
    browser,
    { viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
    errors,
  );
  try {
    await gotoOk(desk.page, '/components/hover-members');
    const region = desk.page.locator('main [role="region"][aria-label="Interactive member showcase"]').first();
    await region.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(region);

    const tiles = region.getByRole('group', { name: 'Member thumbnails' }).locator('button');
    assert.equal(await tiles.count(), 9, 'Hover Members should render 9 tiles');
    const readHeadline = async () => ((await region.locator('[aria-live="polite"]').textContent()) ?? '').trim();

    assert.equal(await readHeadline(), 'KLEOSUI', 'Hover Members initial resting wordmark');
    assert.equal(await tiles.nth(2).getAttribute('data-active'), 'false');

    // Resting tiles must have no border/outline/box-shadow at rest
    const restingTileStyle = await tiles.nth(2).evaluate((el) => {
      const s = getComputedStyle(el);
      return { outlineStyle: s.outlineStyle, boxShadow: s.boxShadow };
    });
    assert.equal(restingTileStyle.outlineStyle, 'none', 'Hover Members resting tile must not have an outline');
    assert.equal(restingTileStyle.boxShadow, 'none', 'Hover Members resting tile must not have a ring shadow');

    // Resting KLEOSUI brand geometry: ~79% stage width, ~20% stage height, tight non-overlapping gaps
    const brandMetrics = await region.evaluate((el) => {
      const stageRect = el.getBoundingClientRect();
      const band = el.querySelector('[data-headline-band="true"]');
      const bandRect = band.getBoundingClientRect();
      const enter = band.querySelector('[data-word-layer="enter"]');
      const glyphs = [...(enter?.querySelectorAll('[data-glyph-char]') ?? [])];
      const rects = glyphs.map((g) => g.getBoundingClientRect());
      let overlaps = 0;
      let maxGap = 0;
      for (let i = 1; i < rects.length; i += 1) {
        if (rects[i].left < rects[i - 1].right - 0.5) overlaps += 1;
        maxGap = Math.max(maxGap, rects[i].left - rects[i - 1].right);
      }
      const wordWidth = rects.length > 0 ? rects[rects.length - 1].right - rects[0].left : 0;
      return {
        count: glyphs.length,
        overlaps,
        maxGap,
        firstGlyphW: rects[0]?.width ?? 0,
        widthRatio: wordWidth / stageRect.width,
        heightRatio: bandRect.height / stageRect.width,
      };
    });
    assert.equal(brandMetrics.count, 7, 'KLEOSUI should render 7 individual letter roll glyphs');
    assert.equal(brandMetrics.overlaps, 0, 'Resting KLEOSUI glyphs must never overlap');
    assert(
      brandMetrics.widthRatio >= 0.72 && brandMetrics.widthRatio <= 0.85,
      `Expected KLEOSUI width ~79% of stage, got ${(brandMetrics.widthRatio * 100).toFixed(1)}%`,
    );
    assert(
      brandMetrics.heightRatio >= 0.17 && brandMetrics.heightRatio <= 0.23,
      `Expected headline height ~20% of stage, got ${(brandMetrics.heightRatio * 100).toFixed(1)}%`,
    );
    assert(
      brandMetrics.maxGap <= brandMetrics.firstGlyphW * 0.08,
      `Expected tight ~3% inter-glyph gap, got ${brandMetrics.maxGap.toFixed(1)}px for ${brandMetrics.firstGlyphW.toFixed(1)}px glyph`,
    );

    // Mouse hover activates tile, triggers individual letter roll, and displays reference red disk centered down/right
    const tile2Box = await tiles.nth(2).boundingBox();
    const stageBox = await region.boundingBox();
    assert(tile2Box && stageBox, 'Hover Members desktop geometry');
    const pointerX = tile2Box.x + tile2Box.width / 2;
    const pointerY = tile2Box.y + tile2Box.height / 2;
    await desk.page.mouse.move(pointerX, pointerY);
    await waitUntil(
      async () =>
        (await tiles.nth(2).getAttribute('data-active')) === 'true' &&
        (await readHeadline()) === 'PEAKS',
      'Hover Members desktop hover activation',
    );

    // Individual geometric SVG block glyphs render with narrow consistent non-overlapping gaps
    const glyphMetrics = await region.locator('[data-headline-band="true"]').evaluate((band) => {
      const enter = band.querySelector('[data-word-layer="enter"]');
      const glyphs = [...(enter?.querySelectorAll('[data-glyph-char]') ?? [])];
      const rects = glyphs.map((g) => g.getBoundingClientRect());
      let overlaps = 0;
      for (let i = 1; i < rects.length; i += 1) {
        if (rects[i].left < rects[i - 1].right - 0.5) overlaps += 1;
      }
      return { count: glyphs.length, overlaps };
    });
    assert.equal(glyphMetrics.count, 5, 'PEAKS should render 5 individual letter roll glyphs');
    assert.equal(glyphMetrics.overlaps, 0, 'Individual block glyphs must never overlap');

    const cursor = region.locator('[data-floating-cursor]').first();
    await waitUntil(async () => {
      const state = await cursor.getAttribute('data-floating-cursor');
      if (state !== 'visible') return false;
      const opacity = await cursor.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
      const box = await cursor.boundingBox();
      return opacity > 0.9 && box && box.width >= 60;
    }, 'Hover Members floating cursor visible & sized');

    const [cursorBox, arrowBox, activeTileBox] = await Promise.all([
      cursor.boundingBox(),
      cursor.locator('svg').first().boundingBox(),
      tiles.nth(2).boundingBox(),
    ]);
    assert(cursorBox && arrowBox && activeTileBox, 'Hover Members cursor, arrow, and active tile boxes');
    assert(
      cursorBox.width >= 64 && cursorBox.width <= 132 && Math.abs(cursorBox.width - cursorBox.height) <= 2,
      `Expected scaled 120px reference floating cursor disk at desktop stage, got ${Math.round(cursorBox.width)}x${Math.round(cursorBox.height)}`,
    );
    const arrowRatio = arrowBox.width / cursorBox.width;
    assert(
      arrowRatio >= 0.13 && arrowRatio <= 0.24,
      `Expected compact ~20px/120px solid white NE arrow ratio, got ${arrowRatio.toFixed(2)}`,
    );
    const cursorCenterX = cursorBox.x + cursorBox.width / 2;
    const cursorCenterY = cursorBox.y + cursorBox.height / 2;
    assert(
      cursorCenterX >= pointerX + 5 && cursorCenterY >= pointerY + 12,
      `Expected floating cursor centered down/right from pointer (${Math.round(pointerX)}, ${Math.round(pointerY)}), got center (${Math.round(cursorCenterX)}, ${Math.round(cursorCenterY)})`,
    );
    assert(
      cursorBox.x >= stageBox.x - 1 &&
        cursorBox.y >= stageBox.y - 1 &&
        cursorBox.x + cursorBox.width <= stageBox.x + stageBox.width + 1 &&
        cursorBox.y + cursorBox.height <= stageBox.y + stageBox.height + 1,
      'Floating cursor disk clipped outside Hover Members stage bounds',
    );

    // Rapid sweep across tiles and mouse click must leave zero stale letter layers and no lingering mouse selection
    for (const idx of [3, 4, 5, 6]) {
      const box = await tiles.nth(idx).boundingBox();
      if (box) await desk.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    }
    await tiles.nth(6).click();
    await desk.page.mouse.move(10, 10);
    await waitUntil(
      async () =>
        (await readHeadline()) === 'KLEOSUI' &&
        (await tiles.nth(6).getAttribute('data-active')) === 'false' &&
        (await region.locator('[data-word-layer="exit"]').count()) === 0,
      'Hover Members mouse leave clears selection with zero stale letter layers',
    );

    // Keyboard navigation (focus, ArrowRight, ArrowLeft, End, Home, Escape) + visible focus outline
    await tiles.nth(0).focus();
    await waitUntil(
      async () =>
        (await tiles.nth(0).getAttribute('data-active')) === 'true' &&
        (await readHeadline()) === 'SAILBOAT',
      'Hover Members keyboard focus on first tile',
    );
    await desk.page.keyboard.press('ArrowRight');
    await waitUntil(
      async () =>
        (await tiles.nth(1).getAttribute('data-active')) === 'true' &&
        (await readHeadline()) === 'PANTHER' &&
        (await tiles.nth(1).evaluate((el) => document.activeElement === el)),
      'Hover Members ArrowRight focus move',
    );
    const focusOutline = await tiles.nth(1).evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        matchesFocusVisible: el.matches(':focus-visible'),
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth) || 0,
      };
    });
    assert(
      focusOutline.matchesFocusVisible &&
        focusOutline.outlineStyle !== 'none' &&
        focusOutline.outlineWidth >= 2,
      `Hover Members tile missing visible keyboard focus outline (${JSON.stringify(focusOutline)})`,
    );

    await desk.page.keyboard.press('End');
    await waitUntil(
      async () =>
        (await readHeadline()) === 'AURORA' &&
        (await tiles.nth(8).evaluate((el) => document.activeElement === el)),
      'Hover Members End key',
    );
    await desk.page.keyboard.press('Home');
    await waitUntil(
      async () =>
        (await readHeadline()) === 'SAILBOAT' &&
        (await tiles.nth(0).evaluate((el) => document.activeElement === el)),
      'Hover Members Home key',
    );
    await desk.page.keyboard.press('Escape');
    await waitUntil(
      async () =>
        (await readHeadline()) === 'KLEOSUI' &&
        (await tiles.nth(0).getAttribute('data-active')) === 'false',
      'Hover Members Escape clears active tile',
    );
    assert(
      await tiles.nth(0).evaluate((el) => document.activeElement === el),
      'Hover Members Escape must keep keyboard focus on the tile',
    );
  } finally {
    await desk.ctx.close();
  }

  // 2. Mobile touch + reduced motion: Hover Members tap toggle, Image Reveal & Card Stack Scroll touch swipes
  const mobRm = await openContext(
    browser,
    {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'light',
    },
    errors,
  );
  try {
    // Hover Members touch tap toggle (tap once activates, tapping same tile twice returns to brand text)
    await gotoOk(mobRm.page, '/components/hover-members');
    assert(
      await mobRm.page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
      'reduced motion active on mobile touch context',
    );
    const hmRegion = mobRm.page
      .locator('main [role="region"][aria-label="Interactive member showcase"]')
      .first();
    await hmRegion.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(hmRegion);
    const hmTiles = hmRegion.getByRole('group', { name: 'Member thumbnails' }).locator('button');
    const readHmHeadline = async () =>
      ((await hmRegion.locator('[aria-live="polite"]').textContent()) ?? '').trim();

    assert.equal(await readHmHeadline(), 'KLEOSUI', 'Hover Members touch initial resting wordmark');
    await hmTiles.nth(1).tap();
    await waitUntil(
      async () =>
        (await hmTiles.nth(1).getAttribute('data-active')) === 'true' &&
        (await hmTiles.nth(1).getAttribute('aria-pressed')) === 'true' &&
        (await readHmHeadline()) === 'PANTHER',
      'Hover Members first touch tap pins tile',
    );

    // Tapping the same tile a second time must return to resting brand wordmark
    await hmTiles.nth(1).tap();
    await waitUntil(
      async () =>
        (await hmTiles.nth(1).getAttribute('data-active')) === 'false' &&
        (await hmTiles.nth(1).getAttribute('aria-pressed')) === 'false' &&
        (await readHmHeadline()) === 'KLEOSUI',
      'Hover Members second touch tap on same tile returns to brand wordmark',
    );
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(
      await readHmHeadline(),
      'KLEOSUI',
      'Hover Members wordmark must stay on brand text after second touch tap',
    );

    // Image Reveal: actual touch swipes with reduced motion
    await gotoOk(mobRm.page, '/components/image-reveal');
    const irStage = mobRm.page.locator('main [role="region"][tabindex="0"]').first();
    await irStage.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(irStage);
    const irBox = await irStage.boundingBox();
    assert(irBox && irBox.height > 150, 'Image Reveal mobile bounding box');

    const readIrState = () =>
      irStage.evaluate((el) => {
        const imgs = [...el.querySelectorAll('img')];
        const visibleIdx = imgs.findIndex(
          (img) => parseFloat(getComputedStyle(img.parentElement).opacity) > 0.5,
        );
        return {
          scrollTop: el.scrollTop,
          maxScroll: el.scrollHeight - el.clientHeight,
          visibleIdx,
          text: el.innerText.replace(/\s+/g, ' ').trim(),
        };
      });

    const ir0 = await readIrState();
    assert.equal(ir0.scrollTop, 0, 'Image Reveal starts at scrollTop 0');
    assert.equal(ir0.visibleIdx, 0, 'Image Reveal starts on first poster');
    assert(ir0.maxScroll > 200, `Image Reveal expected scrollable runway, got ${ir0.maxScroll}`);

    await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, irBox, 0.78, 0.16, 12);
    await waitUntil(async () => (await readIrState()).scrollTop > 40, 'Image Reveal touch swipe scroll');
    if ((await readIrState()).visibleIdx === 0) {
      await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, irBox, 0.78, 0.16, 12);
    }
    const irAfterUp = await waitUntil(async () => {
      const s = await readIrState();
      return s.scrollTop > 100 && s.visibleIdx >= 1 ? s : false;
    }, 'Image Reveal touch swipe advances poster under reduced motion');
    assert(
      !irAfterUp.text.includes('01/04'),
      `Image Reveal caption should advance past 01/04, got ${JSON.stringify(irAfterUp.text)}`,
    );

    // Reverse touch swipe scrolls back down toward start
    await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, irBox, 0.2, 0.84, 12);
    await waitUntil(
      async () => (await readIrState()).scrollTop < irAfterUp.scrollTop - 30,
      'Image Reveal reverse touch swipe scrolls back up',
    );

    // Card Stack Scroll: actual touch swipes with reduced motion
    await gotoOk(mobRm.page, '/components/card-stack-scroll');
    const csStage = mobRm.page.locator('main [role="region"][tabindex="0"]').first();
    await csStage.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(csStage);
    const csBox = await csStage.boundingBox();
    assert(csBox && csBox.height > 150, 'Card Stack Scroll mobile bounding box');

    const readCsState = () =>
      csStage.evaluate((el) => {
        const figures = [...el.querySelectorAll('figure')];
        const visibleCount = figures.filter(
          (fig) =>
            parseFloat(getComputedStyle(fig).opacity) > 0.5 &&
            fig.getAttribute('aria-hidden') !== 'true',
        ).length;
        return {
          scrollTop: el.scrollTop,
          maxScroll: el.scrollHeight - el.clientHeight,
          visibleCount,
        };
      });

    const cs0 = await readCsState();
    assert.equal(cs0.scrollTop, 0, 'Card Stack Scroll starts at scrollTop 0');
    assert.equal(cs0.visibleCount, 1, 'Card Stack Scroll starts with 1 visible card under reduced motion');
    assert(cs0.maxScroll > 200, `Card Stack Scroll expected scrollable runway, got ${cs0.maxScroll}`);

    await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, csBox, 0.78, 0.16, 12);
    await waitUntil(async () => (await readCsState()).scrollTop > 40, 'Card Stack Scroll touch swipe scroll');
    if ((await readCsState()).visibleCount <= 1) {
      await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, csBox, 0.78, 0.16, 12);
    }
    const csAfterUp = await waitUntil(async () => {
      const s = await readCsState();
      return s.scrollTop > 100 && s.visibleCount >= 2 ? s : false;
    }, 'Card Stack Scroll touch swipe stacks next card under reduced motion');

    // Reverse touch swipe unstacks cleanly
    await dispatchVerticalTouchSwipe(mobRm.ctx, mobRm.page, csBox, 0.2, 0.84, 12);
    await waitUntil(
      async () => (await readCsState()).scrollTop < csAfterUp.scrollTop - 30,
      'Card Stack Scroll reverse touch swipe scrolls back up',
    );
  } finally {
    await mobRm.ctx.close();
  }
  console.log('PASS Hover Members (desktop hover/cursor/keyboard & touch tap toggle) + Image Reveal & Card Stack Scroll touch swipes with reduced motion');
}

async function checkGoogleSansAndNewInteractiveComponents(browser, errors) {
  // 1. Desktop checks: rendered Google Sans Flex (ROND 100) & Google Sans Code fonts, Page Section Nav, Huddle menu & mute, Ribbed Light, Dither Timer, Thread Chart
  const desk = await openContext(
    browser,
    { viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
    errors,
  );
  try {
    // 1a. Rendered Google Sans Flex (ROND 100) & Google Sans Code font inheritance check
    await gotoOk(desk.page, '/');
    await desk.page.evaluate(() => document.fonts.ready);
    const fontReport = await desk.page.evaluate(() => {
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector('h1');
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const btn = document.querySelector('header button, main button');
      const btnStyle = btn ? getComputedStyle(btn) : null;
      const mono = document.querySelector('.font-mono, code, kbd');
      const monoStyle = mono ? getComputedStyle(mono) : null;
      const loadedFamilies = [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/^['"]|['"]$/g, ''));
      return {
        bodyFont: bodyStyle.fontFamily,
        bodyVariation: bodyStyle.fontVariationSettings,
        bodyOptical: bodyStyle.fontOpticalSizing,
        h1Font: h1Style?.fontFamily ?? '',
        h1Variation: h1Style?.fontVariationSettings ?? '',
        h1Weight: h1Style?.fontWeight ?? '',
        btnFont: btnStyle?.fontFamily ?? '',
        btnVariation: btnStyle?.fontVariationSettings ?? '',
        monoFont: monoStyle?.fontFamily ?? '',
        monoVariation: monoStyle?.fontVariationSettings ?? '',
        loadedFamilies,
      };
    });
    const rond100Re = /["']ROND["']\s+100\b/;
    assert(
      /^["']?Google Sans Flex Variable["']?/i.test(fontReport.bodyFont.trim()),
      `Body font should start with Google Sans Flex Variable, got ${fontReport.bodyFont}`,
    );
    assert(
      rond100Re.test(fontReport.bodyVariation),
      `Body font-variation-settings should enable ROND 100, got ${fontReport.bodyVariation}`,
    );
    assert.equal(
      fontReport.bodyOptical,
      'auto',
      `Body font-optical-sizing should be auto, got ${fontReport.bodyOptical}`,
    );
    assert(
      /^["']?Google Sans Flex Variable["']?/i.test(fontReport.h1Font.trim()),
      `Hero heading font should inherit Google Sans Flex Variable, got ${fontReport.h1Font}`,
    );
    assert(
      rond100Re.test(fontReport.h1Variation),
      `Hero heading font-variation-settings should inherit ROND 100, got ${fontReport.h1Variation}`,
    );
    assert.equal(
      fontReport.h1Weight,
      '600',
      `Hero heading font-weight should be 600, got ${fontReport.h1Weight}`,
    );
    assert(
      /^["']?Google Sans Flex Variable["']?/i.test(fontReport.btnFont.trim()),
      `Form control/button font should inherit Google Sans Flex Variable, got ${fontReport.btnFont}`,
    );
    assert(
      rond100Re.test(fontReport.btnVariation),
      `Form control/button font-variation-settings should inherit ROND 100, got ${fontReport.btnVariation}`,
    );
    assert(
      !/Geist|Inter Variable/i.test(fontReport.bodyFont),
      `Body font still references legacy font: ${fontReport.bodyFont}`,
    );
    assert(
      fontReport.loadedFamilies.some((f) => /Google Sans Flex Variable/i.test(f)),
      `Google Sans Flex Variable font face not loaded. Loaded: ${fontReport.loadedFamilies.join(', ')}`,
    );
    assert(
      /^["']?Google Sans Code Variable["']?/i.test(fontReport.monoFont.trim()),
      `Mono/code element should use Google Sans Code Variable, got ${fontReport.monoFont}`,
    );
    assert.equal(
      fontReport.monoVariation,
      'normal',
      `Mono/code element should reset font-variation-settings to normal, got ${fontReport.monoVariation}`,
    );
    assert(
      fontReport.loadedFamilies.some((f) => /Google Sans Code Variable/i.test(f)),
      `Google Sans Code Variable font face not loaded. Loaded: ${fontReport.loadedFamilies.join(', ')}`,
    );

    // 1b. Page Section Nav: 8 links, initial Usage active, hover second bump + no doubling, click spring transfer, keyboard
    await gotoOk(desk.page, '/components/page-section-nav');
    const nav = desk.page.locator('main nav[data-active-id]').first();
    await nav.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(nav);
    assert.equal(await nav.getAttribute('data-active-id'), 'usage', 'Page Section Nav initial activeId');
    const navItems = nav.locator('a, button');
    assert.equal(await navItems.count(), 8, 'Page Section Nav should render 8 links');
    assert.equal(
      await nav.locator('[aria-current="location"]').first().textContent(),
      'Usage',
      'Usage link should have aria-current="location"',
    );

    const readRailStats = () =>
      nav.evaluate((el) => {
        const parsePoints = (d) => {
          if (!d) return [];
          const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
          const pts = [];
          for (let i = 0; i + 1 < nums.length; i += 2) {
            pts.push({ x: nums[i], y: nums[i + 1] });
          }
          return pts;
        };
        const baseD = el.querySelector('path[data-rail="base"]')?.getAttribute('d') ?? '';
        const activeD = el.querySelector('path[data-rail="active"]')?.getAttribute('d') ?? '';
        const basePts = parsePoints(baseD);
        const activePts = parsePoints(activeD);
        const minX = Math.min(...basePts.map((p) => p.x));
        const maxX = Math.max(...basePts.map((p) => p.x));
        const activeMidY =
          activePts.length > 0
            ? (activePts[0].y + activePts[activePts.length - 1].y) / 2
            : 0;
        const bumpedCount = basePts.filter((p) => p.x > minX + 2).length;
        return { baseD, activeD, minX, maxX, width: maxX - minX, activeMidY, bumpedCount };
      });

    const railIdle = await readRailStats();
    assert(railIdle.width > 3, `Expected active rail bump > 3px, got ${railIdle.width}`);

    // Hovering active row ("Usage") must NOT double bump width
    await navItems.nth(4).hover();
    await new Promise((r) => setTimeout(r, 140));
    const railHoverSame = await readRailStats();
    assert(
      Math.abs(railHoverSame.width - railIdle.width) < 0.8,
      `Hovering active row must not double bump width (${railHoverSame.width} vs ${railIdle.width})`,
    );

    // Hovering a different row ("Background") introduces second gray bump without doubling max width
    await navItems.nth(1).hover();
    await waitUntil(async () => {
      const s = await readRailStats();
      return s.bumpedCount > railIdle.bumpedCount + 6;
    }, 'Page Section Nav second hover bump');
    const railHoverOther = await readRailStats();
    assert(
      railHoverOther.width <= railIdle.width + 0.8,
      `Second hover bump must not exceed single bump width (${railHoverOther.width} vs ${railIdle.width})`,
    );

    // Clicking "Background" transfers activeId + blue highlight segment upward
    await navItems.nth(1).click();
    await waitUntil(
      async () =>
        (await nav.getAttribute('data-active-id')) === 'background' &&
        (await readRailStats()).activeMidY < railIdle.activeMidY - 40,
      'Page Section Nav click transfers active bump & blue highlight',
    );

    // Keyboard ArrowDown + Enter selects "Border"
    await navItems.nth(1).focus();
    await desk.page.keyboard.press('ArrowDown');
    await waitUntil(
      async () => await navItems.nth(2).evaluate((el) => document.activeElement === el),
      'Page Section Nav ArrowDown moves focus',
    );
    await desk.page.keyboard.press('Enter');
    await waitUntil(
      async () => (await nav.getAttribute('data-active-id')) === 'border',
      'Page Section Nav Enter activates focused section',
    );

    // 1c. Huddle full demo: Join -> Mute suppresses You speaking -> Options menu (volume, activity switch, Escape focus restore, outside click) -> Leave
    await gotoOk(desk.page, '/components/huddle');
    const huddleCard = desk.page.locator('main section[aria-labelledby]').first();
    await huddleCard.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(huddleCard);
    const joinHuddleBtn = huddleCard.getByRole('button', { name: /join huddle/i });
    await joinHuddleBtn.waitFor({ state: 'visible' });
    assert.equal(await huddleCard.getByRole('listitem').count(), 2, 'Huddle starts with 2 participants');
    await joinHuddleBtn.click();

    const muteBtn = huddleCard.locator('button[aria-pressed]').first();
    const optionsBtn = huddleCard.getByRole('button', { name: 'Huddle options' });
    const leaveBtn = huddleCard.getByRole('button', { name: 'Leave', exact: true });
    await muteBtn.waitFor({ state: 'visible' });
    await optionsBtn.waitFor({ state: 'visible' });
    assert.equal(await huddleCard.getByRole('listitem').count(), 3, 'Huddle join adds You');

    // Mute local mic and verify You never shows speaking indicator even when manually selected as active speaker
    await muteBtn.click();
    await waitUntil(async () => (await muteBtn.getAttribute('aria-pressed')) === 'true', 'Huddle mute on');
    const youSpeakerToggle = desk.page
      .getByRole('group', { name: /active speakers/i })
      .getByRole('button', { name: 'You', exact: true });
    await youSpeakerToggle.click();
    await new Promise((r) => setTimeout(r, 120));
    const youSpeaking = await huddleCard
      .locator('li[data-participant-id="you"]')
      .getAttribute('data-speaking');
    assert.equal(youSpeaking, 'false', 'Muted local user must never render active speaking bars');

    // Open ellipsis options menu -> adjust volume -> toggle speaker activity -> Escape closes & restores focus
    await optionsBtn.click();
    const optionsDialog = huddleCard.getByRole('dialog', { name: 'Huddle options' });
    await optionsDialog.waitFor({ state: 'visible', timeout: 3000 });
    const volRange = optionsDialog.getByRole('slider', { name: 'Huddle volume' });
    await volRange.focus();
    await desk.page.keyboard.press('ArrowLeft');
    const activitySwitch = optionsDialog.getByRole('switch', { name: /toggle speaker activity/i });
    const actBefore = await activitySwitch.getAttribute('aria-checked');
    await activitySwitch.click();
    await waitUntil(
      async () => (await activitySwitch.getAttribute('aria-checked')) !== actBefore,
      'Huddle options speaker activity toggle',
    );
    await desk.page.keyboard.press('Escape');
    await optionsDialog.waitFor({ state: 'hidden', timeout: 3000 });
    assert(
      await optionsBtn.evaluate((el) => document.activeElement === el),
      'Huddle options Escape must restore focus to ellipsis button',
    );

    // Reopen and dismiss by clicking outside
    await optionsBtn.click();
    await optionsDialog.waitFor({ state: 'visible', timeout: 3000 });
    await desk.page.locator('main h1').first().click();
    await optionsDialog.waitFor({ state: 'hidden', timeout: 3000 });

    await leaveBtn.click();
    await joinHuddleBtn.waitFor({ state: 'visible', timeout: 3000 });

    // 1d. Ribbed Light: starts at 68%, keyboard arrows + Home/End, pointer drag
    await gotoOk(desk.page, '/components/ribbed-light');
    const rlSlider = desk.page.locator('main [role="slider"]').first();
    await rlSlider.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(rlSlider);
    assert.equal(await rlSlider.getAttribute('aria-valuenow'), '68', 'Ribbed Light starts at 68%');
    await rlSlider.focus();
    await desk.page.keyboard.press('ArrowRight');
    await waitUntil(async () => (await rlSlider.getAttribute('aria-valuenow')) === '69', 'Ribbed Light ArrowRight');
    await desk.page.keyboard.press('Home');
    await waitUntil(async () => (await rlSlider.getAttribute('aria-valuenow')) === '0', 'Ribbed Light Home');
    await desk.page.keyboard.press('End');
    await waitUntil(async () => (await rlSlider.getAttribute('aria-valuenow')) === '100', 'Ribbed Light End');
    const rlBox = await rlSlider.boundingBox();
    assert(rlBox && rlBox.width > 120, 'Ribbed Light bounding box');
    await desk.page.mouse.click(rlBox.x + rlBox.width * 0.4, rlBox.y + rlBox.height / 2);
    await waitUntil(async () => {
      const v = Number(await rlSlider.getAttribute('aria-valuenow'));
      return v >= 25 && v <= 55;
    }, 'Ribbed Light tap updates value');

    // 1e. Dither Timer: starts at 25:00, short test duration countdown -> pause -> resume -> onComplete fires once -> reset
    await gotoOk(desk.page, '/components/dither-timer');
    const dtCard = desk.page.locator('main section[data-timer-state]').first();
    await dtCard.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(dtCard);
    const dtDisplay = dtCard.locator('[data-timer-display]');
    assert.equal((await dtDisplay.textContent())?.trim(), '25:00', 'Dither Timer starts at 25:00');
    assert.equal(await dtDisplay.getAttribute('aria-live'), null, 'Dither Timer display must not have per-second aria-live');

    // Set short 2s duration via playground number input for accurate deadline completion test
    const durInput = desk.page.locator('main input[type="number"]').first();
    await durInput.fill('2');
    await waitUntil(async () => (await dtDisplay.textContent())?.trim() === '00:02', 'Dither Timer 2s duration');
    const startBtn = dtCard.getByRole('button', { name: /start timer/i });
    await startBtn.click();
    await waitUntil(async () => (await dtCard.getAttribute('data-timer-state')) === 'running', 'Dither Timer running');
    // Wait for accurate completion
    await waitUntil(
      async () =>
        (await dtCard.getAttribute('data-timer-state')) === 'complete' &&
        (await dtDisplay.textContent())?.trim() === '00:00',
      'Dither Timer completion',
      4500,
    );
    await new Promise((r) => setTimeout(r, 200));
    const completionsBadge = desk.page.locator('[data-timer-completions]').first();
    assert.equal(
      await completionsBadge.getAttribute('data-timer-completions'),
      '1',
      'Dither Timer onComplete must fire exactly once',
    );
    // Reset restores 00:02 cleanly
    await dtCard.getByRole('button', { name: 'Reset timer' }).click();
    await waitUntil(
      async () =>
        (await dtDisplay.textContent())?.trim() === '00:02' &&
        (await dtCard.getAttribute('data-timer-state')) === 'paused',
      'Dither Timer reset',
    );

    // 1f. Thread Chart: parallel curves, hover scrub, keyboard navigation, label sync
    await gotoOk(desk.page, '/components/thread-chart');
    const tcSlider = desk.page.locator('main [role="slider"]').first();
    await tcSlider.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(tcSlider);
    const threadPaths = await tcSlider.locator('svg path').count();
    assert(threadPaths >= 20, `Thread Chart should render dozens of parallel curves, got ${threadPaths}`);
    const tcSection = tcSlider.locator('..');
    const readTc = async () => ({
      idx: Number(await tcSlider.getAttribute('aria-valuenow')),
      val: ((await tcSection.locator('[data-thread-value]').textContent()) ?? '').trim(),
      date: ((await tcSection.locator('[data-thread-date]').textContent()) ?? '').trim(),
    });
    const tc0 = await readTc();
    await tcSlider.focus();
    await desk.page.keyboard.press('Home');
    await waitUntil(async () => (await readTc()).idx === 0, 'Thread Chart Home key');
    const tcHome = await readTc();
    assert.notEqual(tcHome.date, tc0.date, 'Thread Chart date updates on Home');
    await desk.page.keyboard.press('End');
    await waitUntil(async () => (await readTc()).idx > 10, 'Thread Chart End key');
    const tcBox = await tcSlider.boundingBox();
    assert(tcBox && tcBox.width > 120, 'Thread Chart plot box');
    await desk.page.mouse.move(tcBox.x + tcBox.width * 0.25, tcBox.y + tcBox.height * 0.5);
    await waitUntil(async () => {
      const cur = await readTc();
      return cur.idx >= 2 && cur.idx <= 6;
    }, 'Thread Chart pointer hover scrub');
  } finally {
    await desk.ctx.close();
  }

  // 2. Mobile touch + reduced motion verification for new components
  const mobRm = await openContext(
    browser,
    {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'dark',
    },
    errors,
  );
  try {
    // Ribbed Light touch tap under reduced motion + dark theme
    await gotoOk(mobRm.page, '/components/ribbed-light');
    const rl = mobRm.page.locator('main [role="slider"]').first();
    await rl.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(rl);
    const rlBox = await rl.boundingBox();
    assert(rlBox, 'Ribbed Light mobile box');
    await mobRm.page.touchscreen.tap(rlBox.x + rlBox.width * 0.22, rlBox.y + rlBox.height / 2);
    await waitUntil(async () => Number(await rl.getAttribute('aria-valuenow')) < 40, 'Ribbed Light touch tap');

    // Thread Chart touch tap under reduced motion on narrow 390px viewport
    await gotoOk(mobRm.page, '/components/thread-chart');
    const tc = mobRm.page.locator('main [role="slider"]').first();
    await tc.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(tc);
    const tcBox = await tc.boundingBox();
    assert(tcBox, 'Thread Chart mobile box');
    await mobRm.page.touchscreen.tap(tcBox.x + tcBox.width * 0.15, tcBox.y + tcBox.height / 2);
    await waitUntil(async () => Number(await tc.getAttribute('aria-valuenow')) <= 4, 'Thread Chart mobile touch scrub');
    await assertNoOverflow(mobRm.page, 'mobile dark Thread Chart');

    // Page Section Nav touch tap under reduced motion
    await gotoOk(mobRm.page, '/components/page-section-nav');
    const navMob = mobRm.page.locator('main nav[data-active-id]').first();
    await navMob.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(navMob);
    await navMob.locator('a, button').nth(7).tap();
    await waitUntil(
      async () => (await navMob.getAttribute('data-active-id')) === 'tokens',
      'Page Section Nav touch tap under reduced motion',
    );
  } finally {
    await mobRm.ctx.close();
  }

  // 3. Narrow mobile hero & header clipping check (360px & 320px viewports)
  for (const width of [360, 320]) {
    const narrow = await openContext(
      browser,
      { viewport: { width, height: 800 }, hasTouch: true, colorScheme: 'light' },
      errors,
    );
    try {
      await gotoOk(narrow.page, '/');
      await narrow.page.evaluate(() => document.fonts.ready);
      await assertNoOverflow(narrow.page, `narrow mobile ${width}px home`);
      const layoutReport = await narrow.page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const h1 = document.querySelector('h1');
        const h1Rect = h1?.getBoundingClientRect();
        const heroSection = document.querySelector('main section');
        const heroLinks = heroSection ? [...heroSection.querySelectorAll('a')] : [];
        const ctaBoxes = heroLinks.map((a) => {
          const r = a.getBoundingClientRect();
          return { text: a.textContent?.trim() ?? '', left: r.left, right: r.right, sw: a.scrollWidth, cw: a.clientWidth };
        });
        const header = document.querySelector('header');
        const headerSw = header ? header.scrollWidth : 0;
        const headerCw = header ? header.clientWidth : 0;
        return {
          vw,
          h1Left: h1Rect?.left ?? 0,
          h1Right: h1Rect?.right ?? 0,
          h1Sw: h1?.scrollWidth ?? 0,
          h1Cw: h1?.clientWidth ?? 0,
          ctaBoxes,
          headerSw,
          headerCw,
        };
      });
      assert(
        layoutReport.h1Left >= -1 && layoutReport.h1Right <= layoutReport.vw + 1 && layoutReport.h1Sw <= layoutReport.h1Cw + 2,
        `Hero h1 clipped at ${width}px: ${JSON.stringify(layoutReport)}`,
      );
      assert(
        layoutReport.headerSw <= layoutReport.headerCw + 1,
        `Header clipped at ${width}px (${layoutReport.headerSw} > ${layoutReport.headerCw})`,
      );
      for (const box of layoutReport.ctaBoxes) {
        assert(
          box.left >= -1 && box.right <= layoutReport.vw + 1 && box.sw <= box.cw + 2,
          `Hero CTA "${box.text}" clipped at ${width}px: ${JSON.stringify(box)}`,
        );
      }
    } finally {
      await narrow.ctx.close();
    }
  }

  console.log('PASS Google Sans Flex (ROND 100) & Google Sans Code fonts, narrow mobile check, Page Section Nav, Huddle menu/mute, Ribbed Light, Dither Timer, Thread Chart (desktop, touch & reduced motion)');
}

async function checkAsciiFooterSiteFooterAndHuddleMorph(browser, errors) {
  const inspectCanvasBounds = (canvasLoc) =>
    canvasLoc.evaluate((canvas) => {
      const ctx = canvas.getContext('2d');
      const { width, height } = canvas;
      const data = ctx.getImageData(0, 0, width, height).data;
      let minX = width;
      let maxX = -1;
      let minY = height;
      let maxY = -1;
      let count = 0;
      for (let y = 0; y < height; y += 1) {
        const row = y * width * 4;
        for (let x = 0; x < width; x += 1) {
          if (data[row + x * 4 + 3] > 20) {
            count += 1;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      return { width, height, minX, maxX, minY, maxY, count };
    });

  const assertCanvasCenteredNoClip = (stats, label) => {
    assert(stats.count > 200, `${label}: expected occupied canvas pixels, got ${stats.count}`);
    assert(stats.maxX > stats.minX && stats.maxY > stats.minY, `${label}: empty bounding box`);
    const bboxW = stats.maxX - stats.minX;
    const bboxH = stats.maxY - stats.minY;
    assert(
      bboxW > stats.width * 0.35 && bboxH > stats.height * 0.2,
      `${label}: lettering too small (${bboxW}x${bboxH} in ${stats.width}x${stats.height})`,
    );
    assert(stats.minX >= 4, `${label}: left clipping detected (minX=${stats.minX})`);
    assert(
      stats.maxX <= stats.width - 5,
      `${label}: right clipping detected (maxX=${stats.maxX} of ${stats.width})`,
    );
    assert(stats.minY >= 4, `${label}: top clipping detected (minY=${stats.minY})`);
    assert(
      stats.maxY <= stats.height - 5,
      `${label}: bottom clipping detected (maxY=${stats.maxY} of ${stats.height})`,
    );
    const centerX = (stats.minX + stats.maxX) / 2;
    const centerY = (stats.minY + stats.maxY) / 2;
    assert(
      Math.abs(centerX - stats.width / 2) <= stats.width * 0.05,
      `${label}: horizontal center off (${centerX.toFixed(1)} vs ${(stats.width / 2).toFixed(1)})`,
    );
    assert(
      Math.abs(centerY - stats.height / 2) <= stats.height * 0.06,
      `${label}: vertical center off (${centerY.toFixed(1)} vs ${(stats.height / 2).toFixed(1)})`,
    );
  };

  // 1. Desktop light & dark: Site footer, ASCII Footer gallery & playground + clipboard, Huddle continuous morph
  const desk = await openContext(
    browser,
    {
      viewport: { width: 1440, height: 900 },
      colorScheme: 'light',
      permissions: ['clipboard-read', 'clipboard-write'],
    },
    errors,
  );
  try {
    await gotoOk(desk.page, '/');
    await desk.page.evaluate(() => document.fonts.ready);

    // 1a. Site footer: copyright/license preserved on left, stack tagline removed on right
    const siteFooter = desk.page.locator('body > footer, footer').last();
    await siteFooter.waitFor({ state: 'visible', timeout: 5000 });
    const siteFooterText = (await siteFooter.innerText()).replace(/\s+/g, ' ').trim();
    assert(
      siteFooterText.includes('© 2026 7Eshaan · MIT Licensed'),
      `SiteFooter missing copyright/license line, got: ${siteFooterText}`,
    );
    assert(
      !/React 19\s*·\s*Tailwind CSS v4\s*·\s*motion/i.test(siteFooterText),
      `SiteFooter still contains removed tech stack line: ${siteFooterText}`,
    );

    // 1b. ASCII Footer gallery compact card: centered KleosUI, no old row/back-to-top, no clipping
    const afStage = stage(desk.page, 'ascii-footer');
    await centerInView(afStage);
    const afGalleryBtn = afStage.locator('button.kleos-ascii-cheers').first();
    await waitUntil(
      async () => (await afGalleryBtn.getAttribute('data-ready')) === 'true',
      'ASCII Footer gallery canvas ready',
      5000,
    );
    const afGalleryAria = (await afGalleryBtn.getAttribute('aria-label')) ?? '';
    assert(
      afGalleryAria.includes('KleosUI') && !/cheers/i.test(afGalleryAria),
      `ASCII Footer gallery aria-label should reference KleosUI, got ${JSON.stringify(afGalleryAria)}`,
    );
    assert.equal(await afStage.locator('.kleos-footer-colophon, .kleos-back-to-top').count(), 0, 'Gallery ASCII Footer must not render colophon or back-to-top');
    const afStageText = (await afStage.innerText()).replace(/\s+/g, ' ').trim();
    assert(!/Eshaan Dogra|back to top|Cheers\./i.test(afStageText), `Gallery ASCII Footer contains removed text: ${afStageText}`);

    const afGalleryCanvas = afGalleryBtn.locator('canvas');
    const afGalleryCard = afStage.locator('div.rounded-xl').first();
    const [afCardBox, afCanvasBox] = await Promise.all([
      afGalleryCard.boundingBox(),
      afGalleryCanvas.boundingBox(),
    ]);
    assert(afCardBox && afCanvasBox, 'ASCII Footer gallery geometry');
    assert(
      Math.abs((afCanvasBox.y + afCanvasBox.height / 2) - (afCardBox.y + afCardBox.height / 2)) <= 2,
      'ASCII Footer gallery canvas must be vertically centered inside card without reserved colophon space',
    );
    const galleryPixels = await inspectCanvasBounds(afGalleryCanvas);
    assertCanvasCenteredNoClip(galleryPixels, 'ASCII Footer gallery canvas');

    // 1c. ASCII Footer playground page: centered KleosUI, no old controls/row, copied code synced, dark mode
    await gotoOk(desk.page, '/components/ascii-footer');
    await desk.page.bringToFront();
    await desk.page.evaluate(() => document.fonts.ready);
    const afMain = desk.page.locator('main').first();
    const afPreview = afMain.locator('section').first();
    const afPlayBtn = afPreview.locator('button.kleos-ascii-cheers').first();
    await centerInView(afPlayBtn);
    await waitUntil(
      async () => (await afPlayBtn.getAttribute('data-ready')) === 'true',
      'ASCII Footer playground canvas ready',
      5000,
    );
    assert.equal(await afPreview.locator('.kleos-footer-colophon, .kleos-back-to-top').count(), 0, 'Playground ASCII Footer must not render colophon or back-to-top');
    assert.equal(await afMain.getByText(/Eshaan Dogra/i).count(), 0, 'ASCII Footer page must not contain personal copyright text');
    assert.equal(await afPreview.getByText(/Eshaan Dogra|Colophon bar|Back to top|Cheers\./i).count(), 0, 'Playground ASCII Footer must not show removed controls or legacy text');
    assert.equal(await afPreview.locator('#af-text').inputValue(), 'KleosUI', 'ASCII Footer playground text input defaults to KleosUI');

    const afPlayCanvas = afPlayBtn.locator('canvas');
    const playPixelsLight = await inspectCanvasBounds(afPlayCanvas);
    assertCanvasCenteredNoClip(playPixelsLight, 'ASCII Footer playground canvas (light)');

    // Keyboard Space ripple still works
    await afPlayBtn.focus();
    await desk.page.keyboard.press('Space');
    await waitUntil(
      async () => (await afMain.getByText(/Ripple emitted from/i).count()) > 0,
      'ASCII Footer keyboard Space ripple',
    );

    // Copied code defaults to KleosUI without legacy copyright/back-to-top props
    const copyBtn = desk.page.getByRole('button', { name: 'Copy code', exact: true }).first();
    await centerInView(copyBtn);
    const sentinel = `__kleos_af_copy_${Date.now()}__`;
    await desk.page.evaluate((v) => navigator.clipboard.writeText(v), sentinel);
    await copyBtn.click();
    const copiedCode = await waitUntil(async () => {
      const txt = await desk.page.evaluate(() => navigator.clipboard.readText());
      return txt.trim().length > 0 && txt !== sentinel ? txt : false;
    }, 'ASCII Footer copied code', 5000);
    assert(copiedCode.includes('KleosUI'), `ASCII Footer copied code missing KleosUI:\n${copiedCode}`);
    assert(!/Eshaan Dogra|copyright|backToTop|showColophon|Cheers/i.test(copiedCode), `ASCII Footer copied code contains removed props:\n${copiedCode}`);

    // Dark theme retains centered unclipped pixels
    await headerThemeButton(desk.page, 'dark').click();
    await waitForTheme(desk.page, 'dark', 'ASCII Footer dark theme');
    await new Promise((r) => setTimeout(r, 120));
    const playPixelsDark = await inspectCanvasBounds(afPlayCanvas);
    assertCanvasCenteredNoClip(playPixelsDark, 'ASCII Footer playground canvas (dark)');
    await headerThemeButton(desk.page, 'light').click();
    await waitForTheme(desk.page, 'light', 'restore light theme');

    // 1d. Huddle continuous physical morph (full playground): persistent pill node, anchored right, no empty frames, settled states, rapid reversal, focus & accessibility
    await gotoOk(desk.page, '/components/huddle');
    const huddleCard = desk.page.locator('main section[data-huddle-state]').first();
    await huddleCard.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(huddleCard);

    const actionBar = huddleCard.locator('[data-huddle-action-bar="true"]');
    const primaryPill = huddleCard.locator('[data-huddle-pill="true"]');
    const secondaryWrap = huddleCard.locator('[data-huddle-secondary-controls="true"]');
    const leaveFill = primaryPill.locator('[data-huddle-leave-fill="true"]');

    // Idle settled state & collapsed controls inaccessible
    const idleGeom = await huddleCard.evaluate((card) => {
      const bar = card.querySelector('[data-huddle-action-bar="true"]');
      const pill = card.querySelector('[data-huddle-pill="true"]');
      const sec = card.querySelector('[data-huddle-secondary-controls="true"]');
      const fill = card.querySelector('[data-huddle-leave-fill="true"]');
      const secBtns = [...sec.querySelectorAll('button')];
      const barRect = bar.getBoundingClientRect();
      const pillRect = pill.getBoundingClientRect();
      return {
        barW: barRect.width,
        barH: barRect.height,
        barLeft: barRect.left,
        barRight: barRect.right,
        pillW: pillRect.width,
        pillLeft: pillRect.left,
        pillRight: pillRect.right,
        secAriaHidden: sec.getAttribute('aria-hidden'),
        secInert: sec.hasAttribute('inert'),
        secVis: getComputedStyle(sec).visibility,
        secBtnsDisabled: secBtns.every((b) => b.disabled && b.tabIndex === -1),
        fillOpacity: parseFloat(getComputedStyle(fill).opacity),
      };
    });
    assert(Math.abs(idleGeom.barH - 40) <= 1, `Huddle action bar height should be 40px, got ${idleGeom.barH}`);
    assert(Math.abs(idleGeom.pillW - idleGeom.barW) <= 2, `Idle Join pill must span 100% width (${idleGeom.pillW} vs ${idleGeom.barW})`);
    assert(Math.abs(idleGeom.pillRight - idleGeom.barRight) <= 2, 'Idle pill must anchor right');
    assert.equal(idleGeom.secAriaHidden, 'true', 'Collapsed secondary controls must be aria-hidden');
    assert.equal(idleGeom.secInert, true, 'Collapsed secondary controls must be inert');
    assert.equal(idleGeom.secVis, 'hidden', 'Collapsed secondary controls must be visibility:hidden');
    assert.equal(idleGeom.secBtnsDisabled, true, 'Collapsed secondary buttons must be disabled with tabIndex=-1');
    assert(idleGeom.fillOpacity < 0.05, `Idle pill red overlay should be invisible, got ${idleGeom.fillOpacity}`);
    assert.equal(await huddleCard.getByRole('button', { name: 'Huddle options' }).count(), 0, 'Collapsed options button must not be exposed in accessibility tree');

    // Sample RAF frames while clicking Join to prove continuous physical morph on the exact same DOM node
    await primaryPill.evaluate((el) => {
      window.kleosHuddlePillRef = el;
      window.kleosHuddleFrames = [];
      window.kleosHuddleSampling = true;
      const bar = el.closest('[data-huddle-action-bar="true"]');
      const fill = el.querySelector('[data-huddle-leave-fill="true"]');
      const start = performance.now();
      const step = () => {
        if (!window.kleosHuddleSampling || !Array.isArray(window.kleosHuddleFrames)) return;
        const currentPill = bar?.querySelector('[data-huddle-pill="true"]');
        const barRect = bar?.getBoundingClientRect();
        const pillRect = currentPill?.getBoundingClientRect();
        window.kleosHuddleFrames.push({
          t: performance.now() - start,
          sameNode: currentPill === window.kleosHuddlePillRef,
          connected: Boolean(currentPill?.isConnected),
          barH: barRect?.height ?? 0,
          barRight: barRect?.right ?? 0,
          barW: barRect?.width ?? 0,
          pillW: pillRect?.width ?? 0,
          pillRight: pillRect?.right ?? 0,
          fillOpacity: fill ? parseFloat(getComputedStyle(fill).opacity) : -1,
        });
        if (window.kleosHuddleSampling && performance.now() - start < 520) {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    });

    await primaryPill.click();
    await waitUntil(async () => {
      const box = await primaryPill.boundingBox();
      const barBox = await actionBar.boundingBox();
      return Boolean(box && barBox && Math.abs(box.width - (barBox.width - 96)) <= 2);
    }, 'Huddle pill morph settle to joined width', 3000);
    await new Promise((r) => setTimeout(r, 80));

    const morphReport = await desk.page.evaluate(() => {
      window.kleosHuddleSampling = false;
      const frames = window.kleosHuddleFrames ?? [];
      delete window.kleosHuddleFrames;
      return frames;
    });
    assert(morphReport.length >= 6, `Expected multiple animation frames during morph, got ${morphReport.length}`);
    assert(morphReport.every((f) => f.sameNode && f.connected), 'Primary pill must remain the exact same connected DOM node (no unmount/empty frame)');
    assert(morphReport.every((f) => Math.abs(f.barH - 40) <= 1.5), 'Action bar height must stay steady at 40px throughout morph');
    assert(morphReport.every((f) => Math.abs(f.pillRight - f.barRight) <= 2.5), 'Persistent pill right edge must stay anchored throughout morph');
    const intermediateFrames = morphReport.filter(
      (f) => f.pillW < f.barW - 6 && f.pillW > f.barW - 90,
    );
    assert(intermediateFrames.length >= 1, `Expected continuous intermediate widths during morph, widths=${morphReport.map((f) => Math.round(f.pillW)).join(',')}`);

    // Joined settled state: red Leave pill + visible non-overlapping 40x40 mic & ellipsis
    const joinedGeom = await huddleCard.evaluate((card) => {
      const bar = card.querySelector('[data-huddle-action-bar="true"]');
      const pill = card.querySelector('[data-huddle-pill="true"]');
      const sec = card.querySelector('[data-huddle-secondary-controls="true"]');
      const fill = card.querySelector('[data-huddle-leave-fill="true"]');
      const [mic, opt] = [...sec.querySelectorAll('button')];
      const barRect = bar.getBoundingClientRect();
      const pillRect = pill.getBoundingClientRect();
      const micRect = mic.getBoundingClientRect();
      const optRect = opt.getBoundingClientRect();
      return {
        barLeft: barRect.left,
        barRight: barRect.right,
        barW: barRect.width,
        pillLeft: pillRect.left,
        pillRight: pillRect.right,
        pillW: pillRect.width,
        micRect: { left: micRect.left, right: micRect.right, width: micRect.width, height: micRect.height },
        optRect: { left: optRect.left, right: optRect.right, width: optRect.width, height: optRect.height },
        micOpacity: parseFloat(getComputedStyle(mic).opacity),
        optOpacity: parseFloat(getComputedStyle(opt).opacity),
        fillOpacity: parseFloat(getComputedStyle(fill).opacity),
        secVis: getComputedStyle(sec).visibility,
      };
    });
    assert(Math.abs(joinedGeom.pillLeft - (joinedGeom.barLeft + 96)) <= 2, `Joined Leave pill left offset mismatch (${joinedGeom.pillLeft - joinedGeom.barLeft})`);
    assert(Math.abs(joinedGeom.pillRight - joinedGeom.barRight) <= 2, 'Joined Leave pill right edge mismatch');
    assert(Math.abs(joinedGeom.micRect.width - 40) <= 1.5 && Math.abs(joinedGeom.optRect.width - 40) <= 1.5, 'Mic and ellipsis buttons must settle at 40px');
    assert(joinedGeom.micRect.right <= joinedGeom.optRect.left - 6, 'Mic and ellipsis buttons must not overlap');
    assert(joinedGeom.optRect.right <= joinedGeom.pillLeft - 6, 'Ellipsis button and Leave pill must not overlap');
    assert(joinedGeom.micOpacity > 0.95 && joinedGeom.optOpacity > 0.95 && joinedGeom.fillOpacity > 0.95, 'Joined controls and red Leave fill must settle to full opacity');
    assert.equal(joinedGeom.secVis, 'visible', 'Joined secondary controls must be visible');

    // Rapid mid-flight interruption (leave -> 55ms -> join -> 55ms -> leave) preserves node and settles cleanly to idle
    await primaryPill.click();
    await new Promise((r) => setTimeout(r, 55));
    await primaryPill.click();
    await new Promise((r) => setTimeout(r, 55));
    await primaryPill.click();
    await waitUntil(async () => {
      const [barBox, pillBox, secVis, fillOp] = await Promise.all([
        actionBar.boundingBox(),
        primaryPill.boundingBox(),
        secondaryWrap.evaluate((el) => getComputedStyle(el).visibility),
        leaveFill.evaluate((el) => parseFloat(getComputedStyle(el).opacity)),
      ]);
      return Boolean(
        barBox &&
          pillBox &&
          Math.abs(pillBox.width - barBox.width) <= 2 &&
          secVis === 'hidden' &&
          fillOp < 0.05,
      );
    }, 'Huddle rapid interrupted leave settles cleanly back to idle', 3500);
    const sameAfterInterrupt = await primaryPill.evaluate((el) => el === window.kleosHuddlePillRef);
    assert.equal(sameAfterInterrupt, true, 'Primary pill DOM node must persist across rapid interrupted morphs');

    // Keyboard focus persistence on Enter join -> Enter leave
    await primaryPill.focus();
    await desk.page.keyboard.press('Enter');
    await waitUntil(async () => (await huddleCard.getAttribute('data-huddle-state')) === 'joined', 'Keyboard Enter join');
    assert(
      await primaryPill.evaluate((el) => document.activeElement === el),
      'Focus must stay on persistent pill after keyboard Join',
    );
    await desk.page.keyboard.press('Enter');
    await waitUntil(async () => (await huddleCard.getAttribute('data-huddle-state')) === 'idle', 'Keyboard Enter leave');
    assert(
      await primaryPill.evaluate((el) => document.activeElement === el),
      'Focus must stay on persistent pill after keyboard Leave',
    );
  } finally {
    await desk.ctx.close();
  }

  // 2. Reduced motion & dark theme: Huddle morph is instantaneous and secondary controls become immediately inaccessible
  const rmDark = await openContext(
    browser,
    {
      viewport: { width: 1440, height: 900 },
      colorScheme: 'dark',
      reducedMotion: 'reduce',
    },
    errors,
  );
  try {
    await gotoOk(rmDark.page, '/components/huddle');
    await waitForTheme(rmDark.page, 'dark', 'Huddle dark reduced-motion theme');
    const card = rmDark.page.locator('main section[data-huddle-state]').first();
    await card.waitFor({ state: 'visible', timeout: 5000 });
    await centerInView(card);
    const pill = card.locator('[data-huddle-pill="true"]');
    const bar = card.locator('[data-huddle-action-bar="true"]');
    const sec = card.locator('[data-huddle-secondary-controls="true"]');

    await pill.click();
    await new Promise((r) => setTimeout(r, 40));
    const [barBox1, pillBox1, secVis1] = await Promise.all([
      bar.boundingBox(),
      pill.boundingBox(),
      sec.evaluate((el) => getComputedStyle(el).visibility),
    ]);
    assert(barBox1 && pillBox1 && Math.abs(pillBox1.width - (barBox1.width - 96)) <= 2, 'Reduced-motion Huddle join must settle immediately');
    assert.equal(secVis1, 'visible', 'Reduced-motion Huddle secondary controls must show immediately');

    await pill.click();
    await new Promise((r) => setTimeout(r, 40));
    const [barBox2, pillBox2, secVis2] = await Promise.all([
      bar.boundingBox(),
      pill.boundingBox(),
      sec.evaluate((el) => getComputedStyle(el).visibility),
    ]);
    assert(barBox2 && pillBox2 && Math.abs(pillBox2.width - barBox2.width) <= 2, 'Reduced-motion Huddle leave must settle immediately');
    assert.equal(secVis2, 'hidden', 'Reduced-motion Huddle secondary controls must hide immediately on leave');
  } finally {
    await rmDark.ctx.close();
  }

  console.log('PASS ASCII Footer centered KleosUI (gallery/playground/copy/no clipping), SiteFooter tagline removal, and Huddle continuous morph');
}

async function checkFourNewComponents(browser, errors) {
  const desk = await openContext(
    browser,
    { viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
    errors,
  );
  try {
    // 1. Heatmap: renders cleanly, presets + mask toggle sync live TSX code
    await gotoOk(desk.page, '/components/heatmap');
    const heatmapStage = desk.page.locator('main [data-heatmap-preset]').first();
    await heatmapStage.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await heatmapStage.getAttribute('data-heatmap-preset'), 'thermal');
    await desk.page.getByRole('button', { name: 'sepia', exact: true }).click();
    await waitUntil(
      async () => (await heatmapStage.getAttribute('data-heatmap-preset')) === 'sepia',
      'Heatmap sepia preset switch',
    );
    await desk.page.getByRole('button', { name: 'Kleos Wing', exact: true }).click();
    await desk.page.getByRole('button', { name: /show code/i }).first().click();
    const hmCode = (await desk.page.locator('#playground-usage-panel pre').textContent()) ?? '';
    assert(hmCode.includes('preset="sepia"'), 'Heatmap live TSX missing sepia preset');
    assert(hmCode.includes('WING_MASK'), 'Heatmap live TSX missing Kleos Wing mask');
    await assertNoOverflow(desk.page, 'heatmap desktop');

    // 2. Thinking Orbs: all 9 distinct states selectable, pause toggle + live TSX sync
    await gotoOk(desk.page, '/components/thinking-orbs');
    const orbStatus = desk.page.locator('main [data-thinking-state]').first();
    await orbStatus.waitFor({ state: 'visible', timeout: 5000 });
    const orbCanvasBox = await orbStatus.locator('canvas').first().boundingBox();
    assert(orbCanvasBox && orbCanvasBox.width >= 40, 'Thinking Orbs canvas visible');
    const states = [
      'working', 'searching', 'solving', 'listening', 'connecting',
      'composing', 'breathing', 'weaving', 'shaping',
    ];
    for (const st of states) {
      await desk.page.getByRole('button', { name: st, exact: true }).click();
      await waitUntil(
        async () => (await orbStatus.getAttribute('data-thinking-state')) === st,
        `Thinking Orbs state ${st}`,
      );
    }
    await desk.page.getByRole('button', { name: 'Pause', exact: true }).click();
    await waitUntil(
      async () => (await orbStatus.getAttribute('data-paused')) === 'true',
      'Thinking Orbs pause toggle',
    );
    await desk.page.getByRole('button', { name: /show code/i }).first().click();
    const orbCode = (await desk.page.locator('#playground-usage-panel pre').textContent()) ?? '';
    assert(orbCode.includes('state="shaping"'), 'Thinking Orbs live TSX missing state="shaping"');
    assert(orbCode.includes('paused'), 'Thinking Orbs live TSX missing paused prop');
    await assertNoOverflow(desk.page, 'thinking-orbs desktop');

    // 3. Voice Glow: backdrop layering below foreground, simulated default, Ocean palette, looks, processing sweep, shell switch + live TSX sync
    await gotoOk(desk.page, '/components/voice-glow');
    const vgWrap = desk.page.locator('main [data-voice-glow-look]').first();
    await vgWrap.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await vgWrap.getAttribute('data-voice-glow-palette'), 'colorful');
    assert.equal(await vgWrap.getAttribute('data-voice-glow-look'), 'glow');
    const vgLayering = await vgWrap.evaluate((el) => {
      const backdrop = el.querySelector('[data-voice-glow-layer="backdrop"]');
      const foreground = el.querySelector('[data-voice-glow-layer="foreground"]');
      const cancelBtn = el.querySelector('button[aria-label*="listening"]');
      const rect = cancelBtn?.getBoundingClientRect();
      const topEl = rect
        ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        : null;
      return {
        backdropZ: backdrop ? Number(getComputedStyle(backdrop).zIndex) || 0 : -1,
        foregroundZ: foreground ? Number(getComputedStyle(foreground).zIndex) || 0 : -1,
        cancelInteractiveTopmost: Boolean(cancelBtn && topEl && cancelBtn.contains(topEl)),
      };
    });
    assert(
      vgLayering.foregroundZ > vgLayering.backdropZ,
      `Voice Glow foreground (z=${vgLayering.foregroundZ}) must sit above glow canvas (z=${vgLayering.backdropZ})`,
    );
    assert(
      vgLayering.cancelInteractiveTopmost,
      'Voice Glow foreground Cancel button must be unobstructed above canvas',
    );
    await desk.page.getByRole('button', { name: 'ocean', exact: true }).click();
    await desk.page.getByRole('button', { name: 'dither', exact: true }).click();
    await desk.page.getByLabel('Processing sweep mode').check();
    await waitUntil(
      async () =>
        (await vgWrap.getAttribute('data-voice-glow-palette')) === 'ocean' &&
        (await vgWrap.getAttribute('data-voice-glow-look')) === 'dither' &&
        (await vgWrap.getAttribute('data-voice-glow-processing')) === 'true',
      'Voice Glow palette/look/processing update',
    );
    await desk.page.getByRole('button', { name: 'Phone', exact: true }).click();
    await desk.page.getByRole('button', { name: 'Pill', exact: true }).click();
    await desk.page.getByRole('button', { name: 'Chat', exact: true }).click();
    await desk.page.getByRole('button', { name: /show code/i }).first().click();
    const vgCode = (await desk.page.locator('#playground-usage-panel pre').textContent()) ?? '';
    assert(vgCode.includes('palette="ocean"'), 'Voice Glow live TSX missing palette="ocean"');
    assert(vgCode.includes('look="dither"'), 'Voice Glow live TSX missing look="dither"');
    assert(vgCode.includes('processing={true}'), 'Voice Glow live TSX missing processing={true}');
    await assertNoOverflow(desk.page, 'voice-glow desktop');

    // 4. Liquid Metal: 40px ring beside search input, selectable Chrome Text, Pill Button, New Badge + live TSX sync
    await gotoOk(desk.page, '/components/liquid-metal');
    const lmRing = desk.page.locator('main [data-liquid-metal-variant="ring"]').first();
    await lmRing.waitFor({ state: 'visible', timeout: 5000 });
    const ringBox = await lmRing.boundingBox();
    assert(
      ringBox && Math.abs(ringBox.width - 40) <= 2 && Math.abs(ringBox.height - 40) <= 2,
      `Liquid Metal reference send ring should be ~40x40px, got ${ringBox ? `${Math.round(ringBox.width)}x${Math.round(ringBox.height)}` : 'null'}`,
    );
    const promptInput = desk.page.getByLabel('Prompt search input');
    await promptInput.fill('Liquid chrome shader');
    await desk.page.getByRole('button', { name: 'Send search prompt' }).click();
    await desk.page.getByText(/Sent · "Liquid chrome shader"/).waitFor({ state: 'visible', timeout: 3000 });

    // Switch to Chrome Text and verify real selectable DOM text
    await desk.page.getByRole('button', { name: 'Chrome Text', exact: true }).click();
    const lmText = desk.page.locator('main [data-liquid-metal-variant="text"]').first();
    await lmText.waitFor({ state: 'visible', timeout: 3000 });
    const textSelectable = await lmText.locator('span').first().evaluate((el) => getComputedStyle(el).userSelect);
    assert.notEqual(textSelectable, 'none', 'Liquid Metal chrome text must remain user-selectable');
    assert.equal(((await lmText.textContent()) ?? '').trim(), 'KleosUI');

    await desk.page.getByRole('button', { name: 'gold', exact: true }).click();
    await desk.page.getByRole('button', { name: /show code/i }).first().click();
    const lmCode = (await desk.page.locator('#playground-usage-panel pre').textContent()) ?? '';
    assert(lmCode.includes('variant="text"'), 'Liquid Metal live TSX missing variant="text"');
    assert(lmCode.includes('tone="gold"'), 'Liquid Metal live TSX missing tone="gold"');

    // Verify Pill Button and New Badge variants render cleanly
    await desk.page.getByRole('button', { name: 'Pill Button', exact: true }).click();
    await desk.page.locator('main [data-liquid-metal-variant="fill"]').first().waitFor({ state: 'visible', timeout: 3000 });
    await desk.page.getByRole('button', { name: 'New Badge', exact: true }).click();
    await desk.page.locator('main [data-liquid-metal-variant="badge"]').first().waitFor({ state: 'visible', timeout: 3000 });
    await assertNoOverflow(desk.page, 'liquid-metal desktop');
  } finally {
    await desk.ctx.close();
  }

  // Voice Glow microphone race regression (stubbed deferred getUserMedia; never requests real mic)
  const micCtx = await openContext(
    browser,
    { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' },
    errors,
  );
  try {
    await micCtx.page.addInitScript(() => {
      const pending = [];
      let nextId = 1;
      const stoppedIds = [];
      window.kleosMicStub = {
        pendingCount: () => pending.length,
        stoppedIds: () => [...stoppedIds],
        resolveNext: () => {
          const entry = pending.shift();
          if (!entry) return false;
          const id = entry.id;
          const track = {
            kind: 'audio',
            stop() {
              stoppedIds.push(id);
            },
          };
          entry.resolve({
            getTracks: () => [track],
          });
          return id;
        },
        rejectNext: (msg = 'Permission denied') => {
          const entry = pending.shift();
          if (!entry) return false;
          entry.reject(new Error(msg));
          return entry.id;
        },
      };

      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: () =>
            new Promise((resolve, reject) => {
              pending.push({ id: nextId++, resolve, reject });
            }),
        },
      });
    });

    await gotoOk(micCtx.page, '/components/voice-glow');
    const vgStage = micCtx.page.locator('main [data-mic-status]').first();
    const vgGlow = micCtx.page.locator('main [data-voice-glow-active]').first();
    await vgStage.waitFor({ state: 'visible', timeout: 5000 });

    const liveMicBtn = micCtx.page.getByRole('button', { name: 'Live Mic', exact: true });
    const cancelBtn = micCtx.page.getByRole('button', { name: 'Cancel listening', exact: true });

    // Case A: Cancel while awaiting getUserMedia -> late stream tracks stopped immediately, no stale live state
    await liveMicBtn.click();
    await waitUntil(
      async () =>
        (await vgStage.getAttribute('data-mic-status')) === 'requesting' &&
        (await micCtx.page.evaluate(() => window.kleosMicStub.pendingCount())) === 1,
      'Voice Glow mic requesting state (cancel race)',
    );
    await cancelBtn.click();
    await waitUntil(
      async () =>
        (await vgStage.getAttribute('data-mic-status')) === 'idle' &&
        (await vgStage.getAttribute('data-voice-source')) === 'simulated' &&
        (await vgGlow.getAttribute('data-voice-glow-active')) === 'false',
      'Voice Glow cancel clears requesting state and resets source',
    );
    const idA = await micCtx.page.evaluate(() => window.kleosMicStub.resolveNext());
    await new Promise((r) => setTimeout(r, 80));
    const stoppedAfterCancel = await micCtx.page.evaluate(() => window.kleosMicStub.stoppedIds());
    assert(stoppedAfterCancel.includes(idA), `Late stream track #${idA} must be stopped immediately after cancel`);
    assert.equal(await vgStage.getAttribute('data-mic-status'), 'idle', 'Must not enter stale live mic state after cancel');
    assert.equal(await vgStage.getAttribute('data-voice-source'), 'simulated', 'Source must remain simulated after stale resolution');
    assert.equal(await vgGlow.getAttribute('data-voice-glow-active'), 'false', 'Voice Glow must remain paused after stale resolution');

    // Case B: Switch mode to Manual while awaiting getUserMedia -> stale rejection ignored cleanly
    await liveMicBtn.click();
    await waitUntil(
      async () => (await vgStage.getAttribute('data-mic-status')) === 'requesting',
      'Voice Glow mic requesting state (mode switch race)',
    );
    await micCtx.page.getByRole('button', { name: 'Manual', exact: true }).click();
    await waitUntil(
      async () =>
        (await vgStage.getAttribute('data-voice-source')) === 'manual' &&
        (await vgStage.getAttribute('data-mic-status')) === 'idle',
      'Voice Glow switch to manual invalidates pending mic request',
    );
    await micCtx.page.evaluate(() => window.kleosMicStub.rejectNext('Stale denial'));
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await vgStage.getAttribute('data-mic-status'), 'idle', 'Stale rejection must not overwrite idle status with denied');
    assert.equal(await vgStage.getAttribute('data-voice-source'), 'manual', 'Stale rejection must not overwrite manual source');
    assert.equal(await vgStage.locator('[role="status"]').count(), 0, 'Stale rejection must not display an error banner');

    // Case C: Enabling Processing sweep mode while awaiting getUserMedia stops late stream cleanly
    await liveMicBtn.click();
    await waitUntil(
      async () => (await vgStage.getAttribute('data-mic-status')) === 'requesting',
      'Voice Glow mic requesting state (processing race)',
    );
    await micCtx.page.getByLabel('Processing sweep mode').check();
    await waitUntil(
      async () =>
        (await vgGlow.getAttribute('data-voice-glow-processing')) === 'true' &&
        (await vgStage.getAttribute('data-mic-status')) === 'idle',
      'Voice Glow processing mode stops pending mic request',
    );
    const idC = await micCtx.page.evaluate(() => window.kleosMicStub.resolveNext());
    await new Promise((r) => setTimeout(r, 80));
    const stoppedAfterProc = await micCtx.page.evaluate(() => window.kleosMicStub.stoppedIds());
    assert(stoppedAfterProc.includes(idC), `Late stream track #${idC} must be stopped after enabling processing`);
    assert.equal(await vgStage.getAttribute('data-mic-status'), 'idle', 'Must not enter live mic state while processing');

    // Case D: Reset playground (unmount/remount) while awaiting getUserMedia stops late stream cleanly
    await liveMicBtn.click();
    await waitUntil(
      async () => (await vgStage.getAttribute('data-mic-status')) === 'requesting',
      'Voice Glow mic requesting state (reset unmount race)',
    );
    await micCtx.page.getByRole('button', { name: 'Reset playground', exact: true }).first().click();
    await waitUntil(
      async () => (await vgStage.getAttribute('data-mic-status')) === 'idle',
      'Voice Glow reset remounts in idle mic state',
    );
    const idD = await micCtx.page.evaluate(() => window.kleosMicStub.resolveNext());
    await new Promise((r) => setTimeout(r, 80));
    const stoppedAfterReset = await micCtx.page.evaluate(() => window.kleosMicStub.stoppedIds());
    assert(stoppedAfterReset.includes(idD), `Late stream track #${idD} must be stopped after playground reset/unmount`);
    assert.equal(await vgStage.getAttribute('data-mic-status'), 'idle', 'Must not enter stale live mic state after reset');
  } finally {
    await micCtx.ctx.close();
  }

  // Dark + reduced motion sanity for all 4 new components
  const rmDark = await openContext(
    browser,
    { viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', hasTouch: true },
    errors,
  );
  try {
    for (const slug of ['heatmap', 'thinking-orbs', 'voice-glow', 'liquid-metal']) {
      await gotoOk(rmDark.page, `/components/${slug}`);
      await assertNoOverflow(rmDark.page, `${slug} mobile dark reduced-motion`);
    }
  } finally {
    await rmDark.ctx.close();
  }

  console.log('PASS Heatmap, Thinking Orbs, Voice Glow, and Liquid Metal controls, code sync, and reduced-motion checks');
}

const errors = [];
const browser = await chromium.launch({ headless: true, ...(CHANNEL ? { channel: CHANNEL } : {}) });
try {
  await checkRegistry();
  await checkNewCollection(browser, errors);
  await checkDesktopHome(browser, errors);
  await checkTheme(browser, errors);
  await checkLiquidTogglePlaygroundCopy(browser, errors);
  await checkTiltCardColorCustomization(browser, errors);
  await checkPlaygroundRangeInputs(browser, errors);
  await checkNewComponentRegressions(browser, errors);
  await checkGoogleSansAndNewInteractiveComponents(browser, errors);
  await checkAsciiFooterSiteFooterAndHuddleMorph(browser, errors);
  await checkFourNewComponents(browser, errors);
  await checkReducedMotionAndMobile(browser, errors);
  assert.equal(errors.length, 0, `Runtime/hydration errors detected:\n${errors.join('\n')}`);
  console.log('ALL SMOKE CHECKS PASSED');
} finally { await browser.close(); }
