import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  // Run pending migrations when the app starts (handy for Docker/dev).
  DATABASE_MIGRATIONS_RUN: Joi.boolean().default(false),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('1h'),
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(8).max(14).default(10),

  HOLD_DURATION_MINUTES: Joi.number().integer().min(1).default(15),
  MAX_SEATS_PER_CUSTOMER: Joi.number().integer().min(1).default(4),
  CANCELLATION_CUTOFF_HOURS: Joi.number().integer().min(0).default(24),

  SEED_ADMIN_EMAIL: Joi.string()
    .email({ tlds: { allow: false } })
    .required(),
  SEED_ADMIN_PASSWORD: Joi.string()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{8,20}$/)
    .required(),

  MAIL_HOST: Joi.string().optional(),
  MAIL_PORT: Joi.number().optional(),
  MAIL_USER: Joi.string().optional(),
  MAIL_PASSWORD: Joi.string().optional(),
  MAIL_FROM: Joi.string().optional(),

  // --- Networking / HTTP security ---
  // Comma-separated origins allowed by CORS, e.g. https://reservia.me
  CORS_ORIGINS: Joi.string().allow('').default('http://localhost:3001'),
  // Number of reverse proxies in front of the app (1 behind nginx), so
  // req.ip is the real client IP from X-Forwarded-For.
  TRUST_PROXY: Joi.number().integer().min(0).default(0),

  // --- Redis (rate limiting and IP blocking) ---
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  REDIS_KEY_PREFIX: Joi.string().default('reservia:'),

  // --- Rate limiting ---
  RATE_LIMIT_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  RATE_LIMIT_MAX_REQUESTS: Joi.number().integer().min(1).default(100),
  RATE_LIMIT_AUTH_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  RATE_LIMIT_AUTH_MAX_REQUESTS: Joi.number().integer().min(1).default(10),

  // --- IP blocking ---
  IP_BLOCK_AFTER_VIOLATIONS: Joi.number().integer().min(0).default(5),
  IP_BLOCK_WINDOW_MINUTES: Joi.number().integer().min(1).default(10),
  IP_BLOCK_MINUTES: Joi.number().integer().min(1).default(15),
  IP_ALLOWLIST: Joi.string().allow('').default(''),

  DEMO_FAIL_AFTER_TICKET_INSERT: Joi.boolean().default(false),
});
