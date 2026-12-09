import { useMemo, useState } from 'react'
import { IndianRupee, Search, Wallet, ReceiptText, Download } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { useCloudCollection } from './lib/useCloudCollection'
import { downloadBlobFile } from './lib/downloadFile'

type Payment = { id: string; amount: number; date: string; mode: string }
type FeeStudent = {
  id: string; name: string; mobile: string; father?: string; className: string; batch: string
  feeType: 'Monthly' | 'Yearly' | 'Course'; feeAmount: number; totalCourseFee: number
  paidAmount: number; paymentHistory?: Payment[]
}
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
const dueTotal = (s: FeeStudent) => s.feeType === 'Course' ? (s.totalCourseFee || 0) : (s.feeAmount || 0)
const statusOf = (s: FeeStudent) => s.paidAmount >= dueTotal(s) ? 'Full Paid' : s.paidAmount > 0 ? 'Partial' : 'Pending'

function makeReceipt(student: FeeStudent, payment: Payment) {
  const doc = new jsPDF()
  const receiptNo = payment.id.slice(0, 8).toUpperCase()
  doc.setFillColor(18, 34, 58)
  doc.rect(0, 0, 210, 42, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.text('FEE PAYMENT RECEIPT', 15, 20)
  doc.setFontSize(10)
  doc.text('COACHING DIGITAL DIARY', 15, 30)
  doc.setTextColor(35, 45, 60)
  doc.setFontSize(11)
  doc.text('Receipt No: ' + receiptNo, 15, 56)
  doc.text('Date: ' + new Date(payment.date).toLocaleString('en-IN'), 15, 66)
  doc.setDrawColor(220, 225, 232)
  doc.line(15, 74, 195, 74)
  doc.setFontSize(12)
  doc.text('STUDENT DETAILS', 15, 88)
  doc.setFontSize(10)
  doc.text('Name: ' + student.name, 15, 100)
  doc.text('Mobile: ' + student.mobile, 15, 109)
  doc.text('Class: ' + student.className, 15, 118)
  doc.text('Batch: ' + (student.batch || '—'), 15, 127)
  doc.line(15, 136, 195, 136)
  doc.setFontSize(12)
  doc.text('PAYMENT DETAILS', 15, 150)
  doc.setFontSize(10)
  doc.text('Payment amount: ' + money(payment.amount), 15, 163)
  doc.text('Payment mode: ' + payment.mode, 15, 172)
  doc.text('Total paid till date: ' + money(student.paidAmount || 0), 15, 181)
  doc.text('Fee balance: ' + money(Math.max(0, dueTotal(student) - (student.paidAmount || 0))), 15, 190)
  doc.setFontSize(9)
  doc.setTextColor(110, 120, 135)
  doc.text('This is a computer-generated fee receipt.', 15, 270)
  doc.text('Thank you.', 15, 278)
  return { doc, receiptNo }
}

export default function FeesManagement() {
  const { items: students, save: saveStudentCloud, loading, error: cloudError } = useCloudCollection<FeeStudent>('students')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [paying, setPaying] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('Cash')
  const [error, setError] = useState('')
  const [receiptError, setReceiptError] = useState('')

  const filtered = useMemo(() => students.filter(student => {
    const q = query.toLowerCase().trim()
    const match = !q || student.name.toLowerCase().includes(q) || student.mobile.includes(q) || student.className.toLowerCase().includes(q)
    return match && (filter === 'All' || statusOf(student) === filter)
  }), [students, query, filter])
  const totalDue = students.reduce((sum, student) => sum + dueTotal(student), 0)
  const totalPaid = students.reduce((sum, student) => sum + (student.paidAmount || 0), 0)

  async function downloadReceipt(student: FeeStudent, payment: Payment) {
    try {
      setReceiptError('')
      const { doc, receiptNo } = makeReceipt(student, payment)
      await downloadBlobFile('fee-receipt-' + receiptNo + '.pdf', doc.output('blob'))
    } catch (err) {
      console.error('Receipt export failed:', err)
      setReceiptError('Receipt export nahi ho paya. Please try again.')
    }
  }

  async function deletePayment(student: FeeStudent, payment: Payment) {
    if (!window.confirm('Delete this payment record? The paid total and balance will be recalculated.')) return
    const history = (student.paymentHistory || []).filter(item => item.id !== payment.id)
    const paidAmount = Math.max(0, (student.paidAmount || 0) - payment.amount)
    try { await saveStudentCloud({ ...student, paidAmount, paymentHistory: history }) }
    catch { setError('Could not delete payment. Please try again.') }
  }

  async function recordPayment(student: FeeStudent) {
    const value = Number(amount)
    const balance = Math.max(0, dueTotal(student) - (student.paidAmount || 0))
    if (!Number.isFinite(value) || value <= 0) { setError('Enter a payment amount greater than zero.'); return }
    if (value > balance) { setError('Payment amount cannot be greater than the remaining balance.'); return }
    const payment: Payment = { id: crypto.randomUUID(), amount: value, date: new Date().toISOString(), mode }
    const changed = { ...student, paidAmount: (student.paidAmount || 0) + value, paymentHistory: [...(student.paymentHistory || []), payment] }
    try {
      await saveStudentCloud(changed)
      setError('')
      setPaying(null)
      setAmount('')
      await downloadReceipt(changed, payment)
    } catch {
      setError('Payment was not saved. Check your internet connection and try again.')
    }
  }

  return <section className="student-workspace">
    <div className="student-page-heading"><div><span className="student-kicker">PAYMENT TRACKER</span><h1>Fees</h1><p>See who has paid, who has a balance, and record payments.</p></div></div>
    {cloudError && <p className="student-form-error" role="alert">{cloudError}</p>}
    {loading && <p className="student-local-note">Loading fee records from cloud…</p>}
    <div className="fee-summary-grid"><article><span>Total listed fees</span><strong>{money(totalDue)}</strong></article><article><span>Total collected</span><strong>{money(totalPaid)}</strong></article><article><span>Remaining balance</span><strong>{money(Math.max(0, totalDue - totalPaid))}</strong></article></div>
    <div className="student-toolbar"><div className="student-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search student, mobile or class"/></div><select aria-label="Filter payment status" value={filter} onChange={e => setFilter(e.target.value)}><option>All</option><option>Full Paid</option><option>Partial</option><option>Pending</option></select></div>
    {receiptError && <p className="student-form-error" role="alert">{receiptError}</p>}
    <div className="student-list-card"><div className="student-list-heading"><div><h2>Student fee status</h2><p>{filtered.length} of {students.length} student records</p></div><span><Wallet size={15}/> Fee register</span></div>
      {filtered.length ? <div className="fee-record-list">{filtered.map(student => {
        const total = dueTotal(student)
        const paid = student.paidAmount || 0
        const balance = Math.max(0, total - paid)
        return <article className="fee-record" key={student.id}><div className="fee-record-main"><div className="fee-student-avatar"><IndianRupee size={18}/></div><div><strong>{student.name}</strong><span>{student.className} · {student.batch} · {student.mobile}</span></div></div><div className="fee-record-numbers"><div><small>Total fee</small><strong>{money(total)}</strong></div><div><small>Paid</small><strong>{money(paid)}</strong></div><div><small>Balance</small><strong className={balance ? 'fee-balance' : 'fee-cleared'}>{money(balance)}</strong></div></div><div className="fee-record-actions"><span className={'fee-status ' + statusOf(student).toLowerCase().replace(' ', '-')}>{statusOf(student)}</span><button className="student-add-button" onClick={() => { setPaying(student.id); setAmount(''); setError('') }} disabled={!balance}>Add payment</button></div>
          {!!student.paymentHistory?.length && <div className="fee-payment-history"><strong><ReceiptText size={15}/> Payment receipts</strong>{[...student.paymentHistory].reverse().map(payment => <div className="fee-history-row" key={payment.id}><span>{new Date(payment.date).toLocaleDateString('en-IN')} · {payment.mode} · {money(payment.amount)}</span><div className="fee-history-actions"><button className="secondary-button" onClick={() => downloadReceipt(student, payment)}><Download size={14}/> Receipt PDF</button><button className="secondary-button" onClick={() => deletePayment(student, payment)}>Delete</button></div></div>)}</div>}
          {paying === student.id && <div className="fee-payment-form"><label className="student-field">Payment amount (₹)<input type="number" min="1" max={balance} value={amount} onChange={e => setAmount(e.target.value)} placeholder={'Up to ' + balance}/></label><label className="student-field">Payment mode<select value={mode} onChange={e => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Bank transfer</option></select></label><button className="student-add-button" onClick={() => recordPayment(student)}>Save payment & get receipt</button><button className="secondary-button" onClick={() => setPaying(null)}>Cancel</button></div>}
        </article>
      })}</div> : <div className="student-empty"><div><Wallet size={23}/></div><strong>{students.length ? 'No matching fee records' : 'No students added yet'}</strong><span>Add students first; their class fee will appear here.</span></div>}
    </div>
    {error && <p className="student-form-error" role="alert">{error}</p>}
    <p className="student-local-note">Payment details stay in Firebase. Receipt PDFs are generated only when you share them; no receipt PDF is uploaded to Firebase.</p>
  </section>
}
