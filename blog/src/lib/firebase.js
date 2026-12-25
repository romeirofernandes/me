import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Loaded on demand (see views.js and LiveCursors.jsx) so firebase never sits in
// the first download.
const app = initializeApp(__FIREBASE_CONFIG__); // filled in by vite.config.js

export const db = getFirestore(app);
export { app };
export * from "firebase/firestore";
