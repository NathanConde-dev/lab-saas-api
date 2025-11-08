import Fastify from 'fastify';
import cors from '@fastify/cors';
import envPlugin from '@fastify/env';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { validateEnv } from './config/env';
import { checkoutRoutes } from './routes/checkout.routes';
import { couponRoutes } from './routes/coupon.routes';
import { authRoutes } from './routes/auth.routes';
import { adminPaymentsRoutes } from './routes/admin/payments.routes';
import { adminUsersRoutes } from './routes/admin/users.routes';
import { adminCouponsRoutes } from './routes/admin/coupons.routes';
import { adminChatRoutes } from './routes/admin/chat.routes';
import { swaggerSchemas } from './schemas/swagger.schemas';

async function buildServer() {
  const fastify = Fastify({
    logger: true,
    bodyLimit: 1048576, // 1MB
  });

  // Registrar plugin de variáveis de ambiente
  await fastify.register(envPlugin, {
    schema: {
      type: 'object',
      required: ['DATABASE_URL'],
      properties: {
        DATABASE_URL: { type: 'string' },
        EFI_CLIENT_ID: { type: 'string', default: '' },
        EFI_CLIENT_SECRET: { type: 'string', default: '' },
        EFI_SANDBOX: { type: 'string', default: 'true' },
        EFI_PIX_KEY: { type: 'string', default: '' },
        OPENAI_API_KEY: { type: 'string', default: '' },
        NODE_ENV: { type: 'string', default: 'development' },
        PORT: { type: 'string', default: '3000' },
        HOST: { type: 'string', default: '0.0.0.0' },
      },
    },
    dotenv: true,
  });

  // Validar variáveis de ambiente
  const env = validateEnv();

  // Registrar Swagger apenas em desenvolvimento e staging (não em produção)
  const isProduction = env.NODE_ENV === 'production';
  
  if (!isProduction) {
    await fastify.register(swagger, {
      openapi: {
        openapi: '3.0.0',
        info: {
          title: 'API de Checkout de Pagamento - Lab SaaS',
          description: 'API desenvolvida com Fastify, Prisma e PostgreSQL para processamento de pagamentos com integração ao gateway Efí Bank.',
          version: '1.0.0',
          contact: {
            name: 'Suporte',
            email: 'suporte@example.com',
          },
        },
        servers: [
          {
            url: `http://${env.HOST === '0.0.0.0' ? 'localhost' : env.HOST}:${env.PORT}`,
            description: 'Servidor de desenvolvimento',
          },
        ],
        tags: [
          {
            name: 'Checkout',
            description: 'Endpoints relacionados ao checkout e processamento de pagamentos',
          },
          {
            name: 'Cupons',
            description: 'Endpoints para gerenciamento de cupons de desconto',
          },
          {
            name: 'Health',
            description: 'Endpoints de verificação de saúde da API',
          },
          {
            name: 'Auth',
            description: 'Endpoints de autenticação de administrador',
          },
          {
            name: 'Admin - Pagamentos',
            description: 'Endpoints administrativos para gerenciamento de pagamentos',
          },
          {
            name: 'Admin - Usuários',
            description: 'Endpoints administrativos para gerenciamento de usuários',
          },
          {
            name: 'Admin - Cupons',
            description: 'Endpoints administrativos para gerenciamento de cupons',
          },
          {
            name: 'Admin - Chat IA',
            description: 'Chat com IA da OpenAI para análise de pagamentos',
          },
        ],
        components: {
          schemas: swaggerSchemas,
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
              description: 'Token JWT obtido através do endpoint /admin/login',
            },
          },
        },
      },
    });

    // Registrar Swagger UI
    await fastify.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: false,
      },
      staticCSP: true,
      transformStaticCSP: (header) => header,
    });
    
    fastify.log.info('📖 Swagger disponível em /docs');
  } else {
    fastify.log.info('🔒 Swagger desabilitado em produção');
  }

  // Registrar CORS
  await fastify.register(cors, {
    origin: true,
    credentials: true,
  });

  // Health check
  fastify.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        description: 'Verifica o status da API',
        response: {
          200: {
            description: 'API está funcionando',
            type: 'object',
            properties: {
              status: { type: 'string' },
              timestamp: { type: 'string', format: 'date-time' },
              environment: { type: 'string' },
            },
          },
        },
      },
    },
    async () => {
      return { 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
      };
    }
  );

  // Registrar rotas
  await fastify.register(async (fastify) => {
    await checkoutRoutes(fastify, env);
  });
  await fastify.register(couponRoutes);
  await fastify.register(authRoutes);
  await fastify.register(adminPaymentsRoutes);
  await fastify.register(adminUsersRoutes);
  await fastify.register(adminCouponsRoutes);
  await fastify.register(async (fastify) => {
    await adminChatRoutes(fastify, env);
  });

  return fastify;
}

async function start() {
  try {
    const server = await buildServer();
    const env = validateEnv();

    await server.listen({
      port: env.PORT,
      host: env.HOST,
    });

    // Mostrar URL acessível no navegador
    const displayHost = env.HOST === '0.0.0.0' ? 'localhost' : env.HOST;
    console.log(`🚀 Servidor rodando em http://${displayHost}:${env.PORT}`);
    console.log(`📖 Documentação Swagger: http://${displayHost}:${env.PORT}/docs`);
    if (env.HOST === '0.0.0.0') {
      console.log(`💡 Acesse via: http://localhost:${env.PORT} ou http://127.0.0.1:${env.PORT}`);
    }
  } catch (err) {
    console.error('Erro ao iniciar servidor:', err);
    process.exit(1);
  }
}

start();
