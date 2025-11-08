import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  // Criar administrador padrão
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminPassword,
      name: 'Administrador',
      isActive: true,
    },
  });

  console.log('✅ Administrador criado:', admin.email);
  console.log('   Email: admin@example.com');
  console.log('   Senha: admin123');
  console.log('   ⚠️  ALTERE A SENHA EM PRODUÇÃO!');

  // Criar cupom de exemplo
  const coupon = await prisma.coupon.upsert({
    where: { code: 'DESCONTO15' },
    update: {},
    create: {
      code: 'DESCONTO15',
      description: 'Desconto de 15% para novos clientes',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minAmount: 100,
      maxDiscount: 50,
      validFrom: new Date(),
      validUntil: new Date('2025-12-31'),
      maxUses: 1000,
      isActive: true,
    },
  });

  console.log('✅ Cupom criado:', coupon.code);

  // Criar outro cupom de exemplo (valor fixo)
  const couponFixed = await prisma.coupon.upsert({
    where: { code: 'DESCONTO20' },
    update: {},
    create: {
      code: 'DESCONTO20',
      description: 'Desconto fixo de R$ 20,00',
      discountType: 'FIXED',
      discountValue: 20,
      minAmount: 150,
      validFrom: new Date(),
      validUntil: new Date('2025-12-31'),
      maxUses: 500,
      isActive: true,
    },
  });

  console.log('✅ Cupom criado:', couponFixed.code);

  console.log('✨ Seed concluído!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

