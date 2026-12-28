import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  SWAGGER_ENABLED: Joi.boolean().optional(),
  METRICS_PORT: Joi.number().port().allow('').optional(),

  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  DATABASE_MIGRATIONS_RUN: Joi.boolean().default(false),
  DATABASE_POOL_SIZE: Joi.number().integer().min(1).default(10),

  JWT_SECRET: Joi.string().min(32).required(),
  TICKET_CODE_SECRET: Joi.string().min(32).allow('').optional(),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  SESSION_DAYS: Joi.number().integer().min(1).default(7),
  ADMIN_SESSION_DAYS: Joi.number().integer().min(1).default(1),
  LOGIN_TRIES_PER_IP: Joi.number().integer().min(1).default(5),
  LOGIN_TRIES_PER_ACCOUNT: Joi.number().integer().min(1).default(20),
  LOGIN_LOCK_MINUTES: Joi.number().integer().min(1).default(15),
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(8).max(14).default(10),

  EMAIL_CODE_MINUTES: Joi.number().integer().min(1).default(10),
  GOOGLE_CLIENT_ID: Joi.string().allow('').default(''),

  BKASH_NUMBER: Joi.string()
    .pattern(/^01[3-9]\d{8}$/)
    .allow('')
    .default(''),
  BKASH_ACCOUNT_TYPE: Joi.string()
    .valid('personal', 'merchant')
    .default('personal'),
  PAYMENT_REVIEW_HOURS: Joi.number().integer().min(1).default(12),
  PAYMENT_ALERT_EMAIL: Joi.string()
    .email({ tlds: { allow: false } })
    .allow('')
    .default(''),
  SSLCOMMERZ_STORE_ID: Joi.string().allow('').default(''),
  SSLCOMMERZ_STORE_PASSWORD: Joi.string().allow('').default(''),
  SSLCOMMERZ_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .default('https://sandbox.sslcommerz.com'),
  MOCK_PAYMENTS: Joi.boolean().optional(),

  PASSWORD_RESET_MINUTES: Joi.number().integer().min(1).default(15),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3001'),
  APP_TIMEZONE: Joi.string().default('Asia/Dhaka'),

  CHAT_API_KEY: Joi.string().allow('').default(''),
  CHAT_API_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .default('https://generativelanguage.googleapis.com/v1beta/openai'),
  CHAT_MODEL: Joi.string().default('gemini-3.5-flash-lite'),
  CHAT_DAILY_LIMIT: Joi.number().integer().min(1).default(400),
  CHAT_DAILY_LIMIT_PER_PERSON: Joi.number().integer().min(1).default(20),

  STATS_CACHE_SECONDS: Joi.number().integer().min(0).default(60),

  UPLOAD_DIR: Joi.string().default('uploads'),

  HOLD_DURATION_MINUTES: Joi.number().integer().min(1).default(15),
  MAX_SEATS_PER_CUSTOMER: Joi.number().integer().min(1).default(4),
  CANCELLATION_CUTOFF_HOURS: Joi.number().integer().min(0).default(24),
  CHECK_IN_OPENS_HOURS: Joi.number().integer().min(1).default(6),

  SEED_ADMIN_EMAIL: Joi.string()
    .email({ tlds: { allow: false } })
    .required(),
  SEED_ADMIN_PASSWORD: Joi.string()
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{8,72}$/)
    .required(),

  MAIL_HOST: Joi.string().optional(),
  MAIL_PORT: Joi.number().optional(),
  MAIL_USER: Joi.string().optional(),
  MAIL_PASSWORD: Joi.string().optional(),
  MAIL_FROM: Joi.string().optional(),
  MAIL_PER_SECOND: Joi.number().integer().min(1).default(5),

  CORS_ORIGINS: Joi.string().allow('').default('http://localhost:3001'),
  TRUST_PROXY: Joi.number().integer().min(0).default(0),

  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  REDIS_KEY_PREFIX: Joi.string().default('reservia:'),

  RATE_LIMIT_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  RATE_LIMIT_MAX_REQUESTS: Joi.number().integer().min(1).default(100),
  RATE_LIMIT_MAX_REQUESTS_PER_IP: Joi.number().integer().min(1).default(300),
  RATE_LIMIT_AUTH_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  RATE_LIMIT_AUTH_MAX_REQUESTS: Joi.number().integer().min(1).default(10),

  IP_BLOCK_AFTER_VIOLATIONS: Joi.number().integer().min(0).default(5),
  IP_BLOCK_WINDOW_MINUTES: Joi.number().integer().min(1).default(10),
  IP_BLOCK_MINUTES: Joi.number().integer().min(1).default(15),
  IP_ALLOWLIST: Joi.string().allow('').default(''),

  DEMO_FAIL_AFTER_TICKET_INSERT: Joi.boolean().default(false),
});
