/* ===== Manzil – SETTINGS (edit this file only) ===== */

// 👇 Firebase config: replace this whole block with the one Firebase shows you
const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "000000000000",
  appId: "PASTE_APP_ID"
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
