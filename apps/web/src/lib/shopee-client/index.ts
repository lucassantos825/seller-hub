import type {
  ShopeeOAuthTokens,
  ShopeeShop,
  ShopeeItem,
  ShopeeOrder,
  ShopeeWebhookPayload,
  ShopeePaginatedResponse,
  ShopeeLogisticsChannel,
} from './types';

const SHOPEE_API_BASE = 'https://partner.shopeemobile.com';

export interface ShopeeClientConfig {
  partnerId: string;
  partnerKey: string;
  redirectUri: string;
  accessToken?: string;
  refreshToken?: string;
  shopId?: number;
}

export class ShopeeClient {
  private config: ShopeeClientConfig;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: number = 0;
  private shopId: number | null = null;

  constructor(config: ShopeeClientConfig) {
    this.config = config;
    this.accessToken = config.accessToken ?? null;
    this.refreshToken = config.refreshToken ?? null;
    this.shopId = config.shopId ?? null;
  }

  setTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.tokenExpiry = Date.now() + expiresIn * 1000;
  }

  setShopId(shopId: number): void {
    this.shopId = shopId;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getShopId(): number | null {
    return this.shopId;
  }

  isTokenExpired(): boolean {
    return Date.now() >= this.tokenExpiry - 60000; // 1 min buffer
  }

  private generateSign(path: string, timestamp: number, accessToken?: string): string {
    const crypto = require('crypto');
    const baseString = `${this.config.partnerId}${path}${timestamp}${accessToken || ''}${this.config.partnerKey}`;
    return crypto.createHmac('sha256', this.config.partnerKey).update(baseString).digest('hex');
  }

  private async request<T>(path: string, params: Record<string, string | number | boolean> = {}, method: 'GET' | 'POST' = 'GET', body?: unknown): Promise<T> {
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.generateSign(path, timestamp, this.accessToken || undefined);

    const queryParams = new URLSearchParams({
      partner_id: this.config.partnerId,
      timestamp: String(timestamp),
      sign,
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    });

    if (this.accessToken) {
      queryParams.append('access_token', this.accessToken);
    }

    if (this.shopId) {
      queryParams.append('shop_id', String(this.shopId));
    }

    const url = `${SHOPEE_API_BASE}${path}?${queryParams.toString()}`;

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Shopee API error: ${error.message || response.statusText}`);
    }

    const result = await response.json();
    if (result.error && result.error !== '') {
      throw new Error(`Shopee API error: ${result.message} (${result.error})`);
    }

    return result.response || result;
  }

  // OAuth
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      partner_id: this.config.partnerId,
      redirect: this.config.redirectUri,
      state,
      scope: 'shop.manage order.manage product.manage logistics.manage',
    });
    return `https://partner.shopeemobile.com/api/v2/shop/auth_partner?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string, shopId: number): Promise<ShopeeOAuthTokens> {
    const path = '/api/v2/auth/token/get';
    const timestamp = Math.floor(Date.now() / 1000);
    const baseString = `${this.config.partnerId}${path}${timestamp}${this.config.partnerKey}`;
    const sign = require('crypto').createHmac('sha256', this.config.partnerKey).update(baseString).digest('hex');

    const params = new URLSearchParams({
      partner_id: this.config.partnerId,
      code,
      shop_id: String(shopId),
      timestamp: String(timestamp),
      sign,
    });

    const response = await fetch(`${SHOPEE_API_BASE}${path}?${params}`, { method: 'POST' });
    if (!response.ok) throw new Error('Token exchange failed');

    const tokens = (await response.json()) as ShopeeOAuthTokens;
    this.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    this.setShopId(tokens.shop_id);
    return tokens;
  }

  async refreshAccessToken(): Promise<ShopeeOAuthTokens> {
    if (!this.refreshToken || !this.shopId) {
      throw new Error('No refresh token or shop ID available');
    }

    const path = '/api/v2/auth/access_token/get';
    const timestamp = Math.floor(Date.now() / 1000);
    const baseString = `${this.config.partnerId}${path}${timestamp}${this.refreshToken}${this.config.partnerKey}`;
    const sign = require('crypto').createHmac('sha256', this.config.partnerKey).update(baseString).digest('hex');

    const params = new URLSearchParams({
      partner_id: this.config.partnerId,
      refresh_token: this.refreshToken,
      shop_id: String(this.shopId),
      timestamp: String(timestamp),
      sign,
    });

    const response = await fetch(`${SHOPEE_API_BASE}${path}?${params}`, { method: 'POST' });
    if (!response.ok) throw new Error('Token refresh failed');

    const tokens = (await response.json()) as ShopeeOAuthTokens;
    this.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    return tokens;
  }

  private async ensureValidToken(): Promise<void> {
    if (!this.accessToken || this.isTokenExpired()) {
      if (this.refreshToken && this.shopId) {
        await this.refreshAccessToken();
      } else {
        throw new Error('No valid access token and no refresh token available');
      }
    }
  }

  // Shop
  async getShopInfo(): Promise<ShopeeShop> {
    await this.ensureValidToken();
    return this.request<ShopeeShop>('/api/v2/shop/get_shop_base_info', {}, 'GET');
  }

  // Items
  async getItemList(params: { offset?: number; page_size?: number; item_status?: string; keyword?: string } = {}): Promise<ShopeePaginatedResponse<ShopeeItem>> {
    await this.ensureValidToken();
    return this.request<ShopeePaginatedResponse<ShopeeItem>>('/api/v2/product/get_item_base_info', params, 'GET');
  }

  async getItemDetail(itemIds: number[]): Promise<ShopeeItem[]> {
    await this.ensureValidToken();
    return this.request<ShopeeItem[]>('/api/v2/product/get_item_base_info', { item_id_list: JSON.stringify(itemIds) }, 'POST');
  }

  // Orders
  async getOrderList(params: {
    order_status?: string;
    create_time_from?: number;
    create_time_to?: number;
    update_time_from?: number;
    update_time_to?: number;
    page_size?: number;
    cursor?: string;
  } = {}): Promise<ShopeePaginatedResponse<ShopeeOrder>> {
    await this.ensureValidToken();
    return this.request<ShopeePaginatedResponse<ShopeeOrder>>('/api/v2/order/get_order_list', params, 'GET');
  }

  async getOrderDetail(orderSnList: string[]): Promise<ShopeeOrder[]> {
    await this.ensureValidToken();
    return this.request<ShopeeOrder[]>('/api/v2/order/get_order_detail', { order_sn_list: JSON.stringify(orderSnList) }, 'POST');
  }

  // Logistics
  async getLogisticsChannels(): Promise<ShopeeLogisticsChannel[]> {
    await this.ensureValidToken();
    return this.request<ShopeeLogisticsChannel[]>('/api/v2/logistics/get_channel_list', {}, 'GET');
  }

  // Webhook validation
  static validateWebhookSignature(payload: string, signature: string, partnerKey: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = crypto.createHmac('sha256', partnerKey).update(payload).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }
}

/**
 * Creates a ShopeeClient from stored tokens
 */
export function createShopeeClientFromStored(
  partnerId: string,
  partnerKey: string,
  redirectUri: string,
  accessToken: string,
  refreshToken: string,
  expiresIn: number,
  shopId: number
): ShopeeClient {
  const client = new ShopeeClient({ partnerId, partnerKey, redirectUri });
  client.setTokens(accessToken, refreshToken, expiresIn);
  client.setShopId(shopId);
  return client;
}