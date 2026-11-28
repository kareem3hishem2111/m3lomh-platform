import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const firebaseConfig = {
  apiKey: "AIzaSyAwJrSpk0fTJZHIA56m77tYPSyb9-1BT6M",
  authDomain: "m3lomh-cyber.firebaseapp.com",
  projectId: "m3lomh-cyber",
  storageBucket: "m3lomh-cyber.firebasestorage.app",
  messagingSenderId: "1026943976292",
  appId: "1:1026943976292:web:e893cf599c9422f8d27071",
  measurementId: "G-8K3QZPXM56"
};

const app = initializeApp(firebaseConfig);

// App Check: put your reCAPTCHA v3 site key below to enable it (safe no-op until then).
const RECAPTCHA_SITE_KEY = 'RECAPTCHA_SITE_KEY_HERE';
try {
  if (RECAPTCHA_SITE_KEY && RECAPTCHA_SITE_KEY !== 'RECAPTCHA_SITE_KEY_HERE') {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js');
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
} catch (e) { console.warn('App Check disabled:', e && e.message); }

export const db = getFirestore(app);
export const auth = getAuth(app);
