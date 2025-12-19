import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAEiPZ99jRJ5m8Xsx1rcLsubVvvQ7EAZpY",
  authDomain: "almni-english.firebaseapp.com",
  projectId: "almni-english",
  storageBucket: "almni-english.firebasestorage.app",
  messagingSenderId: "832809658274",
  appId: "1:832809658274:web:96ae11700231a014b474fb"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
