import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { validateEnv } from '../config/env';

const env = validateEnv();

export interface AdminPayload {
  id: string;
  email: string;
  name: string;
}

/**
 * Gera um token JWT para o administrador
 */
export function generateToken(admin: AdminPayload): string {
  const secret = String(env.JWT_SECRET);
  
  return jwt.sign(
    {
      id: admin.id,
      email: admin.email,
      name: admin.name,
    },
    secret,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    } as SignOptions
  );
}

/**
 * Verifica e decodifica um token JWT
 */
export function verifyToken(token: string): AdminPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AdminPayload;
    return decoded;
  } catch (error) {
    throw new Error('Token inválido ou expirado');
  }
}

/**
 * Faz hash da senha
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Compara senha com hash
 */
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Autentica um administrador
 */
export async function authenticateAdmin(
  email: string,
  password: string
): Promise<AdminPayload & { token: string }> {
  const admin = await prisma.admin.findUnique({
    where: { email },
  });

  if (!admin) {
    throw new Error('Email ou senha incorretos');
  }

  if (!admin.isActive) {
    throw new Error('Conta de administrador desativada');
  }

  const isValidPassword = await comparePassword(password, admin.password);

  if (!isValidPassword) {
    throw new Error('Email ou senha incorretos');
  }

  const payload: AdminPayload = {
    id: admin.id,
    email: admin.email,
    name: admin.name,
  };

  const token = generateToken(payload);

  return {
    ...payload,
    token,
  };
}

/**
 * Cria um novo administrador
 */
export async function createAdmin(
  email: string,
  password: string,
  name: string
): Promise<AdminPayload> {
  const existingAdmin = await prisma.admin.findUnique({
    where: { email },
  });

  if (existingAdmin) {
    throw new Error('Email já cadastrado');
  }

  const hashedPassword = await hashPassword(password);

  const admin = await prisma.admin.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
  });

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
  };
}

