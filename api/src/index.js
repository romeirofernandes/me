import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bearerAuth } from 'hono/bearer-auth';
import { bodyLimit } from 'hono/body-limit';
import { SignJWT, jwtVerify } from 'jose';
import nodemailer from 'nodemailer';
import { subscriberStore } from './subscribers.js';

const site = 'https://blog.romeiro.dev';
const app = new Hono();
app.use('/api/clash-royale/*', cors());

app.get('/api/clash-royale/battlelog/:tag', async (c) => {
  const apiKey = c.env.CLASH_ROYALE_API_KEY;
  if (!apiKey) return c.json({ error: 'API key missing' }, 500);

  const tag = c.req.param('tag');
  const url = `https://proxy.royaleapi.dev/v1/players/%23${tag}/battlelog`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!res.ok) {
    return c.json({ error: 'Failed to fetch battle log' }, res.status);
  }

  const data = await res.json();
  return c.json(data);
});

const validEmail = email => typeof email === 'string' && email.length <= 254 &&
  /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email);
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function signingKey(env) {
  if (!env.UNSUBSCRIBE_SECRET || env.UNSUBSCRIBE_SECRET.length < 32) throw new Error('Missing signing key');
  return new TextEncoder().encode(env.UNSUBSCRIBE_SECRET);
}

export function newsletter(store = subscriberStore, transport = nodemailer.createTransport) {
  const router = new Hono();
  router.use('*', cors({ origin: site, allowMethods: ['POST'], allowHeaders: ['Content-Type', 'Authorization'] }));
  router.use('*', bodyLimit({ maxSize: 16384 }));
  router.use('*', async (c, next) => {
    if (!c.req.header('content-type')?.startsWith('application/json')) return c.json({}, 415);
    await next();
  });
  router.post('/subscribe', async c => {
    const { email } = await c.req.json().catch(() => null) || {};
    if (!validEmail(email)) return c.json({}, 400);
    await (await store(c.env)).add(email.toLowerCase());
    return c.json({ status: 'subscribed' });
  });
  router.post('/unsubscribe', async c => {
    const { token } = await c.req.json().catch(() => null) || {};
    const verified = await jwtVerify(token, signingKey(c.env), { algorithms: ['HS256'], audience: 'unsubscribe' }).catch(() => null);
    if (!verified) return c.json({ status: 'missing' });
    const db = await store(c.env);
    let removed = false;
    for (const [id, created] of verified.payload.records) {
      if (await db.remove(id, created)) removed = true;
    }
    return c.json({ status: removed ? 'removed' : 'missing' });
  });
  router.post('/mail-blog-update', async (c, next) => {
    const token = c.env.NEWSLETTER_ADMIN_TOKEN;
    if (!token || token.length < 32) return c.json({}, 503);
    return bearerAuth({ token })(c, next);
  }, async c => {
    const { blog } = await c.req.json().catch(() => null) || {};
    const { title, excerpt = '', url } = blog || {};
    if (typeof title !== 'string' || !title.trim() || title.length > 200 || /[\r\n]/.test(title) ||
        typeof excerpt !== 'string' || excerpt.length > 4000 || typeof url !== 'string' ||
        !/^https:\/\/blog\.romeiro\.dev\/blogs\/[a-z0-9_-]+\/?$/i.test(url)) return c.json({}, 400);
    const key = signingKey(c.env);
    const { GMAIL_USER: user, GMAIL_PASSWORD: pass } = c.env;
    if (!user || !pass) return c.json({}, 503);
    const recipients = await (await store(c.env)).list();
    const mail = transport({ service: 'gmail', auth: { user, pass } });
    let sent = 0, failed = 0;
    // Existing lists can have multiple auto-ID documents for one address.
    const groups = new Map();
    for (const { email, id, created } of recipients) {
      if (!validEmail(email)) { failed++; continue; }
      const address = email.toLowerCase();
      if (!groups.has(address)) groups.set(address, []);
      groups.get(address).push([id, created]);
    }
    for (const [email, records] of groups) {
      const token = await new SignJWT({ records }).setProtectedHeader({ alg: 'HS256' })
        .setAudience('unsubscribe').sign(key);
      const unsubscribe = site + '/unsubscribe#' + token;
      try {
        await mail.sendMail({
          from: user, to: email, subject: 'New blog by Romeiro: ' + title,
          html: '<h2>' + escape(title) + '</h2><p>' + escape(excerpt) + '</p><a href="' + url +
            '">Read the full post</a><p><a href="' + unsubscribe + '">Unsubscribe</a></p>',
          text: [title, excerpt, url, 'Unsubscribe: ' + unsubscribe].join('\n\n'),
        });
        sent++;
      } catch { failed++; }
    }
    return c.json({ sent, failed }, failed && !sent ? 502 : 200);
  });
  return router;
}

app.route('/api', newsletter());
export default app;
