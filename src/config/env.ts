import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  EFI_CLIENT_ID: z.string().default(''),
  EFI_CLIENT_SECRET: z.string().default(''),
  EFI_SANDBOX: z.string().transform((val) => val === 'true').default('true'),
  EFI_PIX_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  JWT_SECRET: z.string().default('your-secret-key-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  HOST: z.string().default('0.0.0.0'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(): Env {
  return envSchema.parse(process.env);
}

