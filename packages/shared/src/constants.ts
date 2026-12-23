/**
 * Mercado Livre API constants
 */
export const ML_API = {
  BASE_URL: 'https://api.mercadolibre.com',
  AUTH_URL: 'https://auth.mercadolibre.com.ar/authorization',
  TOKEN_URL: 'https://api.mercadolibre.com/oauth/token',
  SCOPES: ['read', 'write', 'offline_access'],
  WEBHOOK_TOPICS: [
    'orders_v2',
    'items',
    'questions',
    'shipments',
    'payments',
    'messages',
    'claims',
  ] as const,
  ORDER_STATUSES: [
    'confirmed',
    'payment_required',
    'payment_in_process',
    'partially_paid',
    'paid',
    'cancelled',
    'invalid',
  ] as const,
  ITEM_STATUSES: [
    'active',
    'paused',
    'closed',
    'under_review',
    'deleted',
  ] as const,
} as const;

/**
 * Shopee API constants
 */
export const SHOPEE_API = {
  BASE_URL: 'https://partner.shopeemobile.com',
  AUTH_URL: 'https://partner.shopeemobile.com/api/v2/shop/auth_partner',
  TOKEN_URL: 'https://partner.shopeemobile.com/api/v2/auth/token/get',
  WEBHOOK_TOPICS: [
    'ORDER_CREATE',
    'ORDER_UPDATE',
    'ITEM_UPDATE',
    'ITEM_CREATE',
    'RETURN_CREATE',
    'RETURN_UPDATE',
  ] as const,
  ORDER_STATUSES: [
    'UNPAID',
    'READY_TO_SHIP',
    'PROCESSED',
    'SHIPPED',
    'COMPLETED',
    'CANCELLED',
    'IN_CANCEL',
    'TO_CONFIRM_RECEIVE',
  ] as const,
} as const;

/**
 * Pricing presets configuration
 */
export const PRICING_PRESETS = {
  rapido: {
    name: 'Rápido',
    description: 'Venda rápida, margem mínima',
    minMarginPct: 0.10, // 10%
    defaultCommissionPct: 0.16, // 16% ML average
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04, // 4% Simples Nacional
  },
  equilibrado: {
    name: 'Equilibrado',
    description: 'Equilíbrio entre velocidade e lucro',
    minMarginPct: 0.20, // 20%
    defaultCommissionPct: 0.16,
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04,
  },
  'margem-alta': {
    name: 'Margem Alta',
    description: 'Máximo lucro por venda',
    minMarginPct: 0.35, // 35%
    defaultCommissionPct: 0.16,
    defaultFixedFee: 5.00,
    defaultShippingCost: 15.00,
    defaultTaxPct: 0.04,
  },
} as const;

export type PricingPresetKey = keyof typeof PRICING_PRESETS;

/**
 * Order status mapping for unified display
 */
export const UNIFIED_ORDER_STATUSES = {
  pending: { label: 'Pendente', color: 'warning' },
  paid: { label: 'Pago', color: 'primary' },
  shipped: { label: 'Enviado', color: 'success' },
  delivered: { label: 'Entregue', color: 'muted' },
  cancelled: { label: 'Cancelado', color: 'destructive' },
  dispute: { label: 'Disputa', color: 'destructive' },
} as const;

export type UnifiedOrderStatus = keyof typeof UNIFIED_ORDER_STATUSES;

/**
 * Channel identifiers
 */
export const CHANNELS = {
  MERCADOLIVRE: 'mercadolivre',
  SHOPEE: 'shopee',
} as const;

export type Channel = (typeof CHANNELS)[keyof typeof CHANNELS];

/**
 * Store roles
 */
export const STORE_ROLES = {
  OWNER: 'owner',
  MEMBER: 'member',
} as const;

export type StoreRole = (typeof STORE_ROLES)[keyof typeof STORE_ROLES];

/**
 * Webhook event types
 */
export const WEBHOOK_EVENT_TYPES = {
  ML_ORDER_CREATED: 'ml.order.created',
  ML_ORDER_UPDATED: 'ml.order.updated',
  ML_ITEM_UPDATED: 'ml.item.updated',
  ML_QUESTION_CREATED: 'ml.question.created',
  SHOPEE_ORDER_CREATED: 'shopee.order.created',
  SHOPEE_ORDER_UPDATED: 'shopee.order.updated',
  SHOPEE_ITEM_UPDATED: 'shopee.item.updated',
  TELEGRAM_MESSAGE: 'telegram.message',
} as const;

/**
 * Notification types
 */
export const NOTIFICATION_TYPES = {
  NEW_ORDER: 'new_order',
  ORDER_SHIPPED: 'order_shipped',
  ORDER_DELIVERED: 'order_delivered',
  SLA_WARNING: 'sla_warning',
  SLA_CRITICAL: 'sla_critical',
  STOCK_LOW: 'stock_low',
  STOCK_OUT: 'stock_out',
  REPUTATION_DROP: 'reputation_drop',
  NEW_QUESTION: 'new_question',
  NEW_CLAIM: 'new_claim',
  PAYMENT_RECEIVED: 'payment_received',
} as const;

/**
 * AI generation types
 */
export const AI_GENERATION_TYPES = {
  TITLE: 'title',
  SPECS: 'specs',
  DESCRIPTION: 'description',
  REPLY: 'reply',
} as const;

/**
 * Pagination defaults
 */
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

/**
 * Cache TTL (seconds)
 */
export const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 3600, // 1 hour
  VERY_LONG: 86400, // 24 hours
} as const;

/**
 * File upload limits
 */
export const UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_FILES: 10,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf'],
} as const;

/**
 * SLA thresholds (hours)
 */
export const SLA_THRESHOLDS = {
  WARNING: 4,
  CRITICAL: 1,
} as const;

/**
 * Default margins by category (fallback)
 */
export const DEFAULT_CATEGORY_MARGINS: Record<string, number> = {
  'eletronicos': 0.25,
  'moda': 0.35,
  'casa': 0.30,
  'beleza': 0.40,
  'esportes': 0.28,
  'brinquedos': 0.32,
  'livros': 0.20,
  'automotivo': 0.22,
  'default': 0.25,
} as const;

/**
 * Telegram bot commands
 */
export const TELEGRAM_COMMANDS = {
  START: '/start',
  HELP: '/help',
  STORES: '/lojas',
  ORDERS: '/pedidos',
  ALERTS: '/alertas',
  SETTINGS: '/config',
} as const;