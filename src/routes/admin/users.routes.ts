import { FastifyInstance } from 'fastify';
import { requireAuth } from '../../middleware/auth.middleware';
import { prisma } from '../../lib/prisma';

export async function adminUsersRoutes(fastify: FastifyInstance) {
  // Listar todos os usuários
  fastify.get(
    '/admin/users',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Usuários'],
        description: 'Lista todos os usuários cadastrados',
        summary: 'Listar usuários',
        security: [{ bearerAuth: [] }],
        querystring: {
          type: 'object',
          properties: {
            page: {
              type: 'integer',
              minimum: 1,
              default: 1,
            },
            limit: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 20,
            },
            search: {
              type: 'string',
              description: 'Buscar por nome, email ou CPF',
            },
          },
        },
        response: {
          200: {
            description: 'Lista de usuários',
            type: 'object',
            properties: {
              users: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    email: { type: 'string' },
                    phone: { type: 'string' },
                    cpf: { type: 'string' },
                    createdAt: { type: 'string', format: 'date-time' },
                    _count: {
                      type: 'object',
                      properties: {
                        payments: { type: 'integer' },
                      },
                    },
                  },
                },
              },
              pagination: {
                type: 'object',
                properties: {
                  page: { type: 'integer' },
                  limit: { type: 'integer' },
                  total: { type: 'integer' },
                  totalPages: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { page = 1, limit = 20, search } = request.query as {
          page?: number;
          limit?: number;
          search?: string;
        };

        const skip = (page - 1) * limit;

        const where: any = {};
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { cpf: { contains: search } },
          ];
        }

        const [users, total] = await Promise.all([
          prisma.user.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              cpf: true,
              createdAt: true,
              _count: {
                select: {
                  payments: true,
                },
              },
            },
          }),
          prisma.user.count({ where }),
        ]);

        return reply.status(200).send({
          users,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao listar usuários',
        });
      }
    }
  );

  // Obter detalhes de um usuário específico
  fastify.get(
    '/admin/users/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Usuários'],
        description: 'Obtém detalhes completos de um usuário específico',
        summary: 'Obter detalhes do usuário',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
          },
        },
        response: {
          200: {
            description: 'Detalhes do usuário',
            type: 'object',
          },
          404: {
            description: 'Usuário não encontrado',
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
        const { id } = request.params as { id: string };

        const user = await prisma.user.findUnique({
          where: { id },
          include: {
            payments: {
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
            _count: {
              select: {
                payments: true,
              },
            },
          },
        });

        if (!user) {
          return reply.status(404).send({
            error: 'Usuário não encontrado',
          });
        }

        return reply.status(200).send(user);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao buscar usuário',
        });
      }
    }
  );

  // Atualizar um usuário
  fastify.patch(
    '/admin/users/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Usuários'],
        description: 'Atualiza informações de um usuário',
        summary: 'Atualizar usuário',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
          },
        },
        body: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            cpf: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Usuário atualizado com sucesso',
            type: 'object',
          },
          404: {
            description: 'Usuário não encontrado',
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
        const { id } = request.params as { id: string };
        const data = request.body as {
          name?: string;
          email?: string;
          phone?: string;
          cpf?: string;
        };

        const user = await prisma.user.findUnique({
          where: { id },
        });

        if (!user) {
          return reply.status(404).send({
            error: 'Usuário não encontrado',
          });
        }

        // Verificar se email ou CPF já existem (se estiver sendo alterado)
        if (data.email && data.email !== user.email) {
          const existingEmail = await prisma.user.findUnique({
            where: { email: data.email },
          });
          if (existingEmail) {
            return reply.status(400).send({
              error: 'Email já cadastrado',
            });
          }
        }

        if (data.cpf && data.cpf !== user.cpf) {
          const existingCpf = await prisma.user.findUnique({
            where: { cpf: data.cpf },
          });
          if (existingCpf) {
            return reply.status(400).send({
              error: 'CPF já cadastrado',
            });
          }
        }

        const updatedUser = await prisma.user.update({
          where: { id },
          data,
        });

        return reply.status(200).send(updatedUser);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao atualizar usuário',
        });
      }
    }
  );

  // Deletar um usuário
  fastify.delete(
    '/admin/users/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Usuários'],
        description: 'Deleta um usuário e todos os seus pagamentos',
        summary: 'Deletar usuário',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
          },
        },
        response: {
          200: {
            description: 'Usuário deletado com sucesso',
            type: 'object',
            properties: {
              message: { type: 'string' },
            },
          },
          404: {
            description: 'Usuário não encontrado',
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
        const { id } = request.params as { id: string };

        const user = await prisma.user.findUnique({
          where: { id },
        });

        if (!user) {
          return reply.status(404).send({
            error: 'Usuário não encontrado',
          });
        }

        // Deletar usuário (pagamentos serão deletados em cascade)
        await prisma.user.delete({
          where: { id },
        });

        return reply.status(200).send({
          message: 'Usuário deletado com sucesso',
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao deletar usuário',
        });
      }
    }
  );
}

