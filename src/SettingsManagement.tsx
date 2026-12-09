import { useEffect, useState, type FormEvent } from 'react'
import { Clock3, Plus, Settings2, Trash2 } from 'lucide-react'
import { loadClassPlans, saveClassPlans, type ClassPlan, type FeeType } from './lib/coachingConfig'

export default function SettingsManagement() {
  const [plans, setPlans] = useState<ClassPlan[]>(loadClassPlans)
  const [name, setName] = useState('')
  const [feeType, setFeeType] = useState<FeeType>('Monthly')
  const [feeAmount, setFeeAmount] = useState('')
  const [batchText, setBatchText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { saveClassPlans(plans) }, [plans])

  function addClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const batches = Array.from(new Set(batchText.split(',').map(value => value.trim()).filter(Boolean)))
    if (!name.trim() || Number(feeAmount) <= 0 || batches.length === 0) {
      setError('Class name, a valid fee and at least one batch time are required.')
      return
    }
    if (plans.some(plan => plan.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('This class is already added.')
      return
    }
    setPlans(current => [...current, { id: crypto.randomUUID(), name: name.trim(), feeType, feeAmount: Number(feeAmount), batches }])
    setName('')
    setFeeAmount('')
    setBatchText('')
    setError('')
  }

  return <section className="student-workspace">
    <div className="student-page-heading"><div><span className="student-kicker">COACHING CONFIGURATION</span><h1>Settings</h1><p>Set each class fee and its available batch timings once.</p></div></div>
    <form className="student-form-card class-setup-form" onSubmit={addClass}>
      <div className="student-form-title"><div><h2><Settings2 size={17}/> Class & fee setup</h2><p>These settings will automatically fill the student registration form.</p></div></div>
      <div className="student-form-grid class-setup-grid">
        <label className="student-field">Class name *<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Class 12" required /></label>
        <label className="student-field">Fee type *<select value={feeType} onChange={e => setFeeType(e.target.value as FeeType)}><option value="Monthly">Monthly</option><option value="Yearly">Yearly</option><option value="Course">Course</option></select></label>
        <label className="student-field">Fee amount (₹) *<input type="number" min="1" value={feeAmount} onChange={e => setFeeAmount(e.target.value)} placeholder="e.g. 2500" required /></label>
        <label className="student-field class-batch-input">Batch times *<input value={batchText} onChange={e => setBatchText(e.target.value)} placeholder="e.g. 7:00 AM, 4:00 PM, 6:00 PM" required /><small>Separate multiple batch times with commas.</small></label>
      </div>
      {error && <p className="student-form-error" role="alert">{error}</p>}
      <div className="student-form-actions"><span>Saved on this device. Use sample data until secure cloud access is ready.</span><button type="submit" className="student-add-button"><Plus size={16}/> Save class setup</button></div>
    </form>
    <div className="student-list-card class-plan-list">
      <div className="student-list-heading"><div><h2>Configured classes</h2><p>{plans.length} class plan{plans.length === 1 ? '' : 's'} available</p></div><span><Clock3 size={15}/> Batch timings</span></div>
      {plans.length ? <div className="class-plan-grid">{plans.map(plan => <article className="class-plan-card" key={plan.id}><div className="class-plan-top"><div><strong>{plan.name}</strong><span>{plan.feeType} fee · ₹{plan.feeAmount.toLocaleString('en-IN')}</span></div><button type="button" aria-label={'Delete ' + plan.name} onClick={() => setPlans(current => current.filter(item => item.id !== plan.id))}><Trash2 size={16}/></button></div><div className="class-batch-list">{plan.batches.map(batch => <span key={batch}><Clock3 size={13}/>{batch}</span>)}</div></article>)}</div> : <div className="student-empty"><div><Settings2 size={23}/></div><strong>No class setup yet</strong><span>Add a class, fee and its batch timings above.</span></div>}
    </div>
    <p className="student-local-note">Class plans are currently stored on this device only. Existing student records will not be changed automatically if you later edit a class plan.</p>
  </section>
}
