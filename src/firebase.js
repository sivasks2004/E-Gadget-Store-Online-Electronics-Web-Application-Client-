import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage"


const firebaseConfig = {
  apiKey: "AIzaSyDJVAYlvwEIzwXQIohDZsn6S227Akl8o8c",
  authDomain: "festive-crackers-booking.firebaseapp.com",
  databaseURL: "https://festive-crackers-booking-default-rtdb.firebaseio.com",
  projectId: "festive-crackers-booking",
  storageBucket: "festive-crackers-booking.firebasestorage.app",
  messagingSenderId: "378231794749",
  appId: "1:378231794749:web:667a62af17d3e3fc74ce54",
  measurementId: "G-6DRR1J8MBH"
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const storage = getStorage(app);

export { app, db, auth, storage }
