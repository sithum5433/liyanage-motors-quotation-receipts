# Project Plan

**Status**: Approved
**Created**: 2026-12-18
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build a local-first Liyanage Motors website for creating LKR quotations in the supplied letterhead style, appending original purchase bills after quotation pages in one PDF, and keeping a browser-local vehicle-payment receipt book with a separate PDF for each receipt. Receipt records can be backed up and restored locally. The project is designed so that every module is independently testable.

**App Type**: Static web app (frontend only)

**API Login**: No

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Frontend — Web App

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Runtime** | Node |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

---

## 3. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| None required | The static frontend handles quotation entry, bill processing, PDF creation, and browser-local receipt persistence; no Azure service is needed for the planned features. | — | — | — |

---

## 4. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend | ✅ | v24.20.0 |
| npm | frontend | ✅ | 11.19.0 |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Visual Studio Code | frontend | ✅ | 1.151.0 |

---

## 5. Design System & UI

**Component Library**: Fluent UI v9  
**Style Direction**: Follow the supplied Liyanage Motors A4 letterhead: a light paper-like background, navy and cyan automotive branding, fine blue-gray rules, and restrained red accents. The quotation PDF uses the original letterhead artwork with readable fields and LKR amounts; vehicle receipts use a matching branded receipt layout. Keep the local receipt book and backup controls simple and clearly separate from supplier-bill uploads.  
**Typography**: Segoe UI, Nirmala UI, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#0B4F75` | Letterhead navy for the main actions, active step, and key headings |
| `accent` | `#2D9CB8` | Cyan highlights echoing the automotive logo and page borders |
| `surface` | `#F5F9FB` | Pale paper-tint background behind the quote editor |
| `text` | `#183042` | High-contrast body text and quotation details |
| `muted` | `#607582` | Helper labels, upload metadata, and secondary instructions |
| `border` | `#C9D8E0` | Fine dividers and input outlines inspired by the letterhead rules |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Quote Builder | `/quote` | Enter customer and vehicle details, add service or part lines, and review LKR totals on the supplied letterhead design. | `header, nav, main, form, table, action-bar, footer` |
| Purchase Bills | `/bills` | Add PDF, JPG, and PNG bills, review their page counts, and arrange the original files in the required append order. | `header, nav, main, form, table, action-bar, footer` |
| PDF Review | `/review` | Confirm quotation-first ordering and download the complete document as one PDF. | `header, nav, main, table, action-bar, footer` |
| Vehicle Receipt Book | `/receipts` | Browse locally saved customer vehicle-payment receipts; create a receipt, export/import a local backup, or reopen a receipt PDF. | `header, nav, main, table, actions, footer` |
| Receipt Entry & PDF | `/receipts/new` and `/receipts/:receiptId` | Record a customer payment toward a vehicle and generate or download that receipt as its own PDF. | `header, nav, main, form, action-bar, footer` |

### Sample Content

Quote Builder — quotation line items:
| Description | Qty | Unit price (LKR) | Line total (LKR) |
|---|---:|---:|---:|
| Engine oil 10W-40 (demo) | 1 | 1,650.00 | 1,650.00 |
| Oil filter (demo) | 1 | 750.00 | 750.00 |
| Oil and filter service labour (demo) | 1 | 1,200.00 | 1,200.00 |
| **Demo quote total** |  |  | **3,600.00** |

Quote Builder — example header fields: Customer: Demo Customer · Vehicle: Honda Dio (sample) · Vehicle No.: WP CBA-4821 (sample) · Quote No.: QT-2026-0418 · Date: 2026-12-18

Purchase Bills — uploaded bill files:
| Supplier (sample) | Bill reference | Original format | Pages |
|---|---|---|---:|
| AutoParts Lanka (demo) | AP-26-114 | PDF | 2 |
| City Tyre Centre (demo) | CTC-9031 | JPG | 1 |
| Prime Oils (demo) | PO-8807 | PNG | 1 |

PDF Review — combined document order:
| Position | Document | Source | Pages |
|---:|---|---|---:|
| 1 | QT-2026-0418 quotation | Generated using Liyanage Motors letterhead | 1 |
| 2–3 | AP-26-114 purchase bill | Original PDF | 2 |
| 4 | CTC-9031 purchase bill | Original JPG | 1 |
| 5 | PO-8807 purchase bill | Original PNG | 1 |

Vehicle Receipt Book — locally saved customer-payment receipts (all values are demo data):
| Receipt | Customer / seller | Vehicle and identifiers | Amount received (LKR) | Date | Method / reference | Balance after payment (LKR) |
|---|---|---|---:|---|---|---:|
| RCP-2026-0042 | Nimal Perera / Liyanage Motors | Honda Dio · WP CBA-4821 · CHASSIS-DEMO-7241 | 50,000.00 | 2026-12-18 | Bank transfer · TRX-4618 | 450,000.00 |
| RCP-2026-0041 | A. Fernando / Liyanage Motors | Toyota Aqua · WP CAA-7302 · CHASSIS-DEMO-8830 | 120,000.00 | 2026-12-17 | Cash · CASH-0041 | 1,130,000.00 |
| RCP-2026-0040 | S. Silva / Liyanage Motors | Suzuki Wagon R · WP KX-2187 · CHASSIS-DEMO-3156 | 85,000.00 | 2026-12-16 | Cheque · CHQ-28104 | 915,000.00 |

Receipt Entry & PDF — generated receipt example: RCP-2026-0042 · Received from Nimal Perera · Seller: Liyanage Motors · Honda Dio · Registration: WP CBA-4821 · Chassis: CHASSIS-DEMO-7241 · Amount received: LKR 50,000.00 · Date: 2026-12-18 · Method: Bank transfer · Reference: TRX-4618 · Balance after payment: LKR 450,000.00

Local persistence and backup: the receipt book records only customer advances/payments received toward vehicles, not supplier payments. Store receipt records in IndexedDB for the current browser profile/device. Provide a versioned JSON backup download and validated JSON import. This does not sync across devices; clearing browser site data can remove the local records, so users should keep a backup. Receipt PDFs are individual downloads and are not appended to the quotation-plus-bills PDF.

Preview state coverage: Quote Builder shows the populated demo quotation. Purchase Bills shows an empty-queue state for a new bundle and a recoverable error for an unreadable source file. PDF Review shows the page-order list and a loading skeleton while the combined PDF is assembled. Receipt Book shows locally stored demo receipts.

---

## 6. Project Structure

```text
project-root/
├── .azure/
│   ├── project-plan.md
│   └── .preview-temp/
├── public/
│   └── assets/
│       └── liyanage-motors-letterhead.pdf
├── src/
│   ├── app/
│   │   └── routes.tsx
│   ├── components/
│   │   ├── QuoteLineItems.tsx
│   │   ├── BillUploadQueue.tsx
│   │   ├── LetterheadPreview.tsx
│   │   └── ReceiptForm.tsx
│   ├── pages/
│   │   ├── QuoteBuilderPage.tsx
│   │   ├── PurchaseBillsPage.tsx
│   │   ├── PdfReviewPage.tsx
│   │   ├── VehicleReceiptBookPage.tsx
│   │   └── ReceiptEntryPage.tsx
│   ├── pdf/
│   │   ├── createQuotationPdf.ts
│   │   ├── appendOriginalBills.ts
│   │   └── createReceiptPdf.ts
│   ├── storage/
│   │   └── receiptStore.ts
│   ├── backup/
│   │   └── receiptBackup.ts
│   ├── models/
│   │   └── receipt.ts
│   ├── utils/
│   │   └── formatLkr.ts
│   └── main.tsx
├── tests/
│   ├── formatLkr.test.ts
│   ├── pdf-order.test.ts
│   ├── receipt-storage.test.ts
│   ├── receipt-backup.test.ts
│   └── receipt-pdf.test.ts
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 7. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|--------------|
| 1 | GET (client route) | `/quote` | Quote editor and letterhead-based quotation preview | — | Rendered quote editor | 200 |
| 2 | GET (client route) | `/bills` | Upload and arrange PDF, JPG, and PNG purchase bills | — | Bill queue screen | 200 |
| 3 | GET (client route) | `/review` | Review final page order and download one combined PDF | — | PDF review screen | 200 |
| 4 | GET (client route) | `/receipts` | Browse locally stored customer vehicle-payment receipts and access backup import/export | — | Receipt book screen | 200 |
| 5 | GET (client route) | `/receipts/new` | Enter a new customer payment receipt | — | Receipt entry screen | 200 |
| 6 | GET (client route) | `/receipts/:receiptId` | View a saved receipt and download its individual PDF | — | Receipt detail/PDF screen | 200, 404 |

No backend API routes are planned. Quotation/bill processing stays in the browser; receipt records persist in browser-local IndexedDB only, with no cloud storage or cross-device sync.

---

## 8. Next Steps

1. After explicit plan approval, hand off to **azure-project-scaffold** to build the React frontend, combined quotation/bill PDF workflow, and local receipt book.
2. No **azure-project-integrate** step is needed for this browser-only plan; there is no backend API or Azure-hosted database to wire.
3. Use **azure-debug-plan** → **azure-debug-generate** if a generated local-debug configuration is wanted.
4. Use **azure-deploy** if hosting on Azure is requested later.
