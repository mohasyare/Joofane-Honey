// ============================================================
//  JOOFANE MARKETPLACE — CONFIGURATION
//  1. Paste your Firebase web config below (Firebase console →
//     Project settings → Your apps → Web app → SDK setup).
//  2. Leave it empty to run the built-in DEMO mode (data is saved
//     only in this browser) — handy for testing the design.
// ============================================================
export const firebaseConfig = {
  apiKey: "AIzaSyDjPSLXFOK2eGtg9JbsX_8O48YG619Q50Q",
  authDomain: "hooyo-honey.firebaseapp.com",
  projectId: "hooyo-honey",
  storageBucket: "hooyo-honey.firebasestorage.app",
  messagingSenderId: "282147791038",
  appId: "1:282147791038:web:4ed5ca83ebb44ac2633eef",
  measurementId: "G-DH5JNK8Y32",
};

// Region where your Cloud Functions are deployed (see functions/index.js)
export const functionsRegion = 'europe-west1';

// Firebase App Check (blocks bots and fake apps). Create a reCAPTCHA v3
// key in the Google reCAPTCHA admin console and paste the SITE key here.
export const appCheckSiteKey = '';

export const APP = {
  name: 'JOOFANE',
  sub: 'HONEY',
  tagline: 'Pure Somali honey · shipped worldwide',
  storeId: 's_store',   // the store's shop document id in Firestore
  // Main store details shown in the footer (fill in your real ones)
  address: 'KM4, Maka Al-Mukarama Road, Mogadishu, Somalia',
  mapQuery: 'KM4 Maka Al-Mukarama Road Mogadishu',
  phone: '',            // e.g. '+252 61 xxx xxxx'
  email: '',            // e.g. 'info@yourdomain.com'
  hours: 'Saturday – Thursday 8:00 AM – 10:00 PM · Friday 3:00 PM – 10:00 PM',
  supportWhatsApp: '',  // e.g. '252610000000' (no +) — shows the green WhatsApp button
  defaultCountry: 'SO',
  defaultCurrency: 'USD',
};
