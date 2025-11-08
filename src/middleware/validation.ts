import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';

/**
 * Middleware de validação usando Zod
 */
export function validate(schema: z.ZodSchema) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      schema.parse(req.body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: 'Dados inválidos',
          details: error.errors,
        });
      }
      throw error;
    }
  };
}

