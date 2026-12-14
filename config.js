/* ===== Manzil – SETTINGS (edit this file only) ===== */

// 👇 Firebase config: replace this whole block with the one Firebase shows you
const firebaseConfig = {
  apiKey: "AIzaSyDbAEl0_ELCuflb939eTFhRbFdQGMCtZm0",
  authDomain: "manzil-65266.firebaseapp.com",
  projectId: "manzil-65266",
  storageBucket: "manzil-65266.firebasestorage.app",
  messagingSenderId: "882359940011",
  appId: "1:882359940011:web:5463d290850c24989158ee"
};

const CFG = {
  FIREBASE: firebaseConfig,
  ADMIN_USER: 'admin',
  ADMIN_EMAIL: 'admin@manzil.app',   // do not change (must match the Firestore rules)
  ADMIN_NUMBER: '919999999999',      // WhatsApp number: country code + number, no "+"

  // Cards on the home screen. icon = emoji OR image file in the repo (e.g. 'images.png').
  // Links for each card are set in the Admin Panel, not here.
  ITEMS: [
    { name: 'PW', icon: 'images.png', tag: 'POPULAR' },
    { name: 'SELECTION WAY', icon: 'images2.png', tag: 'POPULAR' },
    { name: 'Service Three', icon: '🗝️' },
    { name: 'Service Four', icon: '💬' }
  ]
};
