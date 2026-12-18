# Liyanage Motors Quotation & Receipt Book

A browser-only React + TypeScript app for creating LKR quotations on the supplied
Liyanage Motors letterhead, combining quotations with original purchase bills,
and keeping a customer vehicle-payment receipt book in this browser.

## Run locally

```sh
npm install
npm run dev
```

Open the local Vite URL printed in the terminal. The app can also be built with
`npm run build`; the focused checks run with `npm test`.

## Features

- **Quotation:** edit customer, vehicle and quotation details, add/remove line
  items, and calculate LKR totals. The quotation PDF uses
  `public/assets/liyanage-motors-letterhead.pdf` as its page template.
- **Purchase bills:** add PDF/JPG/PNG bills, reorder or remove them, then append
  them after the quotation pages in one PDF download. PDF pages are copied in
  their supplied order; each image becomes an A4 page.
- **Vehicle receipt book:** save customer advances/payments received toward a
  vehicle, then download each receipt as its own PDF. Records are stored in
  IndexedDB (`liyanage-motors` database, `receipts` store).
- **Backup:** export versioned JSON or import a validated backup. Import replaces
  the current local receipt records.

## Local data and privacy

There is no backend, sign-in, cloud storage, or cross-device sync. Quotation
drafts use this browser tab's session storage. Receipt records persist in the
current browser profile's IndexedDB. Purchase-bill file contents stay in memory
for the current page session and are not uploaded. Keep JSON backups: clearing
browser site data can remove locally stored receipts.

The quotation and receipt book start blank. Only records you create or restore
from a backup appear in the app.
