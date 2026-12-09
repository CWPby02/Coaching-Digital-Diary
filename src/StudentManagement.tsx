import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { loadLocalData, saveLocalData } from './lib/localStorage'
import { loadClassPlans, type FeeType } from './lib/coachingConfig'
import { ArrowLeft, ChevronRight, Plus, Search, UserRound, Users, X } from 'lucide-react'

type StudentStatus = 'Active' | 'Completed' | 'Left'
type Student = {
  id: string; name: string; mobile: string; father: string; dob: string; className: string
  batch: string; joiningYear: string; aadhaarLast4: string; feeType: FeeType; feeAmount: number
  courseDuration: string; courseStart: string; courseEnd: string; admissionFee: number
  totalCourseFee: number; paidAmount: number; paymentHistory?: { id: string; amount: number; date: string; mode: string }[]; status: StudentStatus; createdAt: string
}
const emptyForm = {
  name: '', mobile: '', father: '', dob: '', className: '', batch: '', joiningYear: '2026-2027',
  aadhaar: '', feeType: 'Monthly' as FeeType, feeAmount: '', courseDuration: '',
  courseStart: '', courseEnd: '', admissionFee: '', totalCourseFee: '', paidAmount: '',
}
const STUDENTS_STORAGE_KEY = 'cwp-coaching-diary:students:v1'
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

export default function StudentManagement() {
  const [students, setStudents] = useState<Student[]>(() => loadLocalData<Student[]>(STUDENTS_STORAGE_KEY, []))
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState<Student | null>(null)
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [error, setError] = useState('')
  const [storageWarning, setStorageWarning] = useState('')
  const classPlans = useMemo(() => loadClassPlans(), [])
  const selectedClassPlan = classPlans.find(plan => plan.name === form.className)

  useEffect(() => {
    const result = saveLocalData(STUDENTS_STORAGE_KEY, students)
    setStorageWarning(result ? '' : 'Could not save on this device. Check browser storage space or settings.')
  }, [students])

  const classes = useMemo(() => Array.from(new Set(students.map(s => s.className).filter(Boolean))), [students])
  const filtered = students.filter(s => {
    const q = query.trim().toLowerCase()
    const matchesQuery = !q || s.name.toLowerCase().includes(q) || s.mobile.includes(q) || s.father.toLowerCase().includes(q)
    return matchesQuery && (classFilter === 'All' || s.className === classFilter) && (statusFilter === 'All' || s.status === statusFilter)
  })

  function update<K extends keyof typeof emptyForm>(key: K, value: typeof emptyForm[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }
  function saveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!form.name.trim() || !/^\d{10}$/.test(form.mobile) || !form.father.trim() || !form.className.trim() || !form.batch.trim() || !form.aadhaar.trim()) {
      setError('Name, valid 10-digit mobile, father name, class, batch and Aadhaar are required.')
      return
    }
    if (!/^\d{12}$/.test(form.aadhaar.replace(/\s/g, ''))) {
      setError('Aadhaar number must contain 12 digits.')
      return
    }
    const { aadhaar, ...safeForm } = form
    const student: Student = {
      ...safeForm, id: crypto.randomUUID(), aadhaarLast4: aadhaar.replace(/\s/g, '').slice(-4),
      feeAmount: Number(form.feeAmount || 0), admissionFee: Number(form.admissionFee || 0),
      totalCourseFee: Number(form.totalCourseFee || 0), paidAmount: Number(form.paidAmount || 0),
      status: 'Active', createdAt: new Date().toISOString(),
    }
    setStudents(prev => [student, ...prev])
    setForm(emptyForm)
    setShowForm(false)
  }
  const field = (label: string, key: keyof typeof emptyForm, type = 'text', required = false, placeholder = '') => (
    <label className="student-field">{label}{required && <i>*</i>}
      <input type={type} value={String(form[key])} placeholder={placeholder} required={required}
        onChange={e => update(key, e.target.value as never)} />
    </label>
  )

  if (selected) {
    const balance = selected.feeType === 'Course' ? Math.max(0, selected.totalCourseFee - selected.paidAmount) : selected.feeAmount
    return <section className="student-workspace">
      <button className="student-back" onClick={() => setSelected(null)}><ArrowLeft size={16}/> Back to directory</button>
      <div className="student-profile-head"><div className="student-avatar"><UserRound size={25}/></div><div><span className="student-kicker">STUDENT PROFILE</span><h1>{selected.name}</h1><p>{selected.className} · {selected.batch || 'Batch not set'} · {selected.status}</p></div></div>
      <div className="student-profile-grid">
        <article className="student-card"><h3>Personal information</h3><dl>
          <dt>Mobile number</dt><dd>{selected.mobile}</dd><dt>Father's name</dt><dd>{selected.father}</dd>
          <dt>Date of birth</dt><dd>{selected.dob || '—'}</dd><dt>Joining year</dt><dd>{selected.joiningYear}</dd>
          <dt>Aadhaar number</dt><dd>•••• •••• {selected.aadhaarLast4}</dd>
        </dl></article>
        <article className="student-card"><h3>Fee plan</h3><dl>
          <dt>Fee type</dt><dd>{selected.feeType}</dd>
          {selected.feeType === 'Course' ? <><dt>Course duration</dt><dd>{selected.courseDuration || '—'}</dd><dt>Course dates</dt><dd>{selected.courseStart || '—'} to {selected.courseEnd || '—'}</dd><dt>Total course fee</dt><dd>{money(selected.totalCourseFee)}</dd><dt>Admission fee</dt><dd>{money(selected.admissionFee)}</dd><dt>Paid amount</dt><dd>{money(selected.paidAmount)}</dd><dt>Remaining</dt><dd className="student-balance">{money(balance)}</dd></> : <><dt>{selected.feeType} fee</dt><dd>{money(selected.feeAmount)}</dd></>}
        </dl></article>
      </div>
      <p className="student-local-note">Preview records are saved on this device. Only the last four Aadhaar digits are saved; full Aadhaar is not stored.</p>
    </section>
  }

  return <section className="student-workspace">
    <div className="student-page-heading"><div><span className="student-kicker">RECORD MANAGEMENT</span><h1>Students</h1><p>Register learners and keep their coaching details organized.</p></div><button className="student-add-button" onClick={() => { setShowForm(v => !v); setError('') }}><Plus size={17}/>{showForm ? 'Close form' : 'Add student'}</button></div>
    {showForm && <form className="student-form-card" onSubmit={saveStudent}>
      <div className="student-form-title"><div><h2>New student record</h2><p>Fields marked * are required.</p></div><button type="button" className="student-close" onClick={() => setShowForm(false)} aria-label="Close"><X size={18}/></button></div>
      <div className="student-form-grid">
        {field('Student name', 'name', 'text', true, 'Full name')}
        {field('Mobile number', 'mobile', 'tel', true, '10-digit number')}
        {field("Father's name", 'father', 'text', true, 'Father / guardian name')}
        {field('Date of birth', 'dob', 'date')}
        <label className="student-field">Class<i>*</i><select value={form.className} required onChange={e => {
          const plan = classPlans.find(item => item.name === e.target.value)
          setForm(prev => ({ ...prev, className: e.target.value, batch: '', feeType: plan?.feeType ?? prev.feeType, feeAmount: plan ? String(plan.feeAmount) : '', totalCourseFee: plan?.feeType === 'Course' ? String(plan.feeAmount) : prev.totalCourseFee }))
        }}><option value="">Select class</option>{classPlans.map(plan => <option key={plan.id} value={plan.name}>{plan.name}</option>)}</select>{!classPlans.length && <small>Add classes in Settings first.</small>}</label>
        <label className="student-field">Batch time<i>*</i><select value={form.batch} required disabled={!selectedClassPlan} onChange={e => update('batch', e.target.value)}><option value="">Select batch</option>{selectedClassPlan?.batches.map(batch => <option key={batch}>{batch}</option>)}</select><small>Only timings for the selected class are shown.</small></label>
        <label className="student-field">Joining year<select value={form.joiningYear} onChange={e => update('joiningYear', e.target.value)}><option>2026-2027</option><option>2026-2028</option><option>2027-2028</option><option>2027-2029</option></select></label>
        <label className="student-field">Aadhaar number<i>*</i><input inputMode="numeric" maxLength={12} value={form.aadhaar} placeholder="12 digits" onChange={e => update('aadhaar', e.target.value.replace(/\D/g, '').slice(0, 12))}/><small>Only last four digits will be shown in the profile preview.</small></label>
      </div>
      <div className="student-fee-section"><div><h3>Assigned fee</h3><p>Fee type and amount are filled from the selected class settings.</p></div><div className="assigned-fee"><strong>{form.feeType}</strong><b>{form.feeAmount ? money(Number(form.feeAmount)) : '—'}</b><small>{selectedClassPlan ? 'Auto-filled from ' + selectedClassPlan.name : 'Select a class to load its fee'}</small></div></div>
      {form.feeType === 'Course' && <div className="student-form-grid fee-fields">{field('Course duration', 'courseDuration', 'text', true, 'e.g. 6 months')}{field('Course start date', 'courseStart', 'date', true)}{field('Course end date', 'courseEnd', 'date', true)}{field('Admission fee (₹)', 'admissionFee', 'number')}{field('Total course fee (₹)', 'totalCourseFee', 'number', true)}{field('Paid amount (₹)', 'paidAmount', 'number')}</div>}
      {error && <p className="student-form-error" role="alert">{error}</p>}
      <div className="student-form-actions"><span>Saved on this device only. Use test data until secure Firebase is ready.</span><button type="submit" className="student-add-button">Save preview record</button></div>
    </form>}
    {storageWarning && <p className="student-form-error" role="alert">{storageWarning}</p>}
    <div className="student-toolbar"><div className="student-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, mobile or father name"/></div>
      <select aria-label="Filter by class" value={classFilter} onChange={e => setClassFilter(e.target.value)}><option>All</option>{classes.map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All</option><option>Active</option><option>Completed</option><option>Left</option></select>
    </div>
    <div className="student-list-card"><div className="student-list-heading"><div><h2>Student directory</h2><p>{students.length} preview record{students.length === 1 ? '' : 's'} in this session</p></div><span><Users size={15}/> {filtered.length} shown</span></div>
      {filtered.length ? <div className="student-table-wrap"><table className="student-table"><thead><tr><th>Student</th><th>Class / Batch</th><th>Fee plan</th><th>Status</th><th></th></tr></thead><tbody>{filtered.map(s => <tr key={s.id}><td><strong>{s.name}</strong><small>{s.mobile}</small></td><td>{s.className}<small>{s.batch || 'Batch not set'}</small></td><td>{s.feeType}<small>{s.feeType === 'Course' ? money(s.totalCourseFee) : money(s.feeAmount)}</small></td><td><span className="student-status">{s.status}</span></td><td><button className="student-view" onClick={() => setSelected(s)}>View <ChevronRight size={14}/></button></td></tr>)}</tbody></table></div> :
        <div className="student-empty"><div><Users size={23}/></div><strong>{students.length ? 'No matching students' : 'No student records yet'}</strong><span>{students.length ? 'Try changing the search or filters.' : 'Add a student to preview the directory and profile.'}</span>{!students.length && <button onClick={() => setShowForm(true)} className="student-add-button"><Plus size={16}/> Add first student</button>}</div>}
    </div>
    <p className="student-local-note">Privacy note: Full Aadhaar is used only while this form is open and is not saved. Only its last four digits are stored locally. Use dummy data until Firebase security is configured.</p>
  </section>
}
