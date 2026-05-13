import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getFirestore, isFirestoreAvailable } from './firebase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');

function ensureDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function readJson(file, fallback) {
  ensureDir();
  const p = path.join(dataDir, file);
  if (!fs.existsSync(p)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, obj) {
  ensureDir();
  const p = path.join(dataDir, file);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
}

// ============================================================================
// USERS (Firebase Firestore ou JSON local)
// ============================================================================

export async function loadUsers() {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const snapshot = await db.collection('users').get({ timeout: 30000 });
      const users = [];
      let maxId = 0;
      
      snapshot.forEach((doc) => {
        const user = doc.data();
        users.push(user);
        const id = parseInt(user.id, 10);
        if (id > maxId) maxId = id;
      });
      
      return { users, nextId: maxId + 1 };
    } catch (error) {
      console.error('Erro ao carregar users do Firestore:', error);
      return readJson('users.json', { users: [], nextId: 1 });
    }
  }
  return readJson('users.json', { users: [], nextId: 1 });
}

export async function saveUsers(state) {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const batch = db.batch();
      
      // Deletar todos os users antigos
      const snapshot = await db.collection('users').get({ timeout: 30000 });
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      // Adicionar novos users
      for (const user of state.users) {
        const docRef = db.collection('users').doc(user.id);
        batch.set(docRef, user);
      }
      
      await batch.commit({ timeout: 30000 });
    } catch (error) {
      console.error('Erro ao salvar users no Firestore:', error);
      writeJson('users.json', state);
    }
  } else {
    writeJson('users.json', state);
  }
}

// ============================================================================
// SESSIONS (Firebase Firestore ou JSON local)
// ============================================================================

export async function loadSessions() {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const snapshot = await db.collection('sessions').get({ timeout: 30000 });
      const sessions = [];
      
      snapshot.forEach((doc) => {
        sessions.push(doc.data());
      });
      
      return { sessions };
    } catch (error) {
      console.error('Erro ao carregar sessions do Firestore:', error);
      return readJson('sessions.json', { sessions: [] });
    }
  }
  return readJson('sessions.json', { sessions: [] });
}

export async function saveSessions(state) {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const batch = db.batch();
      
      // Deletar todas as sessions antigas
      const snapshot = await db.collection('sessions').get({ timeout: 30000 });
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      // Adicionar novas sessions
      for (const session of state.sessions) {
        const docRef = db.collection('sessions').doc(session.id);
        batch.set(docRef, session);
      }
      
      await batch.commit({ timeout: 30000 });
    } catch (error) {
      console.error('Erro ao salvar sessions no Firestore:', error);
      writeJson('sessions.json', state);
    }
  } else {
    writeJson('sessions.json', state);
  }
}

// ============================================================================
// PROGRESS (Firebase Firestore ou JSON local)
// ============================================================================

export async function loadProgress(userId) {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const doc = await db.collection('progress').doc(userId).get({ timeout: 30000 });
      
      if (doc.exists) {
        return doc.data();
      }
      return null;
    } catch (error) {
      console.error('Erro ao carregar progress do Firestore:', error);
      return null;
    }
  }
  
  // Fallback: localStorage
  const store = readJson('progress.json', { items: [] });
  return store.items.find((item) => item.userId === userId) || null;
}

export async function saveProgress(userId, progressData) {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      await db.collection('progress').doc(userId).set(
        {
          userId,
          ...progressData,
          updatedAt: new Date().toISOString(),
        },
        { merge: true, timeout: 30000 },
      );
    } catch (error) {
      console.error('Erro ao salvar progress no Firestore:', error);
      // Fallback: salvar localmente
      const store = readJson('progress.json', { items: [] });
      const index = store.items.findIndex((item) => item.userId === userId);
      if (index >= 0) {
        store.items[index] = { userId, ...progressData };
      } else {
        store.items.push({ userId, ...progressData });
      }
      writeJson('progress.json', store);
    }
  } else {
    // Armazenamento local apenas
    const store = readJson('progress.json', { items: [] });
    const index = store.items.findIndex((item) => item.userId === userId);
    if (index >= 0) {
      store.items[index] = { userId, ...progressData };
    } else {
      store.items.push({ userId, ...progressData });
    }
    writeJson('progress.json', store);
  }
}

// Manter compatibilidade com a API antiga
export async function loadProgressStore() {
  return readJson('progress.json', { items: [] });
}

export async function saveProgressStore(state) {
  writeJson('progress.json', state);
}

// ============================================================================
// COURSES (Firebase Firestore ou JSON local)
// ============================================================================

export async function getAllCourses() {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const snapshot = await db.collection('cursos').get();
      const courses = [];
      snapshot.forEach((doc) => {
        courses.push({ id: doc.id, ...doc.data() });
      });
      return courses;
    } catch (error) {
      console.error('Erro ao carregar cursos do Firestore:', error);
      // Fallback: dados locais
      return readJson('courses.json', []);
    }
  } else {
    // Armazenamento local apenas
    return readJson('courses.json', []);
  }
}

export async function getCourse(courseId) {
  if (isFirestoreAvailable()) {
    try {
      const db = getFirestore();
      const doc = await db.collection('cursos').doc(courseId).get();
      if (doc.exists) {
        return { id: doc.id, ...doc.data() };
      }
      return null;
    } catch (error) {
      console.error('Erro ao carregar curso do Firestore:', error);
      // Fallback: dados locais
      const courses = readJson('courses.json', []);
      return courses.find((course) => course.id === courseId) || null;
    }
  } else {
    // Armazenamento local apenas
    const courses = readJson('courses.json', []);
    return courses.find((course) => course.id === courseId) || null;
  }
}

