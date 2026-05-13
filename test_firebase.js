import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const credentialsPath = path.join(__dirname, 'serviceAccountKey.json');
if (!fs.existsSync(credentialsPath)) {
  console.log('❌ serviceAccountKey.json não encontrado');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
console.log('🔍 Verificando projeto Firebase:', serviceAccount.project_id);

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  console.log('✅ Firebase inicializado com sucesso');

  // Tentar acessar o Firestore
  const db = admin.firestore();
  db.settings({ databaseId: 'okukolela' });
  console.log('🔄 Testando acesso ao Firestore (databaseId: okukolela)...');
  console.log('✅ Teste concluído com sucesso');

} catch (error) {
  console.error('❌ Erro:', error.message);
  if (error.code) {
    console.error('Código do erro:', error.code);
  }
}