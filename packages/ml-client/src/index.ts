import type {
  MLOAuthTokens,
  MLUser,
  MLItem,
  MLOrder,
  MLQuestion,
  MLWebhookPayload,
  MLPaginatedResponse,
  MLSearchResponse,
} from './types';

const ML_API_BASE = 'https://api.mercadolibre.com';

export interface MLClientConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  accessToken?: string;
  refreshToken?: string;
}

export class MLClient {
  private config: MLClientConfig;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: MLClientConfig) {
    this.config = config;
    this.accessToken = config.accessToken ?? null;
    this.refreshToken = config.refreshToken ?? null;
  }

  setTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.tokenExpiry = Date.now() + expiresIn * 1000;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  isTokenExpired(): boolean {
    return Date.now() >= this.tokenExpiry - 60000; // 1 min buffer
  }

  async refreshAccessToken(): Promise<MLOAuthTokens> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      refresh_token: this.refreshToken,
    });

    const response = await fetch(`${ML_API_BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Token refresh failed: ${error.error_description || response.statusText}`);
    }

    const tokens = (await response.json()) as MLOAuthTokens;
    this.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    return tokens;
  }

  async ensureValidToken(): Promise<string> {
    if (!this.accessToken || this.isTokenExpired()) {
      if (this.refreshToken) {
        await this.refreshAccessToken();
      } else {
        throw new Error('No valid access token and no refresh token available');
      }
    }
    return this.accessToken!;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await this.ensureValidToken();
    const response = await fetch(`${ML_API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (response.status === 401) {
      // Token might have been revoked, try refresh once
      if (this.refreshToken) {
        await this.refreshAccessToken();
        const newToken = await this.ensureValidToken();
        const retryResponse = await fetch(`${ML_API_BASE}${endpoint}`, {
          ...options,
          headers: {
            'Authorization': `Bearer ${newToken}`,
            'Content-Type': 'application/json',
            ...options.headers,
          },
        });
        if (!retryResponse.ok) {
          const error = await retryResponse.json().catch(() => ({}));
          throw new Error(`API error: ${error.message || retryResponse.statusText}`);
        }
        return retryResponse.json();
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`API error: ${error.message || response.statusText}`);
    }

    return response.json();
  }

  // OAuth
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      state,
      scope: 'read write offline_access',
    });
    return `https://auth.mercadolibre.com.ar/authorization?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string): Promise<MLOAuthTokens> {
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
      redirect_uri: this.config.redirectUri,
    });

    const response = await fetch(`${ML_API_BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Token exchange failed: ${error.error_description || response.statusText}`);
    }

    const tokens = (await response.json()) as MLOAuthTokens;
    this.setTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    return tokens;
  }

  // User
  async getCurrentUser(): Promise<MLUser> {
    return this.request<MLUser>('/users/me');
  }

  async getUser(userId: number): Promise<MLUser> {
    return this.request<MLUser>(`/users/${userId}`);
  }

  // Items
  async getItem(itemId: string): Promise<MLItem> {
    return this.request<MLItem>(`/items/${itemId}`);
  }

  async getItems(itemIds: string[]): Promise<MLItem[]> {
    const ids = itemIds.join(',');
    return this.request<MLItem[]>(`/items?ids=${ids}`);
  }

  async searchItems(params: {
    q?: string;
    seller_id?: number;
    category?: string;
    status?: string;
    offset?: number;
    limit?: number;
    sort?: string;
  }): Promise<MLSearchResponse<MLItem>> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return this.request<MLSearchResponse<MLItem>>(`/sites/MLB/search?${searchParams.toString()}`);
  }

  async createItem(item: Partial<MLItem>): Promise<MLItem> {
    return this.request<MLItem>('/items', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  }

  async updateItem(itemId: string, item: Partial<MLItem>): Promise<MLItem> {
    return this.request<MLItem>(`/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  }

  async deleteItem(itemId: string): Promise<void> {
    await this.request(`/items/${itemId}`, { method: 'DELETE' });
  }

  // Orders
  async getOrder(orderId: number): Promise<MLOrder> {
    return this.request<MLOrder>(`/orders/${orderId}`);
  }

  async getOrders(params: {
    seller?: number;
    buyer?: number;
    status?: string;
    date_from?: string;
    date_to?: string;
    offset?: number;
    limit?: number;
    sort?: string;
  }): Promise<MLPaginatedResponse<MLOrder>> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return this.request<MLPaginatedResponse<MLOrder>>(`/orders/search?${searchParams.toString()}`);
  }

  // Questions
  async getQuestions(params: { item_id?: string; seller_id?: number; status?: string; limit?: number; offset?: number }): Promise<MLPaginatedResponse<MLQuestion>> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) searchParams.append(key, String(value));
    });
    return this.request<MLPaginatedResponse<MLQuestion>>(`/questions/search?${searchParams.toString()}`);
  }

  async answerQuestion(questionId: number, answer: string): Promise<MLQuestion> {
    return this.request<MLQuestion>(`/questions/${questionId}`, {
      method: 'POST',
      body: JSON.stringify({ text: answer }),
    });
  }

  // Webhook validation
  static validateWebhookSignature(payload: string, signature: string, secret: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  }
}

/**
 * Creates an MLClient from stored tokens
 */
export function createMLClientFromStored(
  clientId: string,
  clientSecret: string,
  redirectUri: string,
  accessToken: string,
  refreshToken: string,
  expiresIn: number
): MLClient {
  const client = new MLClient({ clientId, clientSecret, redirectUri });
  client.setTokens(accessToken, refreshToken, expiresIn);
  return client;
}