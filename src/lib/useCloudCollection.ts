import { useCallback, useEffect, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from './firebase'

export type CloudRecord = { id: string }

export function useCloudCollection<T extends CloudRecord>(collectionName: string) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let stopRecords: (() => void) | undefined
    const stopAuth = onAuthStateChanged(auth, user => {
      stopRecords?.()
      if (!user) {
        setItems([])
        setLoading(false)
        return
      }
      setLoading(true)
      const records = collection(db, 'users', user.uid, collectionName)
      stopRecords = onSnapshot(records, snapshot => {
        setItems(snapshot.docs.map(item => ({ ...item.data(), id: item.id }) as T))
        setLoading(false)
        setError('')
      }, () => {
        setError('Cloud data could not be loaded. Check Firestore Rules and your connection.')
        setLoading(false)
      })
    })
    return () => {
      stopRecords?.()
      stopAuth()
    }
  }, [collectionName])

  const save = useCallback(async (record: T) => {
    const user = auth.currentUser
    if (!user) throw new Error('Please sign in again.')
    await setDoc(doc(db, 'users', user.uid, collectionName, record.id), record)
  }, [collectionName])

  const remove = useCallback(async (id: string) => {
    const user = auth.currentUser
    if (!user) throw new Error('Please sign in again.')
    await deleteDoc(doc(db, 'users', user.uid, collectionName, id))
  }, [collectionName])

  return { items, loading, error, save, remove }
}
