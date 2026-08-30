import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBlEKOIRpeyfVOVj__z-yUNiGfPdY6q81M",
  authDomain: "redvsblue-9e069.firebaseapp.com",
  projectId: "redvsblue-9e069",
  storageBucket: "redvsblue-9e069.firebasestorage.app",
  messagingSenderId: "845142469715",
  appId: "1:845142469715:web:cbd8135cc4aee70821aaa6",
  measurementId: "G-V9QSN45W1P"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
