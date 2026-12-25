import { importPKCS8, SignJWT } from 'jose';
import { createHash } from 'node:crypto';

const oauth = 'https://oauth2.googleapis.com/token';
const collection = 'newsletter_subscribers';

export async function subscriberStore(env) {
  const account = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const key = await importPKCS8(account.private_key, 'RS256');
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/datastore' })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer(account.client_email)
    .setAudience(oauth).setIssuedAt().setExpirationTime('5m').sign(key);
  const response = await fetch(oauth, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!response.ok) throw new Error('Firestore authentication failed');
  const { access_token } = await response.json();
  const base = 'https://firestore.googleapis.com/v1/projects/' + account.project_id + '/databases/(default)/documents';
  async function request(path, method = 'GET', body, allowed = []) {
    const res = await fetch(base + path, {
      method, headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (allowed.includes(res.status)) return null;
    if (!res.ok) throw new Error('Firestore request failed');
    return res.json();
  }
  return {
    async add(email) {
      // Older subscriptions used auto-generated document IDs.
      const rows = await request(':runQuery', 'POST', { structuredQuery: {
        from: [{ collectionId: collection }], limit: 1,
        where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
      } });
      if (rows.some(row => row.document)) return;
      const id = createHash('sha256').update(email).digest('hex');
      await request('/' + collection + '?documentId=' + id, 'POST', { fields: {
        email: { stringValue: email }, subscribedAt: { timestampValue: new Date().toISOString() },
      } }, [409]);
    },
    async list() {
      const subscribers = [];
      let page = '';
      do {
        const result = await request('/' + collection + '?pageSize=500&pageToken=' + encodeURIComponent(page));
        for (const doc of result.documents || []) {
          subscribers.push({ id: doc.name.split('/').pop(), created: doc.createTime, email: doc.fields?.email?.stringValue });
        }
        page = result.nextPageToken;
      } while (page);
      return subscribers;
    },
    async remove(id, created) {
      const path = '/' + collection + '/' + encodeURIComponent(id);
      const doc = await request(path, 'GET', undefined, [404]);
      if (!doc || doc.createTime !== created) return false;
      await request(path + '?currentDocument.updateTime=' + encodeURIComponent(doc.updateTime), 'DELETE');
      return true;
    },
  };
}
