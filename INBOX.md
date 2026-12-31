# Private WhatsApp inbox

The public profile stays at /. The collection lives at https://linkstoayaz.vercel.app/inbox and uses an independent access key. The server handles incoming messages only. It does not send replies.

## Production setup

1. Connect a **private** Vercel Blob store to the linkstoayaz production project. Use the default BLOB_READ_WRITE_TOKEN variable. Keep the store exclusive to this inbox.
2. In [Vercel environment variables](https://vercel.com/ayazmirza54s-projects/linkstoayaz/settings/environment-variables), keep the existing INBOX_KEY and WA_VERIFY_TOKEN. Reveal INBOX_KEY there to unlock the inbox. Keep these values separate and private.
3. In [Meta for Developers](https://developers.facebook.com/apps/), open the WhatsApp app for your receiving number. Add these production variables in Vercel. Never put these values in client code or commit them.

| Variable | Value |
| --- | --- |
| WA_APP_SECRET | App secret from Meta app settings |
| WA_PHONE_ID | Receiving WhatsApp phone number ID from API Setup |
| WA_TOKEN | Access token authorized to read media for the receiving number |
| WA_FROM | Your personal sender WhatsApp ID including country code, digits only |
| WA_VERSION | Optional Graph API version, defaults to v23.0 |

4. Redeploy production after changing the environment. Open /inbox and use INBOX_KEY. Save a test note and reload to verify storage.
5. Set the Meta WhatsApp callback to https://linkstoayaz.vercel.app/api/whatsapp and enter WA_VERIFY_TOKEN's value in the verification field. Subscribe to messages and ensure the app is [subscribed to the WhatsApp Business account](https://www.postman.com/meta/whatsapp-business-platform/request/c1ai24q/subscribe-to-your-waba).
6. Send a URL and a captioned screenshot from WA_FROM to the receiving number. Refresh /inbox. Check that each appears once and the full image opens. The configured label indicates environment settings only.

## Behavior

- Full pasted text is stored. A shared URL saves the address and accompanying message. There is no remote article scraping or screenshot OCR.
- JPEG, PNG and WebP are supported. The web form accepts up to 4 MB. The WhatsApp receiver accepts up to 6 MB. Unsupported attachments may be skipped.
- Search covers loaded records only. Load older items to expand the search. Lock removes the current browser cookie. Sessions expire after 24 hours.
- Run node --test tests/*.js after npm ci. Tests use simulated messages and do not contact Meta.
