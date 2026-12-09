import { useState, type FormEvent, useRef } from 'react'
import { Clock3, Pencil, Plus, Save, Settings2, Trash2, X, Download, Upload, Database } from 'lucide-react'
import { type ClassPlan, type FeeType } from './lib/coachingConfig'
import { useCloudCollection } from './lib/useCloudCollection'
import { downloadTextFile } from './lib/downloadFile'

export default function SettingsManagement() {
  const { items: plans, save: savePlan, remove: removePlan, loading, error: cloudError } = useCloudCollection<ClassPlan>('classPlans')
  const [name, setName] = useState('')
  const [feeType, setFeeType] = useState<FeeType>('Monthly')
  const [feeAmount, setFeeAmount] = useState('')
  const [batchText, setBatchText] = useState('')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const { items: students, save: saveStudent } = useCloudCollection<any>('students')
  const fileInput = useRef<HTMLInputElement>(null)
  const [backupMessage, setBackupMessage] = useState('')
  async function createBackup() {
    const payload = { app: 'Coaching Digital Diary', version: 1, createdAt: new Date().toISOString(), classPlans: plans, students }
    await downloadTextFile('coaching-diary-backup.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;')
    setBackupMessage('Backup file generated. Keep it somewhere safe.')
  }
  async function restoreBackup(file?: File) {
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (data.app !== 'Coaching Digital Diary' || !Array.isArray(data.classPlans) || !Array.isArray(data.students)) throw new Error('Invalid backup')
      if (!window.confirm('Restore will add or update records from this backup. Existing records not present in the file will remain. Continue?')) return
      for (const plan of data.classPlans) await savePlan(plan)
      for (const student of data.students) await saveStudent(student)
      setBackupMessage('Restore complete. Backup records were merged into your account.')
    } catch { setBackupMessage('Restore failed. Choose a valid Coaching Digital Diary backup JSON.') }
    if (fileInput.current) fileInput.current.value = ''
  }

  function startEdit(plan: ClassPlan) {
    setEditingId(plan.id)
    setName(plan.name)
    setFeeType(plan.feeType)
    setFeeAmount(String(plan.feeAmount))
    setBatchText(plan.batches.join(', '))
    setError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setName('')
    setFeeType('Monthly')
    setFeeAmount('')
    setBatchText('')
    setError('')
  }

  async function addClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const batches = Array.from(new Set(batchText.split(',').map(value => value.trim()).filter(Boolean)))
    if (!name.trim() || Number(feeAmount) <= 0 || batches.length === 0) {
      setError('Class name, a valid fee and at least one batch time are required.')
      return
    }
    if (plans.some(plan => plan.id !== editingId && plan.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('This class is already added.')
      return
    }
    const plan: ClassPlan = { id: editingId ?? crypto.randomUUID(), name: name.trim(), feeType, feeAmount: Number(feeAmount), batches }
    try {
      await savePlan(plan)
      cancelEdit()
    } catch {
      setError('Could not save class settings to cloud. Check your connection and Firestore Rules.')
    }
  }

  return <section className="student-workspace">
    <div className="student-page-heading"><div><span className="student-kicker">COACHING CONFIGURATION</span><h1>Settings</h1><p>Set each class fee and its available batch timings once.</p></div></div>
    {cloudError && <p className="student-form-error" role="alert">{cloudError}</p>}
    {loading && <p className="student-local-note">Loading class settings from cloud…</p>}
    <form className="student-form-card class-setup-form" onSubmit={addClass}>
      <div className="student-form-title"><div><h2><Settings2 size={17}/> {editingId ? 'Edit class & fee setup' : 'Class & fee setup'}</h2><p>{editingId ? 'Update the fee and batch timings for this class.' : 'These settings will automatically fill the student registration form.'}</p></div></div>
      <div className="student-form-grid class-setup-grid">
        <label className="student-field">Class name *<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Class 12" required /></label>
        <label className="student-field">Fee type *<select value={feeType} onChange={e => setFeeType(e.target.value as FeeType)}><option value="Monthly">Monthly</option><option value="Yearly">Yearly</option><option value="Course">Course</option></select></label>
        <label className="student-field">Fee amount (₹) *<input type="number" min="1" value={feeAmount} onChange={e => setFeeAmount(e.target.value)} placeholder="e.g. 2500" required /></label>
        <label className="student-field class-batch-input">Batch times *<input value={batchText} onChange={e => setBatchText(e.target.value)} placeholder="e.g. 7:00 AM, 4:00 PM, 6:00 PM" required /><small>Separate multiple batch times with commas.</small></label>
      </div>
      {error && <p className="student-form-error" role="alert">{error}</p>}
      <div className="student-form-actions"><span>Saved to your signed-in Firebase account.</span>{editingId && <button type="button" className="secondary-button" onClick={cancelEdit}><X size={15}/> Cancel</button>}<button type="submit" className="student-add-button">{editingId ? <><Save size={16}/> Update class</> : <><Plus size={16}/> Save class setup</>}</button></div>
    </form>
    <div className="student-list-card class-plan-list">
      <div className="student-list-heading"><div><h2>Configured classes</h2><p>{plans.length} class plan{plans.length === 1 ? '' : 's'} available</p></div><span><Clock3 size={15}/> Batch timings</span></div>
      {plans.length ? <div className="class-plan-grid">{plans.map(plan => <article className="class-plan-card" key={plan.id}><div className="class-plan-top"><div><strong>{plan.name}</strong><span>{plan.feeType} fee · ₹{plan.feeAmount.toLocaleString('en-IN')}</span></div><div className="class-plan-controls"><button type="button" aria-label={'Edit ' + plan.name} title="Edit class" onClick={() => startEdit(plan)}><Pencil size={15}/></button><button type="button" aria-label={'Delete ' + plan.name} title="Delete class" onClick={async () => { try { await removePlan(plan.id); if (editingId === plan.id) cancelEdit() } catch { setError('Could not delete this class from cloud.') } }}><Trash2 size={16}/></button></div></div><div className="class-batch-list">{plan.batches.map(batch => <span key={batch}><Clock3 size={13}/>{batch}</span>)}</div></article>)}</div> : <div className="student-empty"><div><Settings2 size={23}/></div><strong>No class setup yet</strong><span>Add a class, fee and its batch timings above.</span></div>}
    </div>
    <div className="student-list-card" style={{marginTop:16,padding:16}}><div className="student-list-heading"><div><h2><Database size={16}/> Data backup &amp; restore</h2><p>Download a copy of your classes and student/payment records.</p></div></div><div className="student-form-actions"><button type="button" className="secondary-button" onClick={createBackup}><Download size={15}/> Download backup</button><button type="button" className="student-add-button" onClick={() => fileInput.current?.click()}><Upload size={15}/> Restore backup</button><input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={e => restoreBackup(e.target.files?.[0])}/></div>{backupMessage &amp;&amp; <p className="student-local-note" role="status">{backupMessage}</p>}<p className="student-local-note">Restore merges matching IDs and adds missing records; it does not delete existing records. Backup files contain student and payment details, so store them securely.</p></div>
    <p className="student-local-note">Class plans are stored in Firebase. Editing a class plan does not automatically rewrite existing student fee snapshots.</p>
  </section>
}
