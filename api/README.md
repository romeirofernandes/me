# Newsletter worker

Use a Worker with `nodejs_compat` enabled. Run `npm ci` and `npm test`. The tests use fake delivery and storage. Use `npm run dev` with a separate test project and test mailbox. The blog dev server proxies /api/ to the local Worker on 127.0.0.1:8787. Only https://blog.romeiro.dev selects the production Worker.

## Before deployment

1. Provision a dedicated [Firestore service account](https://firebase.google.com/docs/firestore/use-rest-api) with only the document access it needs. Store its JSON as the Worker secret `FIREBASE_SERVICE_ACCOUNT`. Keep it out of the blog and out of version control.
2. Use `wrangler secret put` or the Cloudflare dashboard for `GMAIL_USER`, `GMAIL_PASSWORD`, `NEWSLETTER_ADMIN_TOKEN` and `UNSUBSCRIBE_SECRET`. Generate two independent random secrets of 32 bytes each, encoded as hex. Remove duplicate plaintext variables from local Wrangler configuration. Keep the unsubscribe secret stable so old signed links work.
3. Merge [the example Firestore rules](./firestore.rules) with the project's other rules, preserving unrelated collections such as portfolio messages. Remove any broader grants covering newsletter_subscribers. Verify anonymous reads and writes to that collection fail. The Worker uses IAM and bypasses these rules.
4. Limit subscribe requests per IP at the edge. Use a test list to check actual delivery, invalid tokens, partial failure and unsubscribe before deploying the worker and blog together. The Worker expects the existing newsletter_subscribers documents with an email field. Former email-only unsubscribe links cannot establish ownership. Offer manual removal for those recipients.
5. Enter the new admin token on /send-email for each send. A send targets all stored subscriptions. Check partial counts before retrying to avoid duplicates. Large lists may exceed Worker subrequest or Gmail quotas.

The separate battle-log route still requires CLASH_ROYALE_API_KEY. Keep Worker credentials in secrets. Never put them in frontend environment variables.
