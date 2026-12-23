/**
 * Mercado Livre API Types
 * Baseado na documentação oficial do Mercado Livre
 */

export interface MLOAuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: 'bearer';
  scope: string;
  user_id: number;
}

export interface MLUser {
  id: number;
  nickname: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: { area_code: string; number: string };
  address: { state: string; city: string; address: string; zip_code: string };
  country_id: string;
  permalink: string;
  seller_reputation: {
    level_id: string;
    power_seller_status: string;
    transactions: {
      canceled: number;
      completed: number;
      period: string;
      ratings: { positive: number; negative: number; neutral: number };
      total: number;
    };
  };
  status: { site_status: string };
}

export interface MLItem {
  id: string;
  site_id: string;
  title: string;
  subtitle: string;
  seller_id: number;
  category_id: string;
  official_store_id: number | null;
  price: number;
  base_price: number;
  original_price: number | null;
  currency_id: string;
  initial_quantity: number;
  available_quantity: number;
  sold_quantity: number;
  buying_mode: 'buy_it_now' | 'auction';
  listing_type_id: string;
  start_time: string;
  stop_time: string;
  condition: 'new' | 'used' | 'not_specified';
  permalink: string;
  thumbnail: string;
  secure_thumbnail: string;
  pictures: Array<{ id: string; url: string; secure_url: string; size: string; max_size: string; quality: string }>;
  video_id: string | null;
  descriptions: Array<{ id: string }>;
  accepts_mercadopago: boolean;
  non_mercado_pago_payment_methods: unknown[];
  shipping: {
    mode: 'me2' | 'custom' | 'not_specified';
    free_shipping: boolean;
    local_pick_up: boolean;
    logistic_type: string;
    store_pick_up: boolean;
  };
  international_delivery_mode: string;
  seller_address: {
    city: { id: string; name: string };
    state: { id: string; name: string };
    country: { id: string; name: string };
    address_line: string;
    zip_code: string;
  };
  attributes: Array<{ id: string; name: string; value_id: string | null; value_name: string }>;
  variations: Array<{
    id: number;
    attribute_combinations: Array<{ id: string; value_id: string; value_name: string }>;
    price: number;
    available_quantity: number;
    sold_quantity: number;
    picture_ids: string[];
    catalog_product_id: string | null;
  }>;
  status: 'active' | 'paused' | 'closed' | 'under_review' | 'deleted';
  sub_status: string[];
  tags: string[];
  warranty: string;
  catalog_product_id: string | null;
  domain_id: string;
  channels: string[];
}

export interface MLOrder {
  id: number;
  date_created: string;
  date_closed: string | null;
  last_updated: string;
  manufacturer_id: number | null;
  total_amount: number;
  paid_amount: number;
  currency_id: string;
  buyer: { id: number; nickname: string; first_name: string; last_name: string; email: string };
  seller: { id: number; nickname: string; first_name: string; last_name: string; email: string };
  status: 'confirmed' | 'payment_required' | 'payment_in_process' | 'partially_paid' | 'paid' | 'cancelled' | 'invalid';
  status_detail: string;
  tags: string[];
  order_items: Array<{
    item: { id: string; title: string; category_id: string; variation_id: number | null; seller_custom_field: string | null };
    quantity: number;
    unit_price: number;
    full_unit_price: number;
    currency_id: string;
    manufacturing_days: number;
  }>;
  payments: Array<{
    id: number;
    order_id: number;
    payer_id: number;
    collector: { id: number };
    payment_type: string;
    status: 'approved' | 'pending' | 'rejected' | 'refunded' | 'cancelled';
    status_detail: string;
    transaction_amount: number;
    taxes_amount: number;
    shipping_cost: number;
    currency_id: string;
    date_created: string;
    date_approved: string | null;
    date_last_modified: string;
    installments: number;
    installment_amount: number;
    card_id: string | null;
  }>;
  shipping: {
    id: number;
    shipment_type: string;
    date_created: string;
    receiver_address: {
      id: number;
      address_line: string;
      city: { id: string; name: string };
      state: { id: string; name: string };
      country: { id: string; name: string };
      zip_code: string;
      phone: string;
      receiver_name: string;
    };
    shipping_option: {
      cost: number;
      currency_id: string;
      shipping_method_id: number;
      speed: { handling: number; shipping: number };
    };
    status: 'pending' | 'handling' | 'shipped' | 'delivered' | 'not_delivered' | 'cancelled';
    tracking_number: string | null;
    tracking_method: string | null;
    service_id: number;
    carrier_id: number;
    sender_id: number;
    receiver_id: number;
    date_delivered: string | null;
  };
  feedback: { purchase: unknown; sale: unknown };
  context: { channel: string; source: string };
}

export interface MLQuestion {
  id: number;
  date_created: string;
  item_id: string;
  seller_id: number;
  status: 'UNANSWERED' | 'ANSWERED' | 'CLOSED_UNANSWERED' | 'DELETED';
  question: string;
  answer: { text: string; date_created: string; status: 'ACTIVE' | 'DISABLED' } | null;
  from: { id: number; nickname: string };
}

export interface MLWebhookPayload {
  user_id: number;
  resource: string; // Ex: /orders/123456789
  topic: 'orders_v2' | 'items' | 'questions' | 'shipments' | 'payments' | 'messages' | 'claims';
  application_id: number;
  attempts: number;
  sent: string;
  received: string;
}

export interface MLPaginatedResponse<T> {
  paging: { total: number; offset: number; limit: number };
  results: T[];
}

export interface MLSearchResponse<T> extends MLPaginatedResponse<T> {
  site_id: string;
  query: string;
  sort: { id: string; name: string };
  available_sorts: Array<{ id: string; name: string }>;
  filters: Array<{ id: string; name: string; type: string; values: Array<{ id: string; name: string; path: string }> }>;
  available_filters: Array<{ id: string; name: string; type: string; values: Array<{ id: string; name: string; results: number }> }>;
}