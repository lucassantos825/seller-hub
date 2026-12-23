import { vi } from 'vitest';

// Mock environment variables for tests
vi.stubGlobal('process', {
  ...process,
  env: {
    ...process.env,
    NODE_ENV: 'test',
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_ANON_KEY: 'test-anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
    ENCRYPTION_KEY: 'test-encryption-key-32-bytes!!',
    MERCADOLIVRE_CLIENT_ID: 'test-ml-client-id',
    MERCADOLIVRE_CLIENT_SECRET: 'test-ml-client-secret',
    MERCADOLIVRE_WEBHOOK_SECRET: 'test-ml-webhook-secret',
    SHOPEE_PARTNER_ID: 'test-shopee-partner-id',
    SHOPEE_PARTNER_KEY: 'test-shopee-partner-key',
    TELEGRAM_BOT_TOKEN: 'test-telegram-bot-token',
    TELEGRAM_WEBHOOK_SECRET: 'test-telegram-webhook-secret',
    AI_API_KEY: 'test-ai-api-key',
  },
});

// Mock console methods to reduce noise in tests
const originalConsole = { ...console };
global.console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};

// Restore console for actual error reporting in test failures
Object.defineProperty(global.console, 'error', {
  value: (...args: unknown[]) => {
    if (!args.some(arg => typeof arg === 'string' && arg.includes('act(...)'))) {
      originalConsole.error(...args);
    }
  },
  writable: true,
});