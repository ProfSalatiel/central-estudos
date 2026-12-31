// Pedaço do Firebase que o Ganbá usa (login Google + banco). Gerado com esbuild: npm run vendor
export { initializeApp } from "firebase/app";
export { getAuth, connectAuthEmulator, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithCredential, onAuthStateChanged, signOut, deleteUser, reauthenticateWithPopup, reauthenticateWithCredential, browserLocalPersistence, setPersistence } from "firebase/auth";
export { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, getDocs, collection, writeBatch, deleteDoc, serverTimestamp } from "firebase/firestore/lite";
