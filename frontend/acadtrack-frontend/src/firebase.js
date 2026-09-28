import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: "AIzaSyDQ2WFW4gWN2GSxh5JB_xMrC8lCPG5Uaos",
  authDomain: "acadtrack-kdu.firebaseapp.com",
  projectId: "acadtrack-kdu",
  storageBucket: "acadtrack-kdu.firebasestorage.app",
  messagingSenderId: "401124569351",
  appId: "1:401124569351:web:2a2b95436f892add9915a2"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;