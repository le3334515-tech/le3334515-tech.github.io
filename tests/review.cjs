'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'review');
const nominationFile='assets/proof/top-player.png';
async function verifyNominationDownload(page) {
  const control=page.locator('#detail a[download]');
  const [download]=await Promise.all([page.waitForEvent('download'),control.click()]);
  assert.equal(download.suggestedFilename(),'创意与灵感奖-拯救梵高单人版-李逸枫.png');
  const bytes=await fs.readFile(await download.path());
  assert.ok(bytes.equals(await fs.readFile(path.join(root,nominationFile))));
  assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),'9fd2fa660cad7873ceee615b9f4aa52dc326235f3993e177a390e978f74d7a4b');
  await download.delete();
}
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
    failures.add(label + ' — ' + error.message.split('\n').slice(0,7).join(' ').slice(0,420));
  }
}

async function review(browser, origin, name, width, height) {
  const touch = name === 'tablet' || name === 'mobile';
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 1, isMobile: touch,
    hasTouch: touch, locale: 'zh-CN', serviceWorkers: 'block', acceptDownloads: true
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
    await check('identity and landing content', async () => {
      assert.equal(page.url(),origin+'/');
      assert.ok((await page.title()).includes('李逸枫'));
      assert.equal(await page.locator('main h1').innerText(),'李逸枫');
      assert.equal(await page.locator('main section').count(),6);
      assert.equal(await page.locator('vite-error-overlay, nextjs-portal').count(),0);
    });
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
    await check('one canonical card and demo per featured app',async()=>{
      for(const [id,title,img,deploy] of [
        ['lingyu-bridge-bayhack','灵语桥','lingyu','lingyu-bridge'],
        ['xuyu-chuanxin','续语传心','xuyu','xuyu-chuanxin']
      ]){
        const card=page.locator('#portfolio [data-project="'+id+'"]');
        const expected='assets/projects/'+img+'.webp';
        const url='https://le3334515-tech.github.io/'+deploy+'/';
        await click('.slide-tabs button:has-text("'+title+'")');
        const slide=page.locator('#slides .feature-current');
        // Wait for the newly selected slide's visibility transition before reading rendered text.
        await page.waitForFunction(title=>{
          const node=document.querySelector('#slides .feature-current h2');
          return node?.innerText===title && getComputedStyle(node).visibility==='visible';
        },title);
        assert.equal(await slide.locator('h2').innerText(),title);
        assert.equal(await slide.locator('.feature-img img').getAttribute('src'),expected);
        assert.equal(await card.locator('img').getAttribute('src'),expected);
        assert.equal(await slide.locator('.cta a').getAttribute('href'),url);
        await slide.locator('.feature-img img').evaluate(img=>img.decode());
        await page.locator('.stage').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.waitForTimeout(800);
        await capture('-formal-'+img);
        await slide.locator('.feature-img').click();
        assert.equal(await page.locator('#detailtitle').innerText(),title);
        assert.equal(await page.locator('#detail .media img').getAttribute('src'),expected);
        assert.deepEqual(await page.locator('#detail .cta a').evaluateAll(as=>as.map(a=>a.href)),
          [url,'https://github.com/le3334515-tech/'+id]);
        await page.locator('#close').click();
      }
      await page.locator('.slide-tabs button').first().click();
    });
    await check('Douyin metrics and text-only presentation',async()=>{
      const section=page.locator('#douyin');
      assert.equal(await section.locator('img,video').count(),0);
      assert.equal(await section.locator('ol li').count(),3);
      assert.deepEqual(await section.locator('ol strong').allTextContents(),['41.7 万','38.5 万','4.0 万']);
      assert.deepEqual(await section.locator('summary b').allTextContents(),['1.2 万','1.3 万','982']);
      assert.ok((await section.locator('.photo-stat').innerText()).includes('1.6 万播放'));
      const content=await section.innerText();
      for(const value of ['58527432770','52','2,767','2.8','累计获赞'])assert.ok(content.includes(value));
      assert.equal(await page.locator('nav a[href="#douyin"]').count(),1);
      await section.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(450);
      await capture('-douyin');
      for (const [i,items] of [['651','7,158','1,459'],['741','1.1 万','2,649'],['107','599','152']].entries()){
        const record=section.locator('details').nth(i);
        await record.locator('summary').click();
        assert.ok(await record.locator('.creator-detail').isVisible());
        assert.deepEqual(await record.locator('.creator-detail b').allTextContents(),items);
      }
      await section.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(350);
      await capture('-douyin-details');
      for(const row of await section.locator('details summary').all())await row.click();
      await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text},configurable:true})});
      await page.locator('#copy-douyin').click();
      assert.equal(await page.evaluate(()=>window.copied),'58527432770');
      await page.evaluate(()=>{delete navigator.clipboard});
    });
    await check('Top Player nomination and solo project',async()=>{
      const row=page.locator('#awards [data-proof="top-player"]');
      assert.ok((await row.innerText()).includes('全国仅 100 人入围线下赛'));
      assert.ok((await row.innerText()).includes('创意与灵感奖提名'));
      assert.equal(await row.locator('img').getAttribute('src'),nominationFile);
      await click('#douyin [data-proof="top-player"]');
      const img=page.locator('#detail .media img');
      await img.evaluate(el=>el.decode());
      assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight,getComputedStyle(el).objectFit]),[2548,1464,'contain']);
      assert.equal(await img.getAttribute('src'),nominationFile);
      assert.equal(await page.locator('#detail .result').innerText(),'创意与灵感奖提名');
      assert.ok((await page.locator('#detail .info').innerText()).includes('李逸枫、吴杰涛'));
      await page.waitForTimeout(350);
      await capture('-top-player');
      await page.locator('#detail .media').click();
      await page.waitForFunction(()=>document.querySelector('#zoomimg img')?.style.width);
      assert.ok(await page.locator('#zoomimg').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
      assert.equal(await page.locator('#zoomimg img').evaluate(im=>im.currentSrc),new URL(nominationFile,origin).href);
      await page.waitForTimeout(300);
      await capture('-top-player-full');
      await page.locator('#exitzoom').click();
      await verifyNominationDownload(page);
      await page.locator('#detail [data-project="vangogh-solo"]').click();
      assert.equal(await page.locator('#detailtitle').innerText(),'拯救梵高 · 单人版');
      assert.equal(await page.locator('#detail .cta a').first().getAttribute('href'),'https://le3334515-tech.github.io/vangogh-solo/');
      await img.evaluate(el=>el.decode());
      await capture('-vangogh-solo');
      await page.locator('#detail [data-proof="top-player"]').click();
      assert.equal(await img.getAttribute('src'),nominationFile);
      await page.keyboard.press('Escape');
      await page.locator('#honorfilter button').nth(1).click();
      await row.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(420);
      await capture('-competitions');
      await row.click();
      assert.equal(await page.locator('#detailtitle').innerText(),'抖音「头号玩家」');
      await page.keyboard.press('Escape');
      await page.locator('#honorfilter button').first().click();
    });
    await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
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
    if(name==='desktop'||name==='mobile'){
      await check('original equipment photos',async()=>{
        for(const [id,pic,w,h] of [
          ['qiaohang','drone-outdoor.jpg',640,479],
          ['open-elbow-exoskeleton','exoskeleton-lab.jpg',1080,1919]
        ]) {
          const selector='#portfolio [data-project="'+id+'"]';
          const path='assets/projects/'+pic;
          const photo=page.locator(selector+' img');
          await photo.evaluate(async im=>{im.loading='eager';await im.decode()});
          assert.equal(await photo.getAttribute('src'),path);
          assert.deepEqual(await photo.evaluate(el=>[el.naturalWidth,el.naturalHeight,getComputedStyle(el).objectFit]),[w,h,'contain']);
          if(id==='qiaohang'){
            const slide=page.locator('.feature-img[data-project="qiaohang"] img');
            assert.equal(await slide.getAttribute('src'),path);
            assert.equal(await slide.evaluate(el=>getComputedStyle(el).objectFit),'contain');
          }
          await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
          await page.waitForTimeout(500);
          await capture('-'+id+'-card');
          await page.locator(selector).click();
          await page.locator('#detail .media img').evaluate(el=>el.decode());
          assert.equal(await page.locator('#detail .media img').getAttribute('src'),path);
          await page.waitForTimeout(300);
          if(id==='open-elbow-exoskeleton'){
            assert.equal(await page.locator('#detailtitle').innerText(),'智愈方舟 · 双臂康复外骨骼');
            const info=await page.locator('#detail .info').innerText();
            for(const key of ['左手','右手跟随','训练模式','双臂外骨骼源码'])assert.ok(info.includes(key));
            assert.ok(await page.locator('#detail').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
          }
          await capture('-'+id);
          await page.locator('#detail .media').click();
          await page.waitForFunction(()=>document.querySelector('#zoomimg img')?.style.width);
          assert.ok(await page.locator('#zoomimg').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
          // An existing img.src is a resolved URL. Compare the full URLs for both source types.
          const zoom=page.locator('#zoomimg img');
          const zoomPath=id==='qiaohang'?'assets/projects/drone-field.webp':path;
          assert.equal(await zoom.evaluate(im=>im.currentSrc),new URL(zoomPath,origin).href);
          assert.deepEqual(await zoom.evaluate(im=>[im.naturalWidth,im.naturalHeight]),id==='qiaohang'?[1450,1086]:[w,h]);
          await page.waitForTimeout(280);
          await capture('-'+id+'-zoom');
          await page.locator('#exitzoom').click();
          if(id!=='qiaohang'){
            await page.locator('#detail [data-proof="challenge"]').click();
            assert.equal(await page.locator('#detail .media img').getAttribute('src'),'assets/proof/challenge.webp');
            await page.locator('#detail .media img').evaluate(el=>el.decode());
            assert.ok((await page.locator('#detail .result').innerText()).includes('省级铜奖'));
          }
          await page.keyboard.press('Escape');
        }
      });
      await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
    }
    if(name==='desktop'||name==='mobile'){
      // No real sharing codes are ever used by the cloud runner.
      const crypto=require('node:crypto');
      const fixtures=new Map();
      for (const id of ['patent','published','exam','route','cloud']){
        const key=crypto.randomBytes(16),iv=crypto.randomBytes(12);
        const bytes=Buffer.from('Local test document '+id);
        const cipher=crypto.createCipheriv('aes-128-gcm',key,iv);
        cipher.setAAD(Buffer.from('portfolio/original/'+id));
        const data=Buffer.concat([iv,cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);
        fixtures.set(id,{key:key.toString('base64url'),bytes});
        await context.route('**/assets/originals/'+id+'.bin',r=>r.fulfill({contentType:'application/octet-stream',body:data}));
      }
      async function expectDownload(selector,expected,ext){
        const [d]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
        assert.ok(d.suggestedFilename().endsWith(ext),d.suggestedFilename());
        assert.ok((await fs.readFile(await d.path())).equals(expected),'Different download '+selector);
        await d.delete();
      }
      async function checkCurrent(id){
        const image=page.locator('#detail .media img');
        await image.evaluate(el=>el.decode());
        assert.equal(await image.getAttribute('src'),'assets/proof/'+id+'.webp');
        assert.ok(await image.evaluate(el=>el.naturalHeight>el.naturalWidth&&getComputedStyle(el).objectFit==='contain'));
        assert.ok(await page.locator('#detail').evaluate(el=>el.scrollWidth<=el.clientWidth));
        const button=page.locator('#detail [data-original]');
        assert.equal(await button.getAttribute('data-original'),id);
        const publicPath='assets/proof/'+id+'.pdf';
        assert.equal(await page.locator('#detail [data-public]').getAttribute('href'),publicPath);
        await expectDownload('#detail [data-public]',await fs.readFile(path.join(root,publicPath)),'.pdf');
        await button.click();
        assert.equal(await page.locator('#public-download').getAttribute('href'),publicPath);
        if(id==='route'){
          await page.waitForTimeout(300);
          await capture('-access');
          await page.fill('#file-code',fixtures.get('cloud').key);
          await page.click('#unlock');
          await page.waitForFunction(()=>document.querySelector('#access-status').textContent.includes('不匹配'));
        }
        await page.fill('#file-code',fixtures.get(id).key);
        await expectDownload('#unlock',fixtures.get(id).bytes,['cloud','route'].includes(id)?'.docx':'.pdf');
        await page.waitForSelector('#access[open]',{state:'detached'});
        await page.waitForFunction(()=>!document.querySelector('#file-code').value);
      }
      await check('degree and uncropped recognition list',async()=>{
        assert.ok((await page.locator('.school').innerText()).includes('2029 届本科生'));
        assert.ok(await page.locator('.school').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        assert.equal(await page.locator('.honor img').count(),12);
        await page.locator('#honors [data-proof="route"]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        assert.ok(await page.locator('.honor img').evaluateAll(ims=>ims.every(im=>getComputedStyle(im).objectFit==='contain')));
        await page.waitForTimeout(550);
        await capture('-honors');
      });
      await check('patent records and downloads',async()=>{
        await click('#honors [data-proof="patent"]');
        await page.locator('#detail .media img').evaluate(el=>el.decode());
        await page.waitForTimeout(350);
        await capture('-patent');
        for(const [i,doc] of ['patent','published','exam'].entries()){
          await page.locator('#detail [data-media="'+i+'"]').click();
          await checkCurrent(doc);
        }
        await page.locator('#detail [data-project="qiaohang"]').click();
        for(const doc of ['route','cloud']){
          await page.locator('#detail [data-proof="'+doc+'"]').click();
          await page.locator('#detail img').evaluate(el=>el.decode());
          await page.waitForTimeout(300);
          await capture('-'+doc);
          await checkCurrent(doc);
          await page.locator('#detail .media').click();
          await page.waitForFunction(()=>document.querySelector('#zoomimg img')?.style.width);
          await page.waitForTimeout(290);
          assert.ok(await page.locator('#zoomimg').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
          if(doc==='route')await capture('-fullpage');
          await page.locator('#zoom [data-scale="1"]').click();
          await page.waitForFunction(()=>document.querySelector('#fit').textContent.includes('%'));
          await page.locator('#exitzoom').click();
          await page.locator('#detail [data-project="qiaohang"]').click();
        }
        await page.keyboard.press('Escape');
      });
      await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
      await check('modeling and BayHack',async()=>{
        await click('#honors [data-proof="modeling"]');
        await expectDownload('#detail [data-original]',await fs.readFile(path.join(root,'assets/proof/modeling.pdf')),'.pdf');
        await page.keyboard.press('Escape');
        await click('#honors [data-proof="bayhack"]');
        await page.locator('#detail .media img').evaluate(el=>el.decode());
        assert.deepEqual(await page.locator('#detail .media img').evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1302,750]);
        await page.waitForTimeout(400);
        await capture('-bayhack');
        await page.keyboard.press('Escape');
      });
      await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
      await check('direct original link',async()=>{
        await page.evaluate(code=>location.hash='doc=published&code='+code,fixtures.get('published').key);
        await page.waitForSelector('#detail[open] [data-original="published"]');
        assert.ok(!page.url().includes('code='));
        await expectDownload('#detail [data-original]',fixtures.get('published').bytes,'.pdf');
        await page.keyboard.press('Escape');
      });
      await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.close()));
      await check('portfolio and filtering',async()=>{
        await click('#showmore button');
        assert.equal(await page.locator('#portfolio .project').count(),14);
        assert.ok((await page.locator('#portfolio [data-project="vangogh-solo"]').innerText()).includes('创意与灵感奖提名'));
        assert.equal(await page.locator('#portfolio [data-project="vangogh-duo"] .project-tag').count(),0);
        await page.evaluate(async()=>{
          for(const im of document.querySelectorAll('#portfolio img,#honors img')){im.loading='eager';await im.decode()}
        });
        assert.equal(await page.locator('#portfolio [data-project="lingyu-bridge"],#portfolio [data-project="xuyu-voice"]').count(),0);
        for(const title of ['灵语桥','续语传心']){
          await page.fill('#search',title);
          assert.equal(await page.locator('#portfolio .project').count(),1);
        }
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
    await check('direct link to creator statistics',async()=>{
      const jump=origin+'/#douyin';
      // Test a fresh visit from the QR / PDF separately from an in-page jump and reload.
      const verifyAnchor=async(label)=>{
        await page.waitForTimeout(650);
        const state=await page.evaluate(()=>({
          top:document.querySelector('#creator-title').getBoundingClientRect().top,
          current:document.querySelector('nav [aria-current]')?.hash,
          hash:location.hash,y:scrollY
        }));
        assert.ok(state.top>60&&state.top<height-35&&state.current==='#douyin',label+' '+JSON.stringify(state));
      };
      await page.goto('about:blank');
      await page.goto(jump,{waitUntil:'load',timeout:20000});
      await capture('-douyin-link');
      await verifyAnchor('direct link');
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.reload({waitUntil:'load',timeout:20000});
      await verifyAnchor('reload');
      await page.evaluate(()=>{location.hash='home'});
      await page.waitForFunction(()=>scrollY<3);
      if(!await page.locator('#nav').isVisible())await page.locator('#menu').click();
      await page.locator('#nav a[href="#douyin"]').click();
      await page.waitForFunction(()=>document.querySelector('#nav a[href="#douyin"]').getAttribute('aria-current')==='location');
      await verifyAnchor('navigation');
      await capture('-douyin-nav');
    });
    await check('direct link to Top Player nomination',async()=>{
      await page.goto('about:blank');
      await page.goto(origin+'/#honor=top-player',{waitUntil:'load',timeout:20000});
      await page.locator('#detail[open] .media img').evaluate(im=>im.decode());
      assert.equal(await page.locator('#detail .media img').getAttribute('src'),nominationFile);
      await page.locator('#close').click();
      await page.waitForFunction(()=>location.hash==='#honors');
      await page.waitForTimeout(380);
      assert.ok(await page.locator('#awards [data-proof="top-player"]').evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return rect.top>60&&rect.bottom<innerHeight;
      }));
    });
  } finally {
    await context.close();
  }
}

async function offlineTest(browser) {
  const {execFileSync}=require('node:child_process');
  const {pathToFileURL}=require('node:url');
  const temporary=await fs.mkdtemp(path.join(require('node:os').tmpdir(),'portfolio-'));
  const file=path.join(temporary,'offline.html');
  const context=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:390,height:844},locale:'zh-CN'});
  try {
    execFileSync('python3',[path.join(root,'tools','offline.py'),file],{cwd:root,timeout:30000});
    const page=await context.newPage();
    page.setDefaultTimeout(7000);
    page.on('pageerror',error=>failures.add('offline '+error.message.slice(0,200)));
    page.on('request',request=>{
      if(request.url().startsWith('http')) failures.add('offline requested a network asset');
    });
    await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:25000});
    assert.equal(await page.locator('#name').innerText(),'李逸枫');
    await page.locator('#douyin summary').nth(1).click();
    assert.ok((await page.locator('#douyin details[open]').innerText()).includes('2,649'));
    await page.locator('#showmore button').click();
    assert.equal(await page.locator('.project').count(),14);
    for(const [id,img] of [['lingyu-bridge-bayhack','lingyu'],['xuyu-chuanxin','xuyu']]){
      const same=await page.evaluate(id=>{
        const cover=sel=>document.querySelector(sel+' [data-project="'+id+'"] img')?.src;
        return cover('#portfolio')?.startsWith('data:image/')&&cover('#portfolio')===cover('#slides');
      },id);
      assert.ok(same,'offline canonical cover '+img);
    }
    await page.evaluate(async()=>{
      for(const img of document.querySelectorAll('img')){
        img.loading='eager';
        await img.decode();
        if(!img.src.startsWith('data:image/'))throw Error('Image not packaged');
      }
    });
    await page.locator('#portfolio [data-project="qiaohang"]').click();
    await page.locator('#detail .media img').evaluate(el=>el.decode());
    assert.equal(await page.locator('#detail .media img').evaluate(im=>im.naturalWidth),640);
    await page.locator('#detail [data-proof="route"]').click();
    await page.locator('#detail .media img').evaluate(el=>el.decode());
    const [pdf]=await Promise.all([page.waitForEvent('download'),page.locator('#detail [data-public]').click()]);
    assert.ok((await fs.readFile(await pdf.path())).equals(await fs.readFile(path.join(root,'assets/proof/route.pdf'))));
    const bundled=await page.evaluate(async()=>{
      const resp=await fetch(window.portfolioAssets['assets/originals/route.bin']);
      return (await resp.arrayBuffer()).byteLength;
    });
    assert.equal(bundled,(await fs.stat(path.join(root,'assets/originals/route.bin'))).size);
    await page.keyboard.press('Escape');
    const [resume]=await Promise.all([page.waitForEvent('download'),page.locator('#home a[download]').click()]);
    assert.ok((await fs.readFile(await resume.path())).equals(await fs.readFile(path.join(root,'assets/LI-Yifeng.pdf'))));
    await page.locator('#awards [data-proof="top-player"]').click();
    await page.locator('#detail .media img').evaluate(im=>im.decode());
    assert.ok(await page.locator('#detail .media img').evaluate(im=>im.src.startsWith('data:image/png;base64,')));
    await verifyNominationDownload(page);
    console.log('Offline file passed, including inline photos, interactions, downloads, and no network requests.');
  }finally{
    await context.close();
    await fs.rm(file,{force:true});
    await fs.rmdir(temporary);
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
    await attempt('offline',()=>offlineTest(browser));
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

