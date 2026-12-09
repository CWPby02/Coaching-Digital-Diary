import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Firebase web configuration identifies this client app. It is not an Admin SDK key.
// Protect the project with Authentication, Firestore Security Rules, and API restrictions.
const firebaseConfig = {
  apiKey: 'AIzaSyApTfRLHWcuk3cgb6KoaippuqlLuNCDS_k',
  authDomain: 'coaching-digital-diary.firebaseapp.com',
  projectId: 'coaching-digital-diary',
  storageBucket: 'coaching-digital-diary.firebasestorage.app',
  messagingSenderId: '671533182034',
  appId: '1:671533182034:web:f6ca90887618bf8a6e838b',
}

export const firebaseApp = getApps()[0] ?? initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)
export const db = getFirestore(firebaseApp)
export const isFirebaseConfigured = true
