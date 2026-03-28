// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB7bOLc_5dbSU2tfm-jB9tBjwA2j9svzaQ",
  authDomain: "snappad-36320.firebaseapp.com",
  projectId: "snappad-36320",
  storageBucket: "snappad-36320.firebasestorage.app",
  messagingSenderId: "423175370445",
  appId: "1:423175370445:web:eef76a048ee780d46f5b84"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);