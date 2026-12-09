// Subscribers live in firestore at newsletter_subscribers. Firebase loads on demand.
const firestore = () => import("./firebase");
const COLLECTION = "newsletter_subscribers";

export const isEmail = (value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

/** Resolves to "subscribed" or "already". */
export async function subscribe(email) {
  const { db, collection, query, where, getDocs, addDoc, serverTimestamp } = await firestore();
  const existing = await getDocs(query(collection(db, COLLECTION), where("email", "==", email)));
  if (!existing.empty) return "already";
  await addDoc(collection(db, COLLECTION), { email, subscribedAt: serverTimestamp() });
  return "subscribed";
}

/** Resolves to "removed" or "missing". */
export async function unsubscribe(email) {
  const { db, collection, query, where, getDocs, deleteDoc } = await firestore();
  const found = await getDocs(query(collection(db, COLLECTION), where("email", "==", email)));
  if (found.empty) return "missing";
  await Promise.all(found.docs.map((entry) => deleteDoc(entry.ref)));
  return "removed";
}

export async function subscribers() {
  const { db, collection, getDocs } = await firestore();
  const snapshot = await getDocs(collection(db, COLLECTION));
  return snapshot.docs.map((entry) => ({ id: entry.id, email: entry.data().email }));
}
