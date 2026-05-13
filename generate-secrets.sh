#!/bin/bash

# Gerar segredos aleatórios fortes para Railway
echo "🔐 Gerando segredos JWT para Railway...\n"

# Gerar JWT_ACCESS_SECRET (32 caracteres aleatórios)
ACCESS_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "JWT_ACCESS_SECRET=$ACCESS_SECRET"

# Gerar JWT_REFRESH_SECRET (32 caracteres aleatórios)
REFRESH_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
echo "JWT_REFRESH_SECRET=$REFRESH_SECRET"

echo "\n✅ Copie e cole estes valores em Railway > Variables"
