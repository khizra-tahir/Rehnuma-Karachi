/* Everything that talks to Firebase is in this file. app.js never calls Firebase directly. */
export const VERSION = '8'; // the same number is in index.html, app.js and sw.js
import { initializeApp } from './firebase-app.js';
import { getAuth, initializeAuth, inMemoryPersistence, signInAnonymously, signInWithEmailAndPassword, signOut, updateProfile } from './firebase-auth.js';
import { getFirestore, collection, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, getDocsFromServer, limit, writeBatch } from './firebase-firestore.js';

// If the settings are missing or pasted wrongly, the app still opens and says that setup is not finished.
const { firebaseConfig = {} } = await import('./firebase-config.js').catch(() => ({}));
export const ready = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId) && !JSON.stringify(firebaseConfig).includes('PASTE_HERE');

// Two separate connections, so a department can sign in on a phone without losing that phone's public reports.
let publicAuth, publicDb, deskAuth, deskDb;
if (ready) {
  const publicApp = initializeApp(firebaseConfig, 'public');
  const deskApp = initializeApp(firebaseConfig, 'department');
  publicAuth = getAuth(publicApp);
  publicDb = getFirestore(publicApp);
  deskAuth = getAuth(deskApp);
  deskDb = getFirestore(deskApp);
}

// Department accounts use these made-up emails. The access code is the Firebase password and is never stored here.
const departmentEmail = category => `${category}@rehnuma-karachi.example`;

const CODE_START = { saaf: 'SAAF', paani: 'PANI', safar: 'SAFAR', mehfooz: 'MEHFOOZ', bijli: 'BIJLI', khidmat: 'KHIDMAT' };
const newCode = category => `${CODE_START[category]}-${1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000}`;

const problem = code => Object.assign(new Error(code), { code });
const withTimeout = work => Promise.race([work, new Promise((_, no) => { setTimeout(() => no(problem('slow')), 20000); })]);

// There are three statuses: new, in_progress, completed. Both sides read them through this one list.
// Reports from older versions: "progress" means in_progress, "resolved" means completed, and any other old status means new.
const STATUS_OF = { in_progress: 'in_progress', progress: 'in_progress', completed: 'completed', resolved: 'completed' };
const TIME_FIELD = { in_progress: 'progressAt', completed: 'completedAt' };
function toReport(snapshot) {
  const d = snapshot.data({ serverTimestamps: 'estimate' });
  const time = t => (t ? t.toMillis() : null);
  return { ...d, code: snapshot.id, status: STATUS_OF[d.status] || 'new', createdAt: time(d.createdAt), progressAt: time(d.progressAt), completedAt: time(d.completedAt || d.resolvedAt) };
}
// A live listener. Firebase stops a listener for good after an error, so this starts it again after 5 seconds.
// It also starts again when the app comes back from the background, because phones can cut the connection there.
function watch(makeQuery, onReports, onError) {
  let stop = () => {}, retry, hiddenAt = 0;
  const start = () => {
    clearTimeout(retry);
    stop();
    const failed = e => { onError(e); retry = setTimeout(start, 5000); };
    try { stop = listen(makeQuery(), onReports, failed); } catch (e) { failed(e); }
  };
  const cameBack = () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 10000) start();
  };
  document.addEventListener('visibilitychange', cameBack);
  start();
  return () => { clearTimeout(retry); stop(); document.removeEventListener('visibilitychange', cameBack); };
}
const listen = (q, onReports, onError) => onSnapshot(q, s => {
  // Skip the empty first answer that comes from this phone when there is no internet.
  if (s.metadata.fromCache && s.empty) return;
  // The second value says if this is the full answer from Firebase, not a part saved on this phone.
  onReports(s.docs.filter(d => !(d.metadata.hasPendingWrites && d.data().createdAt === null)).map(toReport).sort((a, b) => b.createdAt - a.createdAt), !s.metadata.fromCache);
}, onError);

/* ---------- Public ---------- */
// Firebase saves the public user inside this browser, so it is the same person after the app is closed.
// This also asks the browser not to clear that saved user when the phone is low on space.
const keepUser = () => { navigator.storage?.persist?.().catch(() => {}); };
export async function publicName() {
  if (!ready) return null;
  await publicAuth.authStateReady();
  return publicAuth.currentUser?.displayName || null;
}
export async function joinPublic(name) {
  await publicAuth.authStateReady();
  if (!publicAuth.currentUser) await signInAnonymously(publicAuth);
  await updateProfile(publicAuth.currentUser, { displayName: name });
  keepUser();
}
export const watchMyReports = (onReports, onError) =>
  watch(() => query(collection(publicDb, 'reports'), where('owner', '==', publicAuth.currentUser.uid)), onReports, onError);

// The tracking code is also the document id. If a code is already taken, the rules refuse it and we try another.
export async function sendReport(report) {
  for (let tries = 1; ; tries += 1) {
    const code = newCode(report.category);
    try {
      await withTimeout(setDoc(doc(publicDb, 'reports', code), {
        ...report, owner: publicAuth.currentUser.uid, name: report.name || publicAuth.currentUser.displayName, status: 'new', createdAt: serverTimestamp()
      }));
      return code;
    } catch (e) {
      if (e.code !== 'permission-denied' || tries === 5) throw e;
    }
  }
}
export const signOutPublic = async () => { if (ready) await signOut(publicAuth); };
export const removeReport = code => withTimeout(deleteDoc(doc(publicDb, 'reports', code)));

/* ---------- Department ---------- */
async function linkedTo(auth, db) {
  const d = await getDoc(doc(db, 'departments', auth.currentUser.uid));
  return d.exists() ? d.data().category : null;
}
const myCategory = () => linkedTo(deskAuth, deskDb);
export async function departmentCategory() {
  if (!ready) return null;
  await deskAuth.authStateReady();
  return deskAuth.currentUser ? myCategory() : null;
}
export async function signInDepartment(category, accessCode) {
  await signInWithEmailAndPassword(deskAuth, departmentEmail(category), accessCode);
  if (await myCategory() !== category) {
    await signOut(deskAuth);
    throw problem('not-linked');
  }
}
export const signOutDepartment = async () => { if (ready) await signOut(deskAuth); };
export const watchDepartment = (category, onReports, onError) =>
  watch(() => query(collection(deskDb, 'reports'), where('category', '==', category)), onReports, onError);
export const setStatus = (code, status) =>
  withTimeout(updateDoc(doc(deskDb, 'reports', code), { status, [TIME_FIELD[status]]: serverTimestamp() }));

/* ---------- Reset Demo ---------- */
// The reset code is the password of a separate admin account. It is typed each time, never stored,
// and the rules let only that account delete everybody's reports. Messages are part of each report, so they go too.
let adminAuth, adminDb;
export async function resetAll(resetCode) {
  if (!adminAuth) {
    const adminApp = initializeApp(firebaseConfig, 'admin');
    adminAuth = initializeAuth(adminApp, { persistence: inMemoryPersistence });
    adminDb = getFirestore(adminApp);
  }
  await withTimeout(signInWithEmailAndPassword(adminAuth, departmentEmail('admin'), resetCode));
  try {
    if (await withTimeout(linkedTo(adminAuth, adminDb)) !== 'admin') throw problem('not-linked');
    for (;;) {
      const found = await withTimeout(getDocsFromServer(query(collection(adminDb, 'reports'), limit(200))));
      if (found.empty) return;
      // Small groups of 20, because Firestore limits how much the rules may check in one go.
      const groups = [];
      for (let i = 0; i < found.docs.length; i += 20) groups.push(found.docs.slice(i, i + 20));
      await withTimeout(Promise.all(groups.map(group => {
        const batch = writeBatch(adminDb);
        group.forEach(d => batch.delete(d.ref));
        return batch.commit();
      })));
    }
  } finally {
    await signOut(adminAuth);
  }
}
