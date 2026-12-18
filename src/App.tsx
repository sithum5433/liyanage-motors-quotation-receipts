import { useEffect, useMemo, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, ChangeEvent, Dispatch, FormEvent, ReactNode, SetStateAction } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import type { Receipt } from './models/receipt'
import { clearAndRestore, listReceipts, saveReceipt } from './storage/receiptStore'
import { exportBackup, validateBackup } from './backup/receiptBackup'
import { appendOriginalBills, getBillPageCount } from './pdf/appendOriginalBills'
import { createQuotationPdf, QUOTATION_ROWS_PER_PAGE } from './pdf/createQuotationPdf'
import { createReceiptPdf } from './pdf/createReceiptPdf'
import { createReceiptBookPdf } from './pdf/createReceiptBookPdf'
import { formatLkr } from './utils/formatLkr'

export type QuoteLine = { description: string; qty: number; price: number }
export type QuoteDraft = {
  customer: string
  vehicle: string
  vehicleNo: string
  chassis: string
  quoteNo: string
  date: string
  lines: QuoteLine[]
}

const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
const initialQuote: QuoteDraft = {
  customer: '',
  vehicle: '',
  vehicleNo: '',
  chassis: '',
  quoteNo: '',
  date: localToday,
  lines: [{ description: '', qty: 1, price: 0 }],
}

const buttonClass = (appearance: 'primary' | 'secondary' = 'secondary') =>
  `action-button ${appearance === 'primary' ? 'primary' : 'secondary'}`

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { appearance?: 'primary' | 'secondary' }
function Button({ className, appearance, ...props }: ActionButtonProps) {
  return <button className={className} data-appearance={appearance} {...props} />
}

function Shell({ quote, setQuote, bills, setBills }: {
  quote: QuoteDraft
  setQuote: Dispatch<SetStateAction<QuoteDraft>>
  bills: File[]
  setBills: Dispatch<SetStateAction<File[]>>
}) {
  return <div className="app">
    <header className="topbar">
      <div className="brandMark" aria-hidden="true">LM</div>
      <div className="brandText">
        <strong>LIYANAGE MOTORS</strong>
        <small>Kebithigollewa, Anuradhapura · Quotations &amp; Vehicle Receipts</small>
      </div>
      <span className="localBadge"><span /> Saved locally in browser</span>
    </header>
    <nav className="nav" aria-label="Main navigation">
      <NavLink to="/quote"><span className="navStep">1</span>Quotation</NavLink>
      <NavLink to="/bills"><span className="navStep">2</span>Purchase bills{bills.length > 0 && <em className="navCount">{bills.length}</em>}</NavLink>
      <NavLink to="/review"><span className="navStep">3</span>PDF review</NavLink>
      <span className="navDivider" aria-hidden="true" />
      <NavLink to="/receipts">Receipt book</NavLink>
    </nav>
    <main>
      <Routes>
        <Route path="/" element={<Navigate to="/quote" replace />} />
        <Route path="/quote" element={<QuoteBuilder quote={quote} setQuote={setQuote} />} />
        <Route path="/bills" element={<PurchaseBills files={bills} setFiles={setBills} />} />
        <Route path="/review" element={<PdfReview quote={quote} bills={bills} />} />
        <Route path="/receipts" element={<ReceiptBook />} />
        <Route path="/receipts/new" element={<ReceiptEntry />} />
        <Route path="/receipts/:receiptId" element={<ReceiptDetail />} />
        <Route path="*" element={<Navigate to="/quote" replace />} />
      </Routes>
    </main>
    <footer className="appFooter">Liyanage Motors · Local-first browser workspace · No account or server required</footer>
  </div>
}

function PageTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return <div className="pageTitle"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{action && <div className="pageTitleAction">{action}</div>}</div>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function QuoteBuilder({ quote, setQuote }: {
  quote: QuoteDraft
  setQuote: Dispatch<SetStateAction<QuoteDraft>>
}) {
  const navigate = useNavigate()
  const total = quote.lines.reduce((sum, line) => sum + (Number(line.qty) || 0) * (Number(line.price) || 0), 0)
  const update = (key: keyof QuoteDraft, value: string) => setQuote(current => ({ ...current, [key]: value }))
  const updateLine = (index: number, patch: Partial<QuoteLine>) =>
    setQuote(current => ({ ...current, lines: current.lines.map((line, i) => i === index ? { ...line, ...patch } : line) }))

  const resetDraft = () => setQuote({ ...initialQuote, date: localToday, lines: [{ description: '', qty: 1, price: 0 }] })

  return <div className="page">
    <PageTitle eyebrow="Step 1 · Quotation workflow" title="Quote Builder" action={
      <div className="actionGroup">
        <Button className={buttonClass()} type="button" onClick={resetDraft}>Reset draft</Button>
        <Button className={buttonClass('primary')} appearance="primary" onClick={() => navigate('/bills')}>Continue to purchase bills →</Button>
      </div>
    } />
    <div className="layout">
      <section className="panel formPanel" aria-labelledby="quote-details-heading">
        <div className="sectionHeading">
          <h2 id="quote-details-heading">Quotation details</h2>
          <span>{quote.quoteNo ? `#${quote.quoteNo}` : 'Draft'}</span>
        </div>
        <Field label="Customer name"><input placeholder="e.g. Sithum Sanjana" value={quote.customer} onChange={e => update('customer', e.target.value)} /></Field>
        <div className="fieldGrid">
          <Field label="Vehicle"><input placeholder="e.g. Honda Civic" value={quote.vehicle} onChange={e => update('vehicle', e.target.value)} /></Field>
          <Field label="Registration number"><input placeholder="e.g. NC KS 7266" value={quote.vehicleNo} onChange={e => update('vehicleNo', e.target.value)} /></Field>
        </div>
        <div className="fieldGrid">
          <Field label="Chassis number"><input placeholder="Optional" value={quote.chassis} onChange={e => update('chassis', e.target.value)} /></Field>
          <Field label="Quotation number"><input placeholder="e.g. QT-2026-001" value={quote.quoteNo} onChange={e => update('quoteNo', e.target.value)} /></Field>
        </div>
        <Field label="Date"><input type="date" value={quote.date} onChange={e => update('date', e.target.value)} /></Field>
        <div className="sectionHeading lineItemsHeading"><h3>Parts &amp; services</h3><span>{quote.lines.length} item{quote.lines.length === 1 ? '' : 's'}</span></div>
        <div className="lineHeader"><span>Description</span><span>Qty</span><span>Unit (LKR)</span><span>Total</span><span /></div>
        {quote.lines.map((line, index) => {
          const lineTotal = (Number(line.qty) || 0) * (Number(line.price) || 0)
          return <div className="lineRow" key={index}>
            <input aria-label={`Line ${index + 1} description`} placeholder="Repair or part description" value={line.description} onChange={e => updateLine(index, { description: e.target.value })} />
            <input aria-label={`Line ${index + 1} quantity`} type="number" min="0" step="1" value={line.qty} onChange={e => updateLine(index, { qty: Number(e.target.value) })} />
            <input aria-label={`Line ${index + 1} unit price`} type="number" min="0" step="0.01" value={line.price} onChange={e => updateLine(index, { price: Number(e.target.value) })} />
            <span className="lineAmount">{formatLkr(lineTotal, false)}</span>
            <button className="iconBtn" type="button" disabled={quote.lines.length === 1} aria-label={`Remove line ${index + 1}`} onClick={() => setQuote(current => ({ ...current, lines: current.lines.filter((_, i) => i !== index) }))}>×</button>
          </div>
        })}
        <Button className={buttonClass()} type="button" onClick={() => setQuote(current => ({ ...current, lines: [...current.lines, { description: '', qty: 1, price: 0 }] }))}>＋ Add line item</Button>
        <div className="quoteTotal"><span>Quotation total</span><strong>{formatLkr(total)}</strong></div>
        <p className="helperText">Amounts are calculated in Sri Lankan rupees (LKR) and aligned to the official letterhead PDF.</p>
      </section>
      <section className="letterPreview" aria-label="Quotation preview">
        <div className="previewLabel">LETTERHEAD PREVIEW</div>
        <div className="letterPaper">
          <div className="paperBrand">
            <div className="paperMonogram">LM</div>
            <div>
              <b>LIYANAGE MOTORS</b>
              <span>KEBITHIGOLLEWA, ANURADHAPURA · TEL: 076-4988751</span>
            </div>
            <div className="paperRegNo">Reg. No: 19/0801</div>
          </div>
          <div className="paperRule" />
          <div className="paperInfoBox">
            <div><span>Date</span><b>{quote.date || '—'}</b></div>
            <div><span>Quotation No</span><b>{quote.quoteNo || '—'}</b></div>
            <div><span>Customer Name</span><b>{quote.customer || '—'}</b></div>
            <div><span>Vehicle No</span><b>{quote.vehicleNo || '—'}</b></div>
          </div>
          <div className="paperTitleRow">
            <strong>QUOTATION</strong>
            {(quote.vehicle || quote.chassis) && (
              <span>{[quote.vehicle && `Vehicle: ${quote.vehicle}`, quote.chassis && `Chassis: ${quote.chassis}`].filter(Boolean).join(' · ')}</span>
            )}
          </div>
          <table className="quoteTable">
            <thead><tr><th>Description</th><th>Qty</th><th>Unit (LKR)</th><th>Total (LKR)</th></tr></thead>
            <tbody>{quote.lines.map((line, i) => <tr key={i}><td>{line.description || '—'}</td><td>{line.qty}</td><td>{formatLkr(line.price, false)}</td><td>{formatLkr((Number(line.qty) || 0) * (Number(line.price) || 0), false)}</td></tr>)}</tbody>
          </table>
          <div className="previewTotal"><span>TOTAL (LKR)</span><b>{formatLkr(total)}</b></div>
          <div className="paperFooter"><span>Prices are in Sri Lankan Rupees (LKR). Thank you for choosing Liyanage Motors.</span><span>Exported onto the official Liyanage Motors letterhead PDF.</span></div>
        </div>
      </section>
    </div>
  </div>
}

function PurchaseBills({ files, setFiles }: { files: File[]; setFiles: Dispatch<SetStateAction<File[]>> }) {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const add = (list: FileList | null) => {
    if (!list) return
    const accepted: File[] = []
    const rejected: string[] = []
    for (const file of Array.from(list)) {
      const type = file.type.toLowerCase()
      const extension = file.name.split('.').pop()?.toLowerCase()
      if (type === 'application/pdf' || (type.startsWith('image/') && (type === 'image/jpeg' || type === 'image/png')) ||
        (!type && ['pdf', 'jpg', 'jpeg', 'png'].includes(extension ?? ''))) accepted.push(file)
      else rejected.push(file.name)
    }
    setFiles(current => [...current, ...accepted])
    setError(rejected.length ? `Unsupported file${rejected.length === 1 ? '' : 's'}: ${rejected.join(', ')}. Add PDF, JPG, or PNG files.` : '')
    setNotice(accepted.length ? `${accepted.length} file${accepted.length === 1 ? '' : 's'} added. Files stay in this browser session and are not uploaded.` : '')
    if (fileInput.current) fileInput.current.value = ''
  }
  const move = (index: number, direction: -1 | 1) => setFiles(current => {
    const target = index + direction
    if (target < 0 || target >= current.length) return current
    const next = [...current]
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  })

  return <div className="page">
    <PageTitle eyebrow="Step 2 · Append original documents" title="Purchase Bills" />
    <p className="introText">Add supplier bills after the quotation. PDF pages stay original; JPG and PNG images are placed on separate A4 pages in the combined PDF.</p>
    <button
      className={`dropZone ${dragging ? 'dragging' : ''}`}
      type="button"
      onClick={() => fileInput.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files) }}
    >
      <input ref={fileInput} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e => add(e.currentTarget.files)} />
      <span className="uploadIcon" aria-hidden="true">↑</span><b>Choose bills or drop them here</b><span>PDF, JPG, PNG · Processed locally in your browser</span>
    </button>
    {error && <div className="errorBanner" role="alert"><b>Some files could not be added</b><span>{error}</span></div>}
    {notice && <div className="infoBanner" role="status">{notice}</div>}
    <section className="panel">
      <div className="sectionHeading"><h2>Append order</h2><span>{files.length} bill{files.length === 1 ? '' : 's'}</span></div>
      {!files.length ? <div className="emptyState"><b>No purchase bills added</b><span>Continue without bills, or select files above.</span></div> :
        <div className="tableScroll"><table><thead><tr><th>Order</th><th>Document</th><th>Type</th><th>Size</th><th>Arrange</th></tr></thead><tbody>
          {files.map((file, index) => <tr key={`${file.name}-${file.lastModified}-${index}`}>
            <td><span className="orderBadge">{index + 1}</span></td><td><b>{file.name}</b></td><td><span className="typePill">{file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'PDF' : /\.png$/i.test(file.name) ? 'PNG' : 'JPG'}</span></td><td>{(file.size / 1024).toFixed(0)} KB</td>
            <td className="rowActions"><button className="smallButton" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${file.name} up`}>↑</button><button className="smallButton" disabled={index === files.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${file.name} down`}>↓</button><button className="smallButton removeButton" onClick={() => setFiles(current => current.filter((_, i) => i !== index))} aria-label={`Remove ${file.name}`}>Remove</button></td>
          </tr>)}
        </tbody></table></div>}
    </section>
    <div className="actionBar"><Button className={buttonClass()} onClick={() => navigate('/quote')}>← Back to quotation</Button><Button className={buttonClass('primary')} appearance="primary" onClick={() => navigate('/review')}>Review combined PDF →</Button></div>
  </div>
}

function PdfReview({ quote, bills }: { quote: QuoteDraft; bills: File[] }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pageCounts, setPageCounts] = useState<number[]>([])
  const [pageCountError, setPageCountError] = useState('')
  const navigate = useNavigate()
  const quoteTotalPages = useMemo(() => Math.max(1, Math.ceil(Math.max(quote.lines.length, 1) / QUOTATION_ROWS_PER_PAGE)), [quote.lines.length])
  useEffect(() => {
    let active = true
    setPageCountError('')
    Promise.all(bills.map(getBillPageCount)).then(counts => { if (active) setPageCounts(counts) })
      .catch(reason => { if (active) setPageCountError(reason instanceof Error ? reason.message : 'A bill could not be read.') })
    return () => { active = false }
  }, [bills])
  const download = async () => {
    setLoading(true)
    setError('')
    try {
      const quotationBytes = await createQuotationPdf(quote)
      const combinedBytes = await appendOriginalBills(quotationBytes, bills)
      downloadBytes(combinedBytes, `${safeFileName(quote.quoteNo || 'quotation')}-quotation-and-bills.pdf`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not assemble the PDF.')
    } finally { setLoading(false) }
  }
  let pagePosition = quoteTotalPages

  return <div className="page">
    <PageTitle eyebrow="Step 3 · Final document" title="PDF Review" />
    <p className="introText">The quotation comes first, followed by each original bill in the order shown. The combined document is generated locally and downloaded as one PDF.</p>
    {pageCountError && <div className="errorBanner" role="alert"><b>Could not read one or more bills</b><span>{pageCountError} Remove the unreadable file or upload a valid PDF/JPG/PNG.</span></div>}
    <section className="panel">
      <div className="sectionHeading"><h2>Combined document order</h2><span>{quoteTotalPages + pageCounts.reduce((sum, n) => sum + n, 0)} estimated pages</span></div>
      <ol className="orderList">
        <li><span className="orderBadge">{quoteTotalPages > 1 ? `1–${quoteTotalPages}` : '1'}</span><div><b>{quote.quoteNo || 'Quotation'} · Quotation</b><small>{quote.customer || 'Customer'} · Generated on supplied Liyanage Motors letterhead</small></div><span>{quoteTotalPages} page{quoteTotalPages === 1 ? '' : 's'}</span></li>
        {bills.map((file, i) => {
          const count = pageCounts[i] ?? (/\.pdf$/i.test(file.name) ? '…' : 1)
          const start = pagePosition + 1
          pagePosition += typeof count === 'number' ? count : 0
          return <li key={`${file.name}-${file.lastModified}-${i}`}><span className="orderBadge">{start}{typeof count === 'number' && count > 1 ? `–${start + count - 1}` : ''}</span><div><b>{file.name}</b><small>Original {file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'PDF' : 'image'} bill</small></div><span>{count} {count === 1 ? 'page' : 'pages'}</span></li>
        })}
      </ol>
    </section>
    {error && <div className="errorBanner" role="alert"><b>PDF export failed</b><span>{error}</span></div>}
    <div className="privacyNote"><b>Privacy note</b><span>Nothing is sent to a server. Uploaded bill data is only held in memory while this page is open.</span></div>
    <div className="actionBar"><Button className={buttonClass()} onClick={() => navigate('/bills')}>← Back to bills</Button><Button className={buttonClass('primary')} appearance="primary" onClick={download} disabled={loading || Boolean(pageCountError)}>{loading ? 'Assembling PDF…' : 'Download combined PDF'}</Button></div>
  </div>
}

function ReceiptBook() {
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [query, setQuery] = useState('')
  const [exportingPdf, setExportingPdf] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    listReceipts().then(stored => {
      if (active) setReceipts(stored.sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)))
    }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Could not open local receipt storage.') })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return receipts
    return receipts.filter(r =>
      [r.receiptNo, r.customer, r.seller, r.vehicle, r.registration, r.chassis, r.method, r.reference]
        .some(val => val.toLowerCase().includes(q)),
    )
  }, [receipts, query])

  const totalReceived = useMemo(() => filtered.reduce((sum, r) => sum + (Number(r.amount) || 0), 0), [filtered])
  const totalBalance = useMemo(() => filtered.reduce((sum, r) => sum + (Number(r.balance) || 0), 0), [filtered])

  const exportBookPdf = async () => {
    setExportingPdf(true)
    setError('')
    try {
      const bytes = await createReceiptBookPdf(filtered)
      downloadBytes(bytes, `liyanage-motors-receipt-book-${localToday}.pdf`)
      setStatus(`Exported ${filtered.length} receipt${filtered.length === 1 ? '' : 's'} to PDF.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not export the receipt book PDF.')
    } finally {
      setExportingPdf(false)
    }
  }

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setStatus('')
    setError('')
    try {
      const restored = validateBackup(JSON.parse(await file.text()))
      await clearAndRestore(restored)
      setReceipts(restored.sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)))
      setStatus(`Restored ${restored.length} receipt${restored.length === 1 ? '' : 's'} from backup.`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not import that backup.') }
    finally { input.value = '' }
  }

  return <div className="page">
    <PageTitle eyebrow="Browser-local records" title="Vehicle Receipt Book" action={
      <div className="actionGroup">
        <Button className={buttonClass()} onClick={exportBookPdf} disabled={!filtered.length || exportingPdf}>
          {exportingPdf ? 'Exporting PDF…' : 'Export Receipt Book PDF'}
        </Button>
        <Button className={buttonClass('primary')} appearance="primary" onClick={() => navigate('/receipts/new')}>＋ New receipt</Button>
      </div>
    } />
    <p className="introText">Record advances and payments received from customers toward vehicle purchases. Export the full register as a PDF or JSON backup anytime.</p>

    <div className="kpiGrid">
      <div className="kpiCard"><span>Saved receipts</span><strong>{filtered.length}</strong></div>
      <div className="kpiCard"><span>Total received</span><strong>{formatLkr(totalReceived)}</strong></div>
      <div className="kpiCard"><span>Total balance due</span><strong>{formatLkr(totalBalance)}</strong></div>
    </div>

    <div className="toolbar">
      <input
        className="searchInput"
        type="search"
        placeholder="Search receipt no, customer, vehicle, or reg…"
        aria-label="Search receipts"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <Button className={buttonClass()} onClick={() => exportBackup(receipts)} disabled={!receipts.length}>Export JSON backup</Button>
      <Button className={buttonClass()} onClick={() => inputRef.current?.click()}>Import backup</Button>
      <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={importFile} />
    </div>
    {status && <div className="successBanner" role="status">{status}</div>}
    {error && <div className="errorBanner" role="alert">{error}</div>}
    <section className="panel">
      <div className="sectionHeading"><h2>Saved customer receipts</h2><span>{filtered.length} of {receipts.length} records</span></div>
      {!filtered.length ? <div className="emptyState"><b>{receipts.length ? 'No matching receipts' : 'No receipts saved yet'}</b><span>{receipts.length ? 'Try clearing your search filter.' : 'Click "+ New receipt" to record your first customer vehicle payment.'}</span></div> :
        <div className="tableScroll"><table><thead><tr><th>Receipt</th><th>Customer / seller</th><th>Vehicle</th><th>Method</th><th>Received</th><th>Balance</th><th>Date</th></tr></thead>
          <tbody>{filtered.map(receipt => <tr key={receipt.id} className="clickRow" onClick={() => navigate(`/receipts/${encodeURIComponent(receipt.id)}`)}>
            <td><b>{receipt.receiptNo}</b></td>
            <td>{receipt.customer}<small>Seller: {receipt.seller}</small></td>
            <td>{receipt.vehicle}<small>{receipt.registration} · {receipt.chassis}</small></td>
            <td><span className="typePill">{receipt.method}</span></td>
            <td><b>{formatLkr(receipt.amount)}</b></td>
            <td>{formatLkr(receipt.balance)}</td>
            <td>{receipt.date}</td>
          </tr>)}</tbody></table></div>}
    </section>
  </div>
}

type ReceiptFormValues = Omit<Receipt, 'id' | 'receiptNo'>
const emptyReceipt: ReceiptFormValues = {
  customer: '', seller: 'Liyanage Motors', vehicle: '', registration: '', chassis: '',
  amount: 0, date: localToday, method: 'Cash', reference: '', balance: 0,
}

function ReceiptEntry() {
  const navigate = useNavigate()
  const [form, setForm] = useState<ReceiptFormValues>(emptyReceipt)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const update = (key: keyof ReceiptFormValues, value: string | number) => setForm(current => ({ ...current, [key]: value }))
  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const receipts = await listReceipts()
      const year = form.date.slice(0, 4)
      const sequence = receipts.reduce((max, r) => {
        const match = r.receiptNo.match(new RegExp(`^RCP-${year}-(\\d+)$`))
        return match ? Math.max(max, Number(match[1])) : max
      }, 0) + 1
      const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
      const receipt: Receipt = { id, receiptNo: `RCP-${year}-${String(sequence).padStart(4, '0')}`, ...form }
      await saveReceipt(receipt)
      navigate(`/receipts/${encodeURIComponent(receipt.id)}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this receipt in browser storage.')
      setSaving(false)
    }
  }

  return <div className="page">
    <PageTitle eyebrow="Customer vehicle payment" title="New Vehicle Receipt" />
    <form className="panel formPanel wide" onSubmit={save}>
      <p className="introText">This receipt acknowledges money received from a customer toward a vehicle purchase.</p>
      <div className="fieldGrid"><Field label="Received from · customer"><input required value={form.customer} onChange={e => update('customer', e.target.value)} /></Field><Field label="Seller"><input required value={form.seller} onChange={e => update('seller', e.target.value)} /></Field></div>
      <div className="fieldGrid"><Field label="Vehicle"><input required value={form.vehicle} onChange={e => update('vehicle', e.target.value)} /></Field><Field label="Registration number"><input required value={form.registration} onChange={e => update('registration', e.target.value)} /></Field></div>
      <Field label="Chassis number"><input required value={form.chassis} onChange={e => update('chassis', e.target.value)} /></Field>
      <div className="fieldGrid"><Field label="Amount received · LKR"><input required type="number" min="0.01" step="0.01" value={form.amount || ''} onChange={e => update('amount', Number(e.target.value))} /></Field><Field label="Balance after payment · LKR"><input required type="number" min="0" step="0.01" value={form.balance} onChange={e => update('balance', Number(e.target.value))} /></Field></div>
      <div className="fieldGrid"><Field label="Date"><input required type="date" value={form.date} onChange={e => update('date', e.target.value)} /></Field><Field label="Payment method"><select value={form.method} onChange={e => update('method', e.target.value)}><option>Cash</option><option>Bank transfer</option><option>Cheque</option><option>Card</option><option>Other</option></select></Field></div>
      <Field label="Payment reference"><input value={form.reference} onChange={e => update('reference', e.target.value)} /></Field>
      {error && <div className="errorBanner" role="alert">{error}</div>}
      <div className="actionBar"><Button className={buttonClass()} type="button" onClick={() => navigate('/receipts')}>Cancel</Button><Button className={buttonClass('primary')} appearance="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save receipt'}</Button></div>
    </form>
  </div>
}

function ReceiptDetail() {
  const { receiptId } = useParams()
  const [receipt, setReceipt] = useState<Receipt>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    listReceipts().then(records => {
      const found = records.find(item => item.id === receiptId)
      if (active) { setReceipt(found); setLoading(false) }
    }).catch(reason => {
      if (active) { setError(reason instanceof Error ? reason.message : 'Could not open local receipt storage.'); setLoading(false) }
    })
    return () => { active = false }
  }, [receiptId])
  const download = async () => {
    if (!receipt) return
    try {
      const bytes = await createReceiptPdf(receipt)
      downloadBytes(bytes, `${safeFileName(receipt.receiptNo)}.pdf`)
      setError('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create receipt PDF.') }
  }
  if (loading) return <div className="page"><div className="loadingRows"><i /><i /><i /></div></div>
  if (!receipt) return <div className="page"><PageTitle eyebrow="Vehicle payment receipt" title="Receipt not found" /><div className="emptyState">{error || 'This receipt is not available in local browser storage.'}<Button className={buttonClass()} onClick={() => navigate('/receipts')}>Back to receipt book</Button></div></div>
  return <div className="page">
    <PageTitle eyebrow="Vehicle payment receipt" title={receipt.receiptNo} action={<Button className={buttonClass('primary')} appearance="primary" onClick={download}>Download individual PDF</Button>} />
    {error && <div className="errorBanner" role="alert">{error}</div>}
    <section className="receiptCard">
      <div className="receiptHeader"><span className="receiptLogo">LM</span><div>LIYANAGE MOTORS<small>Customer Vehicle Payment Receipt</small></div><span className="receiptNoTag">{receipt.receiptNo}</span></div>
      <div className="receiptAmount"><span>AMOUNT RECEIVED</span><b>{formatLkr(receipt.amount)}</b></div>
      <dl>
        <dt>Received from</dt><dd>{receipt.customer}</dd><dt>Seller</dt><dd>{receipt.seller}</dd>
        <dt>Vehicle</dt><dd>{receipt.vehicle}</dd><dt>Registration</dt><dd>{receipt.registration}</dd>
        <dt>Chassis</dt><dd>{receipt.chassis}</dd><dt>Date</dt><dd>{receipt.date}</dd>
        <dt>Payment method</dt><dd>{receipt.method}</dd><dt>Reference</dt><dd>{receipt.reference || '—'}</dd>
        <dt>Balance after payment</dt><dd>{formatLkr(receipt.balance)}</dd>
      </dl>
      <div className="receiptThanks">Payment received toward the vehicle stated above. Thank you.</div>
    </section>
    <div className="actionBar"><Button className={buttonClass()} onClick={() => navigate('/receipts')}>← Back to receipt book</Button></div>
  </div>
}

function downloadBytes(bytes: Uint8Array, filename: string) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function safeFileName(value: string) {
  return value.trim().replace(/[^a-z0-9-_]+/gi, '-').replace(/^-+|-+$/g, '') || 'document'
}

export default function App() {
  const [quote, setQuote] = useState<QuoteDraft>(() => {
    try {
      const saved = sessionStorage.getItem('liyanage-quote-draft')
      return saved ? { ...initialQuote, ...JSON.parse(saved) } : initialQuote
    } catch { return initialQuote }
  })
  const [bills, setBills] = useState<File[]>([])
  useEffect(() => { sessionStorage.setItem('liyanage-quote-draft', JSON.stringify(quote)) }, [quote])
  return <BrowserRouter basename={import.meta.env.BASE_URL}><Shell quote={quote} setQuote={setQuote} bills={bills} setBills={setBills} /></BrowserRouter>
}
