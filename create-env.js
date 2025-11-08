#!/usr/bin/env node

/**
 * Script auxiliar para criar arquivo .env
 * Execute: node create-env.js
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const envPath = path.join(__dirname, '.env');

function question(query) {
  return new Promise((resolve) => rl.question(query, resolve));
}

async function createEnv() {
  console.log('📝 Configuração do arquivo .env\n');
  console.log('Pressione Enter para usar valores padrão ou valores vazios.\n');

  const databaseUrl = await question(
    'DATABASE_URL (obrigatório - ex: postgresql://user:password@host:5432/database): '
  );

  if (!databaseUrl) {
    console.log('\n❌ DATABASE_URL é obrigatório!');
    console.log('Formato: postgresql://usuario:senha@host:porta/banco');
    console.log('Exemplo: postgresql://postgres:senha123@localhost:5432/lab_saas\n');
    rl.close();
    return;
  }

  console.log('\n--- Configurações Opcionais ---\n');

  const efiClientId = await question('EFI_CLIENT_ID (opcional): ');
  const efiClientSecret = await question('EFI_CLIENT_SECRET (opcional): ');
  const efiPixKey = await question('EFI_PIX_KEY (opcional): ');
  
  console.log('\n--- Configuração do Ambiente ---');
  const nodeEnv = await question('NODE_ENV (development/staging/production - padrão: development): ') || 'development';
  
  const port = (await question('PORT (padrão: 3000): ')) || '3000';
  const host = (await question('HOST (padrão: 0.0.0.0): ')) || '0.0.0.0';

  const envContent = `# Database
DATABASE_URL="${databaseUrl}"

# Efí Bank API
EFI_CLIENT_ID=${efiClientId || ''}
EFI_CLIENT_SECRET=${efiClientSecret || ''}
EFI_SANDBOX=true
EFI_PIX_KEY=${efiPixKey || ''}

# Environment
NODE_ENV=${nodeEnv}

# Server
PORT=${port}
HOST=${host}
`;

  fs.writeFileSync(envPath, envContent);
  console.log('\n✅ Arquivo .env criado com sucesso!');
  console.log(`📄 Localização: ${envPath}\n`);
  console.log('⚠️  Lembre-se de:');
  console.log('   - Não commitar o arquivo .env no Git');
  console.log('   - Manter suas chaves secretas seguras\n');

  rl.close();
}

if (fs.existsSync(envPath)) {
  question(
    '⚠️  Arquivo .env já existe. Deseja sobrescrever? (s/N): '
  ).then((answer) => {
    if (answer.toLowerCase() === 's' || answer.toLowerCase() === 'sim') {
      createEnv();
    } else {
      console.log('Operação cancelada.');
      rl.close();
    }
  });
} else {
  createEnv();
}

