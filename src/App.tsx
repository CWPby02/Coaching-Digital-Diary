import { useState } from 'react'
import {
  Activity, Bell, BookOpen, CalendarDays, ChevronRight, CircleHelp,
  ClipboardList, Download, IndianRupee, LayoutDashboard, Menu, Search,
  Settings, ShieldCheck, Users, Wallet, X,
} from 'lucide-react'
import { isFirebaseConfigured } from './lib/firebase'
import StudentManagement from './StudentManagement'

type Section = 'Overview' | 'Students' | 'Fees' | 'Reminders' | 'Reports' | 'Settings'

const navigation: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Students', icon: Users },
  { label: 'Fees', icon: Wallet },
  { label: 'Reminders', icon: Bell },
  { label: 'Reports', icon: ClipboardList },
  { label: 'Settings', icon: Settings },
]

function App() {
  const [active, setActive] = useState<Section>('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')

  return (
    <div className="app-shell">
      {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><BookOpen size={21} strokeWidth={2.2} /></div>
          <div><strong>Digital Diary</strong><span>COACHING MANAGEMENT</span></div>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="nav-list">
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={18} /><span>{label}</span>{label === 'Reminders' && <i className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card"><ShieldCheck size={18} /><div><strong>Private workspace</strong><span>For coaching records</span></div></div>
          <div className="version">COACHING DIGITAL DIARY <span>v0.1.0</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button menu-trigger" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
          <div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{active}</strong></div>
          <div className="topbar-actions">
            <div className="status-pill"><span className={isFirebaseConfigured ? 'status-green' : 'status-muted'} />{isFirebaseConfigured ? 'Cloud configured' : 'Setup mode'}</div>
            <button className="icon-button notification-button" aria-label="Reminders" onClick={() => setActive('Reminders')}><Bell size={19} /></button>
          </div>
        </header>

        <div className="page-content">
          {active === 'Overview' ? (
            <>
              <section className="welcome-row">
                <div><div className="eyebrow">COACHING OVERVIEW</div><h1>Your coaching, <em>in order.</em></h1><p>A clear view of student records and fee activity.</p></div>
                <div className="date-chip"><CalendarDays size={16} /> Digital diary</div>
              </section>

              <section className="stats-grid" aria-label="Coaching summary">
                <article className="stat-card"><div className="stat-top"><span>Total students</span><span className="stat-icon blue"><Users size={18} /></span></div><div className="stat-value">—</div><div className="stat-foot">Student records will appear here</div></article>
                <article className="stat-card"><div className="stat-top"><span>Fees collected</span><span className="stat-icon green"><IndianRupee size={18} /></span></div><div className="stat-value">—</div><div className="stat-foot">Total recorded payments</div></article>
                <article className="stat-card"><div className="stat-top"><span>Pending fees</span><span className="stat-icon amber"><Wallet size={18} /></span></div><div className="stat-value">—</div><div className="stat-foot">Outstanding student balances</div></article>
                <article className="stat-card"><div className="stat-top"><span>Due reminders</span><span className="stat-icon violet"><Bell size={18} /></span></div><div className="stat-value">—</div><div className="stat-foot">Upcoming and overdue payments</div></article>
              </section>

              <section className="content-grid">
                <article className="panel students-panel">
                  <div className="panel-heading"><div><h2>Student directory</h2><p>Your student list will be available here.</p></div><button className="text-action" onClick={() => setActive('Students')}>View directory <ChevronRight size={15} /></button></div>
                  <div className="empty-state"><div className="empty-icon"><Users size={23} /></div><strong>No student records yet</strong><span>Once student management is added, records will appear in this space.</span><button className="primary-button" onClick={() => setActive('Students')}>Explore student section</button></div>
                </article>
                <article className="panel reminders-panel">
                  <div className="panel-heading"><div><h2>Fee reminders</h2><p>Monthly, yearly and course dues.</p></div><span className="soft-label">AUTOMATION</span></div>
                  <div className="reminder-empty"><div className="calendar-art"><CalendarDays size={22} /></div><strong>Nothing due yet</strong><span>Due dates and pending balances will be summarized here.</span></div>
                  <div className="reminder-note"><Activity size={16} /><span>Reminder scheduling will be configured in a later phase.</span></div>
                </article>
              </section>

              <section className="setup-banner"><div className="setup-symbol"><ShieldCheck size={20} /></div><div><strong>Foundation is ready for the next phase</strong><span>Student data, fee plans and secure Firebase access will be connected step by step.</span></div><span className="setup-tag">PHASE 1</span></section>
            </>
          ) : active === 'Students' ? (
            <StudentManagement />
          ) : (
            <section className="section-placeholder">
              <div className="placeholder-icon">{(() => { const Icon = navigation.find(item => item.label === active)?.icon ?? CircleHelp; return <Icon size={25} /> })()}</div>
              <div className="eyebrow">COACHING DIGITAL DIARY</div>
              <h1>{active}</h1>
              <p>This section is planned and will be built in the next development phase.</p>
              {active === 'Students' && <div className="search-box"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search student records (coming soon)" /><button onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button></div>}
              {active === 'Reports' && <div className="placeholder-detail"><Download size={18} /> PDF and spreadsheet exports will be added after fee records are ready.</div>}
              {active === 'Settings' && <div className="placeholder-detail"><ShieldCheck size={18} /> Database access and backup settings will be configured before real student data is entered.</div>}
              <button className="secondary-button" onClick={() => setActive('Overview')}>Back to overview</button>
            </section>
          )}
          <footer className="footer"><span>Coaching Digital Diary</span><span>Built for clear, careful record-keeping</span></footer>
        </div>
      </main>
    </div>
  )
}

export default App
