'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'review');
const viewports = {
  desktop: [1440, 900], mobile: [390, 844], laptop: [1280, 720], tablet: [820, 1180]
};
const mime = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
  mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  avif: 'image/avif', gif: 'image/gif', ico: 'image/x-icon', woff: 'font/woff',
  woff2: 'font/woff2', ttf: 'font/ttf', pdf: 'application/pdf', mp4: 'video/mp4',
  webmanifest: 'application/manifest+json', wasm: 'application/wasm'
};

const server = http.createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = await fs.realpath(path.join(root, name === '/' ? 'index.html' : name));
    const relative = path.relative(root, file);
    const type = mime[path.extname(file).slice(1).toLowerCase()];
    if (!type || path.isAbsolute(relative) || relative.split(path.sep).some(s => s.startsWith('.'))) {
      return res.writeHead(404).end();
    }
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': type }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

const failures = new Set();
async function attempt(label, action) {
  try {
    await action();
  } catch (error) {
    failures.add(label + ' — ' + error.message.split('\n')[0]);
  }
}

async function review(browser, origin, name, width, height) {
  const touch = name === 'tablet' || name === 'mobile';
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 1, isMobile: touch,
    hasTouch: touch, locale: 'zh-CN', serviceWorkers: 'block', acceptDownloads: false
  });
  try {
    // Only serve the checked-out site. Simulate empty external responses locally.
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    const check = (what, action) => attempt(name + ' ' + what, action);
    const capture = (suffix = '', fullPage = false) => check('capture ' + suffix, () =>
      page.screenshot({
        path: path.join(output, name + suffix + '.jpg'), fullPage,
        type: 'jpeg', quality: 88, timeout: 20000
      }));
    page.on('pageerror', error => failures.add(name + ' script error: ' + error.message));
    page.on('console', msg => {
      if (msg.type() === 'error') failures.add(name + ' console.error: ' + msg.text().slice(0, 250));
    });
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin === origin && response.status() >= 400) {
        failures.add(name + ' HTTP ' + response.status() + ' ' + url.pathname);
      }
    });

    await check('load', () => page.goto(origin, { waitUntil: 'load', timeout: 20000 }));
    await check('fonts', () => page.waitForFunction(() => document.fonts.status === 'loaded'));
    await page.waitForTimeout(1800);
    await capture();
    const measure = () => page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
    }));
    const initial = await measure();
    if (name === 'desktop' || name === 'mobile') {
      // Traverse once so lazy images and section reveals are present in full-page captures.
      await check('lazy sections', () => page.evaluate(async () => {
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.75) {
          scrollTo({ top: y, behavior: 'instant' });
          await pause(130);
        }
        scrollTo({ top: 0, behavior: 'instant' });
      }));
      await page.waitForTimeout(950);
      await capture('-full', true);
    }
    await check('horizontal overflow', async () => {
      for (const { viewport, content } of [initial, await measure()]) {
        assert.equal(viewport, width, 'Unexpected layout viewport ' + viewport);
        assert.ok(content <= viewport, 'Page width ' + content + ' exceeds ' + viewport);
      }
    });

    async function click(selector) {
      const control = page.locator(selector).first();
      await control.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(400);
      await control.click();
    }
    if (name==='desktop'||name==='mobile'){
      await check('featured slider',async()=>{
        await page.locator('.stage').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.waitForTimeout(580);
        await capture('-featured');
        await page.locator('#forward').click();
        await page.waitForFunction(()=>document.querySelector('.feature-current h2').textContent==='灵语桥');
        await page.locator('#back').click();
        await page.waitForFunction(()=>document.querySelector('.feature-current h2').textContent==='星跃远征');
      });
    }
    async function inspectDialog(selector, suffix, save) {
      await check('open ' + suffix, () => click(selector));
      await page.waitForTimeout(800);
      if (save) await capture('-' + suffix);
      await check(suffix + ' visible', () => page.waitForSelector('dialog[open]', { state: 'visible' }));
      await check(suffix + ' Escape', async () => {
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog[open]', { state: 'detached' });
      });
    }
    if (name === 'desktop' || name === 'mobile') {
      await inspectDialog('#projects [data-project="starhop-expedition"]', 'project', name === 'mobile');
      await inspectDialog('#honors [data-proof="craic"]', 'award', name === 'desktop');
    }
    if (name==='desktop'||name==='mobile') {
      await check('patent records and related project',async()=>{
        await click('#honors [data-proof="patent"]');
        await page.waitForTimeout(350);
        await capture('-patent');
        const media=page.locator('dialog .media img');
        for(const [i,doc] of ['patent','published','exam'].entries()){
          await page.locator('#detail [data-media="'+i+'"]').click();
          assert.equal(await media.getAttribute('src'),'assets/proof/'+doc+'.webp');
          await media.evaluate(x=>x.decode());
        }
        await page.locator('#detail [data-project="qiaohang"]').click();
        for(const doc of ['route','cloud']){
          await page.locator('#detail [data-proof="'+doc+'"]').click();
          assert.equal(await media.getAttribute('src'),'assets/proof/'+doc+'.webp');
          await media.evaluate(x=>x.decode());
          await page.locator('#detail .media').click();
          await page.locator('#zoom [data-scale="1"]').click();
          await page.waitForFunction(()=>document.querySelector('#fit').textContent.includes('%'));
          await page.locator('#exitzoom').click();
          await page.locator('#detail [data-project="qiaohang"]').click();
        }
        await page.keyboard.press('Escape');
      });
      await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
      await check('portfolio and filtering',async()=>{
        await click('#showmore button');
        assert.equal(await page.locator('#portfolio .project').count(),16);
        await page.evaluate(async()=>{
          for(const im of document.querySelectorAll('#portfolio img,#honors img')){im.loading='eager';await im.decode()}
        });
        await page.fill('#search','STM32');
        assert.equal(await page.locator('#portfolio .project').count(),2);
        await page.fill('#search','');
        await click('#categories [data-type="游戏"]');
        assert.equal(await page.locator('#portfolio .project').count(),6);
        await click('#honorfilter button:nth-child(3)');
        assert.equal(await page.locator('.honor').count(),3);
        await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
        await page.locator('#theme').click();
        assert.ok(await page.locator('body.light').count());
        await page.waitForTimeout(1250);
        await capture('-day');
      });
    }
    await check('switch scene', async () => {
      await click('button[data-scene="1"]');
      await page.waitForFunction(() => document.body.dataset.scene === '1');
    });
    if (name==='desktop'||name==='mobile'){
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.waitForTimeout(1250);
      await capture('-sunset');
    }
  } finally {
    await context.close();
  }
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  await new Promise((resolve, reject) => {
    server.once('error', reject).listen(0, '127.0.0.1', resolve);
  });
  let browser;
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
    for (const [name, size] of Object.entries(viewports)) {
      await attempt(name, () => review(browser, origin, name, ...size));
    }
    if (failures.size) {
      console.error([...failures].join('\n'));
      process.exitCode = 1;
    } else {
      console.log('All four viewports and dialog checks passed.');
    }
  } finally {
    server.close();
    await browser?.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

