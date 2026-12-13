import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, stat, mkdtemp, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {acceptInquiry} from '../inquiries.mjs';

test('the home page explains the service, offers the request form and links to no product', async () => {
  const pages = ['index.html', 'privacy/index.html', 'terms/index.html', 'received/index.html', '404.html'];
  for (const page of pages) {
    const html = await readFile('dist/' + page, 'utf8');
    for (const product of ['/arrival-slip', '/caption-desk', '/federal-desk', '/outcome-prompt', 'pikki.synthworx.com', '/culture-register', '/audience-cut', '/feedback']) {
      assert.doesNotMatch(html, new RegExp('href="[^"]*' + product.replace(/[.\/]/g, '\\$&')), page + ' links to ' + product);
    }
  }
  const home = await readFile('dist/index.html', 'utf8');
  for (const term of ['Where’s the lead?', 'How it works', '$149', '$299', 'id="pricing"', 'id="case"', 'name="site"', 'action="/requests"', 'name="problem"', 'name="business"', 'name="email"', 'href="/#request"']) {
    assert.ok(home.includes(term), term);
  }
  assert.doesNotMatch(home, /product index|offhours/i);
  assert.doesNotMatch(await readFile('dist/robots.txt', 'utf8'), /offhours/i);
  assert.match(home, /<link rel="canonical" href="https:\/\/synthworx\.com\/"\s*\/?>/);
});

test('business requests are stored durably, rejected when invalid and emailed with every field', async t => {
  const { acceptRequest } = await import('../requests.mjs');
  const { notificationFor } = await import('../notification.mjs');
  const dir = await mkdtemp(path.join(tmpdir(), 'business-request-'));
  process.env.REQUEST_DIR = dir;
  let notified = 0;
  const server = http.createServer((req, res) => acceptRequest(req, res, () => notified++));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(async () => { delete process.env.REQUEST_DIR; await new Promise(r => server.close(r)); await rm(dir, { recursive: true, force: true }); });
  const url = 'http://127.0.0.1:' + server.address().port + '/requests';
  const send = (params, extra = {}) => fetch(url, { method: 'POST', redirect: 'manual', headers: { Accept: 'application/json', ...extra }, body: new URLSearchParams(params) });
  const data = { name: 'QA', email: 'qa@example.org', business: 'Example Bakery', site: '', problem: 'Orders from the website reach us a day late.' };
  assert.equal((await send({ ...data, email: 'wrong' })).status, 422);
  assert.equal((await send({ ...data, problem: ' ' })).status, 422);
  assert.equal((await send({ ...data, business: '' })).status, 422);
  assert.equal((await send({ ...data, problem: 'x'.repeat(4001) })).status, 422);
  assert.equal((await send(data, { Origin: 'https://unrelated.example' })).status, 403);
  assert.deepEqual(await readdir(dir), []);
  assert.equal(notified, 0);
  assert.equal((await send(data)).status, 201);
  const files = await readdir(dir);
  assert.equal(files.length, 1);
  const record = JSON.parse(await readFile(path.join(dir, files[0])));
  assert.equal(record.possibleSpam, undefined);
  assert.equal(record.type, 'request');
  assert.equal(record.problem, data.problem);
  assert.equal(record.notification.status, 'pending');
  assert.equal(notified, 1);
  assert.equal((await send(data, { Accept: 'text/html' })).headers.get('location'), '/received');
  const mail = notificationFor(record);
  assert.match(mail.subject, /^New request from Example Bakery/);
  // A filled hidden field (a bot, or browser autofill) is kept and flagged, never dropped.
  const before = new Set(await readdir(dir));
  assert.equal((await send({ ...data, website: 'autofilled.example' })).status, 201);
  const trapped = (await readdir(dir)).filter(file => !before.has(file));
  assert.equal(trapped.length, 1);
  const flagged = JSON.parse(await readFile(path.join(dir, trapped[0])));
  assert.equal(flagged.possibleSpam, true);
  assert.equal(notified, 3);
  assert.match(notificationFor(flagged).subject, /^Possible spam: New request from Example Bakery/);
  for (const value of [data.name, data.email, data.business, data.problem, record.id]) assert.ok(mail.content.includes(value), value);
});

test('release brief, contact form, artwork and supporting pages are available', async()=>{
 const home=await readFile('dist/audience-cut/index.html','utf8');
 for(const term of ['Audience Cut','Lights Out','It Comes at Night','id="it-comes-at-night"','href="#it-comes-at-night"','1 hour 20 minutes','$1,500','/inquiries','03:04','name="decision"']) assert.ok(home.includes(term),term);
 for(const p of ['art/hero.webp','art/lights-out-poster.jpg','art/it-comes-at-night-poster.jpg','privacy/index.html','terms/index.html','thanks/index.html','.well-known/security.txt','sitemap-index.xml']) assert.ok((await stat('dist/'+p)).size);
 assert.doesNotMatch(home,/Audience Cut 11|automation sprint/i);
});
test('form stores valid inquiries durably and rejects invalid entries', async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'audience-form-'));process.env.INQUIRY_DIR=dir;
 const server=http.createServer(acceptInquiry);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{delete process.env.INQUIRY_DIR;await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})});
 const url='http://127.0.0.1:'+server.address().port+'/inquiries';
 const send=(params,extra={})=>fetch(url,{method:'POST',redirect:'manual',headers:{Accept:'application/json',...extra},body:new URLSearchParams(params)});
 const data={name:'QA',email:'qa@example.org',film:'Test feature',decision:'Choose a trailer.'};
 assert.equal((await send({...data,email:'wrong'})).status,422);
 assert.equal((await send(data,{Origin:'https://unrelated.example'})).status,403);
 assert.equal((await send({...data,website:'bot'})).status,201);
 assert.deepEqual(await readdir(dir),[]);
 assert.equal((await send(data)).status,201);
 const files=await readdir(dir);
 assert.equal(files.length,1);
 assert.equal(JSON.parse(await readFile(path.join(dir,files[0]))).decision,data.decision);
 assert.equal((await send(data,{Accept:'text/html'})).headers.get('location'),'/thanks');
});

test('queued mail survives a failure and restart and each successful notification is retired', async t => {
  const { notificationWorker, saveInquiry } = await import('../notification.mjs');
  const directory = await mkdtemp(path.join(tmpdir(), 'audience-mail-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await saveInquiry(directory, { id: 'old-inquiry' });
  await saveInquiry(directory, { id: 'new-inquiry', notification: { status: 'pending' } });
  const pendingFile = path.join(directory, 'new-inquiry.json');
  const failed = notificationWorker(directory, async () => { throw new Error('Offline'); });
  await failed();
  const pending = JSON.parse(await readFile(pendingFile));
  assert.equal(pending.notification.attempts, 1);
  assert.ok(pending.notification.retryAfter > Date.now());
  const sent = [];
  const restarted = notificationWorker(directory, async record => sent.push(record.id));
  await restarted();
  assert.deepEqual(sent, []);
  pending.notification.retryAfter = 0;
  await saveInquiry(directory, pending);
  await Promise.all([restarted(), restarted()]);
  await restarted();
  assert.deepEqual(sent, ['new-inquiry']);
  assert.equal(JSON.parse(await readFile(pendingFile)).notification.status, 'sent');
});
