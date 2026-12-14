import crypto from 'crypto';
import type { APIRequestContext } from '@playwright/test';

export const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'canceled';

export interface FreshUser {
  id: number;
  name: string;
  email: string;
  password: string;
}

export interface ApiJsonResult<T = Record<string, unknown>> {
  status: number;
  ok: boolean;
  body: T;
}

export interface LoginApiResponseBody {
  message?: string;
  token?: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    login_attempts?: number;
    locked_until?: string | null;
  };
  error?: string;
}

export interface CheckoutApiResponseBody {
  message?: string;
  orderId?: number;
  error?: string;
}

export interface UpdateOrderStatusResponseBody {
  message?: string;
  error?: string;
}

export interface RegisterFreshUserOptions {
  prefix?: string;
  name?: string;
  password?: string;
  browserName?: string;
}

/**
 * Registers a unique isolated customer account via POST /api/register so
 * destructive or stateful tests (lockout counters, checkout orders) never
 * pollute shared seeded accounts like test@eshop.com.
 */
export async function registerFreshUser(
  request: APIRequestContext,
  options: RegisterFreshUserOptions = {},
): Promise<FreshUser> {
  const prefix = (options.prefix || 'user').replace(/[^a-zA-Z0-9_-]/g, '_');
  const browser = (options.browserName || 'any').replace(/[^a-zA-Z0-9_-]/g, '_');
  const randomSuffix = crypto.randomBytes(4).toString('hex');
  const email = `${prefix}_${browser}_${Date.now()}_${randomSuffix}@eshop.test`;
  const name = options.name || `Auto User ${randomSuffix}`;
  const password = options.password || 'Test1234!';

  const response = await request.post(`${API_BASE_URL}/api/register`, {
    data: { name, email, password },
  });

  const body = (await response.json()) as { id?: number; message?: string; error?: string };
  if (!response.ok() || typeof body.id !== 'number') {
    throw new Error(
      `registerFreshUser failed (HTTP ${response.status()}): ${JSON.stringify(body)}`,
    );
  }

  return {
    id: body.id,
    name,
    email,
    password,
  };
}

/**
 * Calls POST /api/login directly and returns status + parsed JSON payload
 * without throwing on 4xx responses, allowing tests to inspect 200/401/403 contracts.
 */
export async function loginViaApi(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<ApiJsonResult<LoginApiResponseBody>> {
  const response = await request.post(`${API_BASE_URL}/api/login`, {
    data: { email, password },
  });

  const body = (await response.json()) as LoginApiResponseBody;
  return {
    status: response.status(),
    ok: response.ok(),
    body,
  };
}

/**
 * Authenticates as the seeded admin account via POST /api/login and returns the JWT token.
 */
export async function getAdminToken(
  request: APIRequestContext,
  email: string = process.env.TEST_ADMIN_EMAIL || 'admin@eshop.com',
  password: string = process.env.TEST_ADMIN_PASSWORD || 'Admin123!',
): Promise<string> {
  const result = await loginViaApi(request, email, password);
  if (result.status !== 200 || !result.body.token) {
    throw new Error(
      `getAdminToken failed for ${email} (HTTP ${result.status}): ${JSON.stringify(result.body)}`,
    );
  }
  return result.body.token;
}

/**
 * Creates an order via POST /api/checkout using the supplied Bearer JWT token.
 */
export async function createOrderViaApi(
  request: APIRequestContext,
  token: string,
  payload: { total_amount: number; shipping_address?: string },
): Promise<ApiJsonResult<CheckoutApiResponseBody>> {
  const response = await request.post(`${API_BASE_URL}/api/checkout`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    data: {
      total_amount: payload.total_amount,
      shipping_address: payload.shipping_address ?? '227 Nguyen Van Cu, Q5, TP.HCM',
    },
  });

  const body = (await response.json()) as CheckoutApiResponseBody;
  return {
    status: response.status(),
    ok: response.ok(),
    body,
  };
}

/**
 * Updates an order's lifecycle status via PUT /api/admin/orders/:id/status.
 */
export async function updateOrderStatusViaApi(
  request: APIRequestContext,
  token: string,
  orderId: number,
  status: OrderStatus,
): Promise<ApiJsonResult<UpdateOrderStatusResponseBody>> {
  const response = await request.put(`${API_BASE_URL}/api/admin/orders/${orderId}/status`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    data: { status },
  });

  const body = (await response.json()) as UpdateOrderStatusResponseBody;
  return {
    status: response.status(),
    ok: response.ok(),
    body,
  };
}
