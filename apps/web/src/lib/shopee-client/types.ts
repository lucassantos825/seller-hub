/**
 * Shopee API Types
 * Baseado na documentação oficial do Shopee Open Platform
 */

export interface ShopeeOAuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: 'Bearer';
  shop_id: number;
  merchant_id: number;
}

export interface ShopeeShop {
  shop_id: number;
  account_id: number;
  region: string;
  shop_name: string;
  account_email: string;
  account_phone: string;
  status: 'NORMAL' | 'FROZEN' | 'BANNED';
  create_time: number;
  update_time: number;
  cbsc_region: string;
  auth_expire_time: number;
}

export interface ShopeeItem {
  item_id: number;
  item_name: string;
  item_sku: string;
  model_list: Array<{
    model_id: number;
    model_sku: string;
    model_name: string;
    model_quantity: number;
    model_price: number; // em centavos
    wholesale_price_list: Array<{ min_count: number; price: number }>;
  }>;
  image: { image_id: string; url: string }[];
  category_id: number;
  attribute_list: Array<{ attribute_id: number; value_id: number; value_name: string }>;
  description: string;
  weight: number; // em gramas
  dimension: { length: number; width: number; height: number };
  logistics_info: { logistic_id: number; enabled: boolean; shipping_fee: number; size_id: number }[];
  pre_order: boolean;
  days_to_ship: number;
  item_status: 'NORMAL' | 'BANNED' | 'DELETED' | 'UNLIST';
  create_time: number;
  update_time: number;
}

export interface ShopeeOrder {
  ordersn: string;
  order_status: 'UNPAID' | 'READY_TO_SHIP' | 'PROCESSED' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED' | 'IN_CANCEL' | 'TO_CONFIRM_RECEIVE';
  create_time: number;
  update_time: number;
  days_to_ship: number;
  shipping_carrier: string;
  tracking_number: string;
  recipient_address: {
    name: string;
    phone: string;
    full_address: string;
    province: string;
    city: string;
    district: string;
    town: string;
    zipcode: string;
  };
  buyer_username: string;
  buyer_user_id: number;
  estimated_shipping_fee: number;
  actual_shipping_fee: number;
  goods_to_declare: boolean;
  note: string;
  note_update_time: number;
  item_list: Array<{
    item_id: number;
    item_name: string;
    item_sku: string;
    model_id: number;
    model_name: string;
    model_sku: string;
    model_quantity_purchased: number;
    model_original_price: number;
    model_discounted_price: number;
    wholesale: boolean;
    add_on_deal: boolean;
    main_item: boolean;
    promotion_type: number;
    promotion_id: number;
  }>;
  pay_time: number;
  dropshipper: string;
  dropshipper_phone: string;
  split_up: boolean;
  buyer_cancel_reason: string;
  cancel_by: string;
  cancel_reason: string;
  actual_shipping_fee_confirmed: boolean;
  fulfillment_flag: string;
  pickup_done_time: number;
  first_mile_tracking_number: string;
  invoice_data: {
    number: string;
    series: string;
    access_key: string;
    emit_time: number;
  } | null;
}

export interface ShopeeWebhookPayload {
  code: number;
  message: string;
  data: {
    resource: string;
    shop_id: number;
    timestamp: number;
  };
}

export interface ShopeePaginatedResponse<T> {
  total_count: number;
  next_offset: number;
  more: boolean;
  response: T[];
}

export interface ShopeeLogisticsChannel {
  logistics_id: number;
  logistics_name: string;
  enabled: boolean;
  size_id: number;
  shipping_fee: number;
}