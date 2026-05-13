import admin from 'firebase-admin';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carregar credenciais do Firebase (serviceAccountKey.json)
// Para obter essa chave, vá a https://console.firebase.google.com > Project Settings > Service Accounts > Generate New Private Key
const credentialsPath = path.join(__dirname, '..', 'serviceAccountKey.json');
const credentialsEnv = process.env.GOOGLE_SERVICE_ACCOUNT;

let db;

export function initializeFirebase() {
  try {
    let serviceAccount;

    if (credentialsEnv) {
      serviceAccount = JSON.parse(credentialsEnv);
      console.log('ℹ️ Firebase credentials carregadas de GOOGLE_SERVICE_ACCOUNT');
    } else if (fs.existsSync(credentialsPath)) {
      serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
      console.log('ℹ️ Firebase credentials carregadas de serviceAccountKey.json');
    }

    if (serviceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      
      db = admin.firestore();
      // Configurar timeouts globais para operações Firestore
      db.settings({ ignoreUndefinedProperties: true });
      console.log('✅ Firebase Firestore conectado com sucesso (database padrão)');
      return;
    }

    console.warn('⚠️ Nenhuma credencial Firebase encontrada. Use armazenamento local por enquanto.');
    console.warn(`📍 Coloque serviceAccountKey.json em: ${credentialsPath} ou defina GOOGLE_SERVICE_ACCOUNT`);
  } catch (error) {
    console.error('❌ Erro ao inicializar Firebase:', error.message);
  }
}

export function getFirestore() {
  return db;
}

export function isFirestoreAvailable() {
  return db !== undefined && db !== null;
}
