import { FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken } from '../lib/auth';

declare module 'fastify' {
  interface FastifyRequest {
    admin?: {
      id: string;
      email: string;
      name: string;
    };
  }
}

/**
 * Middleware para proteger rotas de administrador
 */
export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({
        error: 'Token de autenticação não fornecido',
      });
    }

    const token = authHeader.substring(7);
    const admin = verifyToken(token);

    request.admin = admin;
  } catch (error: any) {
    return reply.status(401).send({
      error: error.message || 'Token inválido ou expirado',
    });
  }
}

