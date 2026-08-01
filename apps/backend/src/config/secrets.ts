import * as dotenv from 'dotenv';

// Ensure .env is loaded (in development)
dotenv.config();

export const secrets = {
  // Database
  DATABASE_URL: getSecret('DATABASE_URL'),

  // JWT Auth
  JWT_SECRET: getSecret('JWT_SECRET'),

  // API Keys (External Integrations)
  KEEPERHUB_API_KEY: getSecret('KEEPERHUB_API_KEY'),
  OPENAI_API_KEY: getSecret('OPENAI_API_KEY'),
  
  // Example Private Key (Should strictly come from a KMS in production)
  HOT_WALLET_PRIVATE_KEY: getSecret('HOT_WALLET_PRIVATE_KEY', false) 
};

/**
 * Helper to fetch a secret and optionally enforce its presence.
 * In production, this can be integrated with AWS Secrets Manager, GCP Secret Manager, etc.
 */
function getSecret(key: string, required: boolean = true): string {
  const value = process.env[key];
  if (!value && required) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`[CRITICAL] Missing required secret in production: ${key}`);
    }
    console.warn(`[WARNING] Missing required secret: ${key}`);
  }
  return value || '';
}
