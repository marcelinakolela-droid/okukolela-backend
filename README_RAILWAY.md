# 🚀 Okukolela Backend - Pronto para Railway

## Quick Start Local

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Com Firebase Firestore
# Coloque serviceAccountKey.json aqui

# 3. Rodar
npm start

# Acesso: http://localhost:3000
```

## Deploy Railway

1. Push do código para GitHub
2. Railway detecta automaticamente:
   - ✅ `package.json` (dependências)
   - ✅ `Procfile` (comando de inicialização)
   - ✅ `src/index.js` (entrypoint)

3. Configure variáveis no Railway:
   - `JWT_ACCESS_SECRET`
   - `JWT_REFRESH_SECRET`
   - `GOOGLE_SERVICE_ACCOUNT` (JSON Firebase)

4. Deploy automático!

## Endpoints

- `GET /health` → Status do serviço
- `POST /api/auth/register` → Criar conta
- `POST /api/auth/login` → Entrar
- `POST /api/auth/refresh` → Renovar token
- `GET /api/auth/me` → Dados do utilizador logado
- `PUT /api/progress` → Guardar progresso
- `GET /api/progress` → Obter progresso
- `GET /api/cursos` → Listar cursos

## Documentação Completa

Ver: `docs/RAILWAY_DEPLOYMENT_GUIDE.md`
