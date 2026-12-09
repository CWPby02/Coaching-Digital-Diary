import { useState } from 'react'
import { jsPDF } from 'jspdf'
import {
  Bell, CalendarDays, ChartNoAxesCombined, ChevronRight,
  CircleAlert, Download, House, IndianRupee, Plus, Settings, ShieldCheck,
  Users, WalletCards,
} from 'lucide-react'
import StudentManagement from './StudentManagement'
import FeesManagement from './FeesManagement'
import SettingsManagement from './SettingsManagement'
import { useCloudCollection } from './lib/useCloudCollection'
import { downloadTextFile, downloadBlobFile } from './lib/downloadFile'

type Section = 'Home' | 'Students' | 'Fees' | 'Reminders' | 'Reports' | 'Settings'
type Student = {
  id: string; name: string; mobile: string; className: string; batch: string
  feeType: 'Monthly' | 'Yearly' | 'Course'; feeAmount: number; totalCourseFee: number
  paidAmount: number; status: 'Active' | 'Completed' | 'Left'
  courseEnd?: string; paymentHistory?: { id: string; amount: number; date: string; mode: string }[]
}
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
const feeTotal = (s: Student) => s.feeType === 'Course' ? (s.totalCourseFee || 0) : (s.feeAmount || 0)
const nav: { id: Section; label: string; icon: typeof House }[] = [
  { id: 'Home', label: 'Home', icon: House },
  { id: 'Students', label: 'Students', icon: Users },
  { id: 'Fees', label: 'Fees', icon: WalletCards },
  { id: 'Reminders', label: 'Due', icon: Bell },
  { id: 'Reports', label: 'Reports', icon: ChartNoAxesCombined },
  { id: 'Settings', label: 'Settings', icon: Settings },
]

function App() {
  const [active, setActive] = useState<Section>('Home')
  const { items: students, loading, error: cloudError } = useCloudCollection<Student>('students')
  const activeStudents = students.filter(s => s.status === 'Active')
  const totalDue = activeStudents.reduce((sum, s) => sum + feeTotal(s), 0)
  const totalPaid = activeStudents.reduce((sum, s) => sum + (s.paidAmount || 0), 0)
  const pending = activeStudents.filter(s => feeTotal(s) > (s.paidAmount || 0))
  const dueAmount = Math.max(0, totalDue - totalPaid)

  async function exportCsv() {
    const rows = [
      ['Student', 'Mobile', 'Class', 'Batch', 'Fee Type', 'Total Fee', 'Paid', 'Balance', 'Status'],
      ...students.map(s => [s.name, s.mobile, s.className, s.batch, s.feeType, feeTotal(s), s.paidAmount || 0, Math.max(0, feeTotal(s) - (s.paidAmount || 0)), s.status]),
    ]
    const csv = rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')).join('\n')
    try {
      await downloadTextFile('coaching-diary-report.csv', csv, 'text/csv;charset=utf-8;')
    } catch (error) {
      console.error('CSV export failed:', error)
      window.alert('Report export nahi ho paya. Please try again.')
    }
  }

  async function exportPdf() {
    try {
      const doc = new jsPDF({ orientation: 'landscape' })
      doc.setFontSize(18)
      doc.text('Coaching Student Fee Register', 14, 18)
      doc.setFontSize(9)
      doc.text('Generated: ' + new Date().toLocaleString('en-IN'), 14, 26)
      const headers = ['Student', 'Mobile', 'Class', 'Batch', 'Fee Type', 'Total', 'Paid', 'Balance', 'Status']
      const widths = [42, 25, 24, 25, 22, 24, 24, 24, 22]
      let y = 38
      const drawRow = (values: string[], header = false) => {
        let x = 14
        doc.setFont(header ? 'helvetica' : 'helvetica', header ? 'bold' : 'normal')
        doc.setFontSize(8)
        values.forEach((value, i) => {
          doc.text(String(value).slice(0, 24), x + 1, y)
          x += widths[i]
        })
        y += 8
        if (header) doc.setDrawColor(180, 190, 205)
        doc.line(14, y - 4, 221, y - 4)
      }
      drawRow(headers, true)
      students.forEach(s => {
        if (y > 190) { doc.addPage(); y = 18 }
        drawRow([s.name, s.mobile, s.className, s.batch, s.feeType, String(feeTotal(s)), String(s.paidAmount || 0), String(Math.max(0, feeTotal(s) - (s.paidAmount || 0))), s.status])
      })
      await downloadBlobFile('coaching-diary-report.pdf', doc.output('blob'))
    } catch (error) {
      console.error('PDF export failed:', error)
      window.alert('PDF report export nahi ho paya. Please try again.')
    }
  }

  async function exportSvg() {
    const xmlEntities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
    const escapeXml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, ch => xmlEntities[ch] || ch)
    const rowHeight = 34
    const height = 150 + Math.max(1, students.length) * rowHeight
    const rows = students.map((s, i) => {
      const y = 146 + i * rowHeight
      const values = [s.name, s.mobile, s.className, s.batch, s.feeType, money(feeTotal(s)), money(s.paidAmount || 0), money(Math.max(0, feeTotal(s) - (s.paidAmount || 0))), s.status]
      const x = [28, 245, 365, 475, 590, 690, 805, 920, 1050]
      return values.map((v, j) => `<text x="${x[j]}" y="${y}" font-size="13" fill="#17243a">${escapeXml(v)}</text>`).join('') + `<line x1="24" y1="${y + 10}" x2="1170" y2="${y + 10}" stroke="#e5e9ef"/>`
    }).join('')
    const labels = ['Student', 'Mobile', 'Class', 'Batch', 'Type', 'Total Fee', 'Paid', 'Balance', 'Status']
    const lx = [28, 245, 365, 475, 590, 690, 805, 920, 1050]
    const header = labels.map((v, i) => `<text x="${lx[i]}" y="122" font-size="13" font-weight="700" fill="#ffffff">${v}</text>`).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}"><rect width="1200" height="${height}" fill="#f7f8fa"/><rect width="1200" height="76" fill="#17243a"/><text x="28" y="34" font-size="23" font-weight="700" fill="#ffffff">Coaching Student Fee Register</text><text x="28" y="58" font-size="12" fill="#d7dfeb">Generated ${escapeXml(new Date().toLocaleString('en-IN'))} · ${students.length} records</text><rect x="16" y="96" width="1168" height="38" rx="5" fill="#263b5b"/>${header}${rows || '<text x="28" y="165" font-size="14" fill="#17243a">No student records</text>'}</svg>`
    try {
      await downloadTextFile('coaching-diary-report.svg', svg, 'image/svg+xml;charset=utf-8;')
    } catch (error) {
      console.error('SVG export failed:', error)
      window.alert('SVG report export nahi ho paya. Please try again.')
    }
  }

  return (
    <div className="mobile-app-shell">
      <header className="app-topbar">
        <div className="app-brand"><img className="app-brand-logo" src={`${import.meta.env.BASE_URL}cp-digital-diary-logo.webp`} alt="CP Digital Diary logo"/><div><strong>CP Digital Diary</strong><small>COACHING MANAGER</small></div></div>
        <button className="app-top-icon" aria-label="Open due reminders" onClick={() => setActive('Reminders')}><Bell size={20}/>{pending.length > 0 && <i/>}</button>
      </header>
      <main className="app-screen" key={active}>
        {cloudError && <p className="student-form-error" role="alert">{cloudError}</p>}
        {loading && <p className="student-local-note">Syncing your coaching records…</p>}
        {active === 'Home' && <section className="home-screen">
          <div className="home-greeting"><div><span className="app-eyebrow">COACHING OVERVIEW</span><h1>Your coaching,<br/><em>in control.</em></h1><p>Here is today's record summary.</p></div><div className="home-date"><CalendarDays size={17}/><span>{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</span></div></div>
          <div className="home-stats">
            <article className="home-stat"><span className="home-stat-icon blue"><Users size={18}/></span><small>Active students</small><strong>{activeStudents.length}</strong><span className="stat-hint">Registered learners</span></article>
            <article className="home-stat"><span className="home-stat-icon green"><IndianRupee size={18}/></span><small>Collected</small><strong>{money(totalPaid)}</strong><span className="stat-hint">Recorded payments</span></article>
            <article className="home-stat"><span className="home-stat-icon amber"><WalletCards size={18}/></span><small>Balance</small><strong>{money(dueAmount)}</strong><span className="stat-hint">Outstanding amount</span></article>
            <article className="home-stat"><span className="home-stat-icon violet"><Bell size={18}/></span><small>Pending accounts</small><strong>{pending.length}</strong><span className="stat-hint">Need fee follow-up</span></article>
          </div>
          <div className="app-section-heading"><div><h2>Quick actions</h2><p>Common coaching tasks</p></div></div>
          <div className="quick-actions">
            <button onClick={() => setActive('Students')}><span><Plus size={19}/></span><strong>Add student</strong><small>New registration</small></button>
            <button onClick={() => setActive('Fees')}><span><IndianRupee size={19}/></span><strong>Record fee</strong><small>Update payment</small></button>
            <button onClick={() => setActive('Reminders')}><span><Bell size={19}/></span><strong>Due list</strong><small>Pending accounts</small></button>
          </div>
          <div className="app-section-heading recent-heading"><div><h2>Fee follow-up</h2><p>Students with an outstanding balance</p></div><button onClick={() => setActive('Fees')}>See all <ChevronRight size={15}/></button></div>
          <div className="home-due-list">{pending.slice(0,4).map(s => <div className="home-due-row" key={s.id}><span className="mini-avatar">{s.name.slice(0,1).toUpperCase()}</span><div><strong>{s.name}</strong><small>{s.className} · {s.batch}</small></div><b>{money(Math.max(0, feeTotal(s) - (s.paidAmount || 0)))}</b></div>)}{!pending.length && <div className="app-empty"><ShieldCheck size={25}/><strong>All clear</strong><span>No outstanding balances in active records.</span></div>}</div>
          <div className="app-data-note"><ShieldCheck size={16}/><span>Connected to your signed-in Firebase cloud account.</span></div>
        </section>}
        {active === 'Students' && <StudentManagement/>}
        {active === 'Fees' && <FeesManagement/>}
        {active === 'Settings' && <SettingsManagement/>}
        {active === 'Reminders' && <section className="utility-screen">
          <div className="utility-heading"><span className="app-eyebrow">PAYMENT FOLLOW-UP</span><h1>Due reminders</h1><p>Accounts that still have an outstanding balance.</p></div>
          <div className="reminder-summary"><div><small>Pending students</small><strong>{pending.length}</strong></div><div><small>Total balance</small><strong>{money(dueAmount)}</strong></div></div>
          <div className="utility-list">{pending.map(s => <article className="reminder-card" key={s.id}><div className="reminder-card-top"><span className="mini-avatar">{s.name.slice(0,1).toUpperCase()}</span><div><strong>{s.name}</strong><small>{s.className} · {s.batch}</small></div><span className="due-chip"><CircleAlert size={13}/> Due</span></div><div className="reminder-card-bottom"><span>{s.feeType} fee · {s.mobile}</span><strong>{money(Math.max(0, feeTotal(s) - (s.paidAmount || 0)))}</strong></div><button onClick={() => setActive('Fees')}>Record payment <ChevronRight size={14}/></button></article>)}{!pending.length && <div className="app-empty"><ShieldCheck size={28}/><strong>No pending balances</strong><span>New due accounts will appear here.</span></div>}</div>
          <p className="app-data-note"><Bell size={15}/><span>This is an in-app due list, not an automatic phone notification. Background reminders need a separate tested notification setup.</span></p>
        </section>}
        {active === 'Reports' && <section className="utility-screen">
          <div className="utility-heading"><span className="app-eyebrow">COACHING INSIGHTS</span><h1>Reports</h1><p>Review totals and export a student fee register.</p></div>
          <div className="report-summary"><article><Users size={19}/><small>Total records</small><strong>{students.length}</strong></article><article><IndianRupee size={19}/><small>Total collected</small><strong>{money(totalPaid)}</strong></article><article><WalletCards size={19}/><small>Outstanding</small><strong>{money(dueAmount)}</strong></article></div>
          <div className="report-export-card"><div className="export-icon"><Download size={22}/></div><div><strong>Student fee register</strong><p>Export student, class, fee, paid and balance details. Aadhaar is excluded.</p><div className="report-export-actions"><button onClick={exportCsv}><Download size={15}/> CSV</button><button onClick={exportPdf}><Download size={15}/> PDF</button><button onClick={exportSvg}><Download size={15}/> SVG</button></div></div></div>
          <div className="report-note"><ShieldCheck size={17}/><span>Reports exclude Aadhaar details. On Android, choose a save destination from the share sheet.</span></div>
        </section>}
      </main>
      <nav className="bottom-navigation" aria-label="Main navigation">
        {nav.map(({id,label,icon:Icon}) => <button key={id} className={active === id ? 'bottom-nav-item active' : 'bottom-nav-item'} onClick={() => setActive(id)} aria-current={active === id ? 'page' : undefined}><span className="bottom-nav-icon"><Icon size={20} strokeWidth={active === id ? 2.4 : 1.9}/>{id === 'Reminders' && pending.length > 0 && <i/>}</span><small>{label}</small></button>)}
      </nav>
    </div>
  )
}
export default App
