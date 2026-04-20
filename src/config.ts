import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z
      .string()
      .default('development')
      .transform(value => value.trim()),
  })
  .transform(raw => ({
    NODE_ENV: raw.NODE_ENV,
    isDevelopment: raw.NODE_ENV !== 'production',
  }));

export type Config = z.infer<typeof envSchema>;
export const config: Config = envSchema.parse(process.env);
