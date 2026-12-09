export type FeeType = 'Monthly' | 'Yearly' | 'Course'

export type ClassPlan = {
  id: string
  name: string
  feeType: FeeType
  feeAmount: number
  batches: string[]
}

export const CLASS_PLANS_KEY = 'cwp-coaching-diary:class-plans:v1'

export function loadClassPlans(): ClassPlan[] {
  try {
    const raw = window.localStorage.getItem(CLASS_PLANS_KEY)
    return raw ? JSON.parse(raw) as ClassPlan[] : []
  } catch {
    return []
  }
}

export function saveClassPlans(plans: ClassPlan[]): boolean {
  try {
    window.localStorage.setItem(CLASS_PLANS_KEY, JSON.stringify(plans))
    return true
  } catch {
    return false
  }
}
