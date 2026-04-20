// Centralized environment access for the project.
// Expose commonly used values and helpers for required env vars.
export const NODE_ENV: string = (process.env.NODE_ENV ?? 'development').trim();

export const isDevelopment: boolean = NODE_ENV !== 'production';

export function getRequiredEnv(name: string): string {
  const val = process.env[name];

  if (typeof val !== 'string' || val.trim() === '') {
    throw new Error(`Required environment variable ${name} is not set`);
  }
  return val;
}

export default { NODE_ENV, isDevelopment, getRequiredEnv };
