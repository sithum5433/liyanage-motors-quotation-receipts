# Integration hand-off

## Architecture
- Frontend folder: workspace root (`/`)
- Static React + TypeScript + Vite; no backend service or remote API.
- Local run: `npm run dev`; build: `npm run build`; tests: `npm test`.
- No API seam, mock client, duplicated API types, or mock-state switcher to replace.
- Client routes: `/quote`, `/bills`, `/review`, `/receipts`, `/receipts/new`, `/receipts/:receiptId`.
- All quotation and bill processing stays in the browser. Bills remain in memory for the active session.
- Letterhead asset: `public/assets/liyanage-motors-letterhead.pdf`.

## Local records and PDFs
- Receipt store: IndexedDB database `liyanage-motors`, object store `receipts`.
- Backup: version 1 JSON; import validates the complete record set before replacing local records.
- No SQL database, migration tool, connection environment variables, or seed migration.
- Demo receipt records are local preview examples only and are added when the IndexedDB store is empty.
- Quotation PDF uses the supplied letterhead; combined PDF appends PDF/JPG/PNG bills after quotation pages.
- Each receipt is downloaded as its own PDF; receipt PDFs are not included in the quotation/bill bundle.

## Services
- Essential: static browser frontend, IndexedDB, local PDF generation.
- Enhancement: Azure hosting only if requested later.
- No server, cloud persistence, authentication, or cross-device synchronization.
