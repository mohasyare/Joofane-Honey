// ============================================================
//  JOOFANE MARKETPLACE — CONFIGURATION
//  1. Paste your Firebase web config below (Firebase console →
//     Project settings → Your apps → Web app → SDK setup).
//  2. Leave it empty to run the built-in DEMO mode (data is saved
//     only in this browser) — handy for testing the design.
// ============================================================
export const firebaseConfig = {
  apiKey: "AIzaSyDpIRbigwR3w1W6sgEppj_FDGwTprMr7u8",
  authDomain: "glossy-caldron-rnzsc.firebaseapp.com",
  projectId: "glossy-caldron-rnzsc",
  storageBucket: "glossy-caldron-rnzsc.firebasestorage.app",
  messagingSenderId: "876056639622",
  appId: "1:876056639622:web:7e23fb6b6f3c31d3a07907",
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
