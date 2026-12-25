import test from 'node:test';
import assert from 'node:assert/strict';
import { newsletter } from './index.js';

const env = { NEWSLETTER_ADMIN_TOKEN: 'a'.repeat(40), UNSUBSCRIBE_SECRET: 'b'.repeat(40), GMAIL_USER: 'sender', GMAIL_PASSWORD: 'stub' };
const blog = { title: '<hello>', url: 'https://blog.romeiro.dev/blogs/test' };
function setup(failures = 0) {
  const messages = [], removed = [], added = [];
  const router = newsletter(async () => ({
    list: async () => ['first', 'second', 'FIRST'].map(id => ({ id, created: 'now', email: id + '@example.com' })),
    remove: async (...args) => { removed.push(args); return true; },
    add: async email => added.push(email),
  }), () => ({ sendMail: async message => {
    if (failures-- > 0) throw new Error('delivery failed');
    messages.push(message);
  } }));
  const post = (path, body, token, bindings = env) => router.request('/' + path, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
  }, bindings);
  return { post, messages, removed, added };
}
test('mail fails closed and rejects offsite links', async () => {
  const { post, messages } = setup();
  for (const token of [undefined, 'wrong']) assert.equal((await post('mail-blog-update', { blog }, token)).status, 401);
  assert.equal((await post('mail-blog-update', { blog }, env.NEWSLETTER_ADMIN_TOKEN, {})).status, 503);
  assert.equal((await post('mail-blog-update', { blog: { ...blog, url: 'https://example.com' } }, env.NEWSLETTER_ADMIN_TOKEN)).status, 400);
  assert.equal(messages.length, 0);
});
test('server chooses recipients, escapes HTML and binds unsubscribe to the original subscription', async () => {
  const { post, messages, removed } = setup();
  const res = await post('mail-blog-update', { blog, emails: ['other@example.com'] }, env.NEWSLETTER_ADMIN_TOKEN);
  assert.deepEqual(await res.json(), { sent: 2, failed: 0 });
  assert.deepEqual(messages.map(m => m.to), ['first@example.com', 'second@example.com']);
  assert.match(messages[0].html, /&lt;hello&gt;/);
  const token = messages[0].text.split('#')[1];
  await post('unsubscribe', { email: messages[0].to });
  await post('unsubscribe', { token: token + 'x' });
  assert.equal(removed.length, 0);
  await post('unsubscribe', { token });
  assert.deepEqual(removed, [['first', 'now'], ['FIRST', 'now']]);
});
test('partial and total delivery failures are visible', async () => {
  for (const failed of [1,2]) {
    const res = await setup(failed).post('mail-blog-update', { blog }, env.NEWSLETTER_ADMIN_TOKEN);
    assert.equal(res.status, failed === 2 ? 502 : 200);
    assert.deepEqual(await res.json(), { sent: 2 - failed, failed });
  }
});
test('subscribe accepts a single address only', async () => {
  const { post, added } = setup();
  assert.equal((await post('subscribe', { email: 'a@example.com,b@example.com' })).status, 400);
  await post('subscribe', { email: 'A@example.com' });
  assert.deepEqual(added, ['a@example.com']);
});

test('Firestore paginates, tolerates incomplete records and protects resubscriptions', async t => {
  const { subscriberStore } = await import('./subscribers.js');
  const { generateKeyPair, exportPKCS8 } = await import('jose');
  const { privateKey } = await generateKeyPair('RS256', { extractable: true });
  const account = { project_id: 'test', client_email: 'worker@example.com', private_key: await exportPKCS8(privateKey) };
  const doc = { name: 'newsletter_subscribers/abc', createTime: 'new', updateTime: 'updated', fields: { email: { stringValue: 'a@example.com' } } };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push([url, options.method]);
    if (url.includes('oauth2.googleapis.com')) return Response.json({ access_token: 'test' });
    if (url.includes('pageToken=next')) return Response.json({ documents: [doc] });
    if (url.includes('pageSize=')) return Response.json({ documents: [{ name: 'empty' }], nextPageToken: 'next' });
    return Response.json(doc);
  });
  const db = await subscriberStore({ FIREBASE_SERVICE_ACCOUNT: JSON.stringify(account) });
  const list = await db.list();
  assert.equal(list.length, 2);
  assert.equal(list[1].email, 'a@example.com');
  assert.equal(await db.remove('abc', 'old'), false);
  assert.equal(requests.some(([, method]) => method === 'DELETE'), false);
  assert.equal(await db.remove('abc', 'new'), true);
  assert.match(requests.at(-1)[0], /currentDocument.updateTime=updated/);
  assert.equal(requests.at(-1)[1], 'DELETE');
});
