import { useMemo, useState } from 'react'
import { IndianRupee, Search, Wallet } from 'lucide-react'
import { useCloudCollection } from './lib/useCloudCollection'

type FeeStudent = {
  id: string; name: string; mobile: string; className: string; batch: string
  feeType: 'Monthly' | 'Yearly' | 'Course'; feeAmount: number; totalCourseFee: number
  paidAmount: number; paymentHistory?: { id: string; amount: number; date: string; mode: string }[]
}
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
const dueTotal = (s: FeeStudent) => s.feeType === 'Course' ? s.totalCourseFee : s.feeAmount
const statusOf = (s: FeeStudent) => s.paidAmount >= dueTotal(s) ? 'Full Paid' : s.paidAmount > 0 ? 'Partial' : 'Pending'

export default function FeesManagement() {
  const { items: students, save: saveStudentCloud, loading, error: cloudError } = useCloudCollection<FeeStudent>('students')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [paying, setPaying] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('Cash')
  const [error, setError] = useState('')

  const filtered = useMemo(() => students.filter(student => {
    const q = query.toLowerCase().trim()
    const match = !q || student.name.toLowerCase().includes(q) || student.mobile.includes(q) || student.className.toLowerCase().includes(q)
    return match && (filter === 'All' || statusOf(student) === filter)
  }), [students, query, filter])
  const totalDue = students.reduce((sum, student) => sum + dueTotal(student), 0)
  const totalPaid = students.reduce((sum, student) => sum + (student.paidAmount || 0), 0)

  async function recordPayment(student: FeeStudent) {
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) { setError('Enter a payment amount greater than zero.'); return }
    const payment = { id: crypto.randomUUID(), amount: value, date: new Date().toISOString(), mode }
    const updated = students.map(item => item.id === student.id ? { ...item, paidAmount: (item.paidAmount || 0) + value, paymentHistory: [...(item.paymentHistory || []), payment] } : item)
    const changed = updated.find(item => item.id === student.id)
    if (!changed) return
    try {
      await saveStudentCloud(changed)
      setError('')
      setPaying(null)
      setAmount('')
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
    <div className="student-list-card"><div className="student-list-heading"><div><h2>Student fee status</h2><p>{filtered.length} of {students.length} student records</p></div><span><Wallet size={15}/> Fee register</span></div>
      {filtered.length ? <div className="fee-record-list">{filtered.map(student => {
        const total = dueTotal(student)
        const paid = student.paidAmount || 0
        const balance = Math.max(0, total - paid)
        return <article className="fee-record" key={student.id}><div className="fee-record-main"><div className="fee-student-avatar"><IndianRupee size={18}/></div><div><strong>{student.name}</strong><span>{student.className} · {student.batch} · {student.mobile}</span></div></div><div className="fee-record-numbers"><div><small>Total fee</small><strong>{money(total)}</strong></div><div><small>Paid</small><strong>{money(paid)}</strong></div><div><small>Balance</small><strong className={balance ? 'fee-balance' : 'fee-cleared'}>{money(balance)}</strong></div></div><div className="fee-record-actions"><span className={'fee-status ' + statusOf(student).toLowerCase().replace(' ', '-')}>{statusOf(student)}</span><button className="student-add-button" onClick={() => { setPaying(student.id); setAmount(''); setError('') }} disabled={!balance}>Add payment</button></div>
          {paying === student.id && <div className="fee-payment-form"><label className="student-field">Payment amount (₹)<input type="number" min="1" max={balance} value={amount} onChange={e => setAmount(e.target.value)} placeholder={'Up to ' + balance}/></label><label className="student-field">Payment mode<select value={mode} onChange={e => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Bank transfer</option></select></label><button className="student-add-button" onClick={() => recordPayment(student)}>Save payment</button><button className="secondary-button" onClick={() => setPaying(null)}>Cancel</button></div>}
        </article>
      })}</div> : <div className="student-empty"><div><Wallet size={23}/></div><strong>{students.length ? 'No matching fee records' : 'No students added yet'}</strong><span>Add students first; their class fee will appear here.</span></div>}
    </div>
    {error && <p className="student-form-error" role="alert">{error}</p>}
    <p className="student-local-note">Status is calculated automatically: Full Paid, Partial or Pending. Payment records are saved to the signed-in Firebase account.</p>
  </section>
}
