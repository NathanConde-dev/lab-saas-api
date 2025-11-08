import { FastifyInstance } from 'fastify';
import { authenticateAdmin, createAdmin } from '../lib/auth';
import { requireAuth } from '../middleware/auth.middleware';
import { prisma } from '../lib/prisma';

export async function authRoutes(fastify: FastifyInstance) {
  // Login do administrador
  fastify.post(
    '/admin/login',
    {
      schema: {
        tags: ['Auth'],
        description: 'Autentica um administrador e retorna um token JWT',
        summary: 'Login do administrador',
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
            },
            password: {
              type: 'string',
            },
          },
        },
        response: {
          200: {
            description: 'Login realizado com sucesso',
            type: 'object',
            properties: {
              admin: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  email: { type: 'string' },
                  name: { type: 'string' },
                },
              },
              token: { type: 'string' },
            },
          },
          401: {
            description: 'Credenciais inválidas',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { email, password } = request.body as {
          email: string;
          password: string;
        };

        const result = await authenticateAdmin(email, password);

        return reply.status(200).send({
          admin: {
            id: result.id,
            email: result.email,
            name: result.name,
          },
          token: result.token,
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(401).send({
          error: error.message || 'Erro ao fazer login',
        });
      }
    }
  );

  // Obter informações do administrador autenticado
  fastify.get(
    '/admin/me',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Auth'],
        description: 'Retorna as informações do administrador autenticado',
        summary: 'Obter dados do administrador',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Dados do administrador',
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              name: { type: 'string' },
            },
          },
          401: {
            description: 'Não autenticado',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      if (!request.admin) {
        return reply.status(401).send({ error: 'Não autenticado' });
      }

      const admin = await prisma.admin.findUnique({
        where: { id: request.admin.id },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          createdAt: true,
        },
      });

      return reply.status(200).send(admin);
    }
  );

  // Criar novo administrador (apenas para setup inicial)
  fastify.post(
    '/admin/register',
    {
      schema: {
        tags: ['Auth'],
        description: 'Cria um novo administrador. Use apenas para setup inicial.',
        summary: 'Registrar novo administrador',
        body: {
          type: 'object',
          required: ['email', 'password', 'name'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
            },
            password: {
              type: 'string',
              minLength: 6,
            },
            name: {
              type: 'string',
            },
          },
        },
        response: {
          201: {
            description: 'Administrador criado com sucesso',
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              name: { type: 'string' },
            },
          },
          400: {
            description: 'Erro ao criar administrador',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { email, password, name } = request.body as {
          email: string;
          password: string;
          name: string;
        };

        const admin = await createAdmin(email, password, name);

        return reply.status(201).send(admin);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(400).send({
          error: error.message || 'Erro ao criar administrador',
        });
      }
    }
  );
}

