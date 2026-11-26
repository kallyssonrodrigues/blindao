// Armazenamento com Firebase: funciona offline (cache no celular) e sincroniza quando há internet.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager,
  doc, setDoc, deleteDoc, collection, onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYbpG9lARPfYk_1W9XvlSMtvX4U0ktDro",
  authDomain: "blindao-169f5.firebaseapp.com",
  projectId: "blindao-169f5",
  storageBucket: "blindao-169f5.firebasestorage.app",
  messagingSenderId: "28532364336",
  appId: "1:28532364336:web:57e8032219f2b6092a89f5"
};

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() })
});

export const store = {
  kind: "firebase",
  onAuth(cb) { return onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)); },
  signUp(email, pw) { return createUserWithEmailAndPassword(auth, email, pw); },
  signIn(email, pw) { return signInWithEmailAndPassword(auth, email, pw); },
  signOut() { return signOut(auth); },
  resetPw(email) { return sendPasswordResetEmail(auth, email); },
  watchProfile(uid, cb) {
    return onSnapshot(doc(db, "users", uid), { includeMetadataChanges: true },
      s => cb(s.exists() ? s.data() : null, s.metadata.hasPendingWrites),
      e => console.error(e));
  },
  saveProfile(uid, data) { return setDoc(doc(db, "users", uid), data, { merge: true }); },
  watchCol(uid, col, cb) {
    return onSnapshot(collection(db, "users", uid, col), { includeMetadataChanges: true },
      s => cb(s.docs.map(d => ({ id: d.id, ...d.data() })), s.metadata.hasPendingWrites),
      e => console.error(e));
  },
  // Gravações não esperam o servidor: ficam no celular e sobem quando houver internet.
  put(uid, col, id, data) { setDoc(doc(db, "users", uid, col, id), data).catch(e => console.error(e)); },
  del(uid, col, id) { deleteDoc(doc(db, "users", uid, col, id)).catch(e => console.error(e)); }
};
