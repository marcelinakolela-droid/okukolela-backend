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
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: 'https://okukolela.firebaseio.com'
});

const db = admin.firestore();
// Remover databaseId personalizado para compatibilidade

async function populateFirestore() {
  try {
    console.log('🔄 Populando Firestore com dados de teste...');

    // Criar curso
    const cursoRef = await db.collection('cursos').add({
      curso: 'Umbundu Básico',
      linguaOrigem: 'Português',
      linguaDestino: 'Umbundu',
      descricao: 'Curso básico de Umbundu para iniciantes',
      nivel: 'Básico',
      criadoEm: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('✅ Curso criado:', cursoRef.id);

    // Criar lições
    const licoes = [
      {
        titulo: 'Saudações essenciais',
        objetivo: 'Aprender saudações básicas em Umbundu',
        nivel: '1',
        ordem: 1,
        cursoId: cursoRef.id
      },
      {
        titulo: 'Família e relações',
        objetivo: 'Aprender vocabulário relacionado à família',
        nivel: '1',
        ordem: 2,
        cursoId: cursoRef.id
      },
      {
        titulo: 'Verbos do dia a dia',
        objetivo: 'Aprender verbos comuns em Umbundu',
        nivel: '2',
        ordem: 3,
        cursoId: cursoRef.id
      }
    ];

    const licaoRefs = [];
    for (const licao of licoes) {
      const licaoRef = await db.collection('licoes').add({
        ...licao,
        criadoEm: admin.firestore.FieldValue.serverTimestamp()
      });
      licaoRefs.push(licaoRef);
      console.log('✅ Lição criada:', licao.titulo, '-', licaoRef.id);
    }

    // Criar exercícios para cada lição
    const exerciciosData = [
      // Lição 1: Saudações
      [
        {
          tipo: 'multiple_choice',
          pergunta: 'Como se diz "Olá" em Umbundu?',
          respostaCorreta: 'Ola',
          opcoes: ['Ola', 'Adeus', 'Obrigado', 'Por favor'],
          explicacao: 'Ola é a saudação básica em Umbundu',
          dificuldade: 'facil'
        },
        {
          tipo: 'translation',
          pergunta: 'Traduzir: "Bom dia"',
          respostaCorreta: 'Ula uwa',
          opcoes: [],
          explicacao: 'Ula uwa significa bom dia em Umbundu',
          dificuldade: 'facil'
        }
      ],
      // Lição 2: Família
      [
        {
          tipo: 'multiple_choice',
          pergunta: 'Como se diz "pai" em Umbundu?',
          respostaCorreta: 'Tate',
          opcoes: ['Tate', 'Mama', 'Mukulu', 'Omunu'],
          explicacao: 'Tate significa pai em Umbundu',
          dificuldade: 'facil'
        },
        {
          tipo: 'translation',
          pergunta: 'Traduzir: "irmão"',
          respostaCorreta: 'Mukulu',
          opcoes: [],
          explicacao: 'Mukulu significa irmão em Umbundu',
          dificuldade: 'medio'
        }
      ],
      // Lição 3: Verbos
      [
        {
          tipo: 'multiple_choice',
          pergunta: 'Como se diz "comer" em Umbundu?',
          respostaCorreta: 'Lia',
          opcoes: ['Lia', 'Nwa', 'Enda', 'Soma'],
          explicacao: 'Lia significa comer em Umbundu',
          dificuldade: 'medio'
        },
        {
          tipo: 'fill_blanks',
          pergunta: 'Complete: Eu ___ água todos os dias',
          respostaCorreta: 'nwa',
          opcoes: ['nwa'],
          explicacao: 'Nwa significa beber em Umbundu',
          dificuldade: 'medio'
        }
      ]
    ];

    for (let i = 0; i < licaoRefs.length; i++) {
      const licaoRef = licaoRefs[i];
      const exercicios = exerciciosData[i];

      for (const exercicio of exercicios) {
        await db.collection('exercicios').add({
          ...exercicio,
          licaoId: licaoRef.id,
          criadoEm: admin.firestore.FieldValue.serverTimestamp()
        });
      }
      console.log(`✅ ${exercicios.length} exercícios criados para lição ${i + 1}`);
    }

    console.log('🎉 Firestore populado com sucesso!');
    console.log('📊 Resumo:');
    console.log('  - 1 curso');
    console.log('  - 3 lições');
    console.log('  - 6 exercícios');

  } catch (error) {
    console.error('❌ Erro ao popular Firestore:', error);
  }
}

populateFirestore();