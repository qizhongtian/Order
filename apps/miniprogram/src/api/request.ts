import { API_BASE_URL, API_MODE, CLOUD_RUN, STORAGE_KEYS } from '@/config';

export class ApiError extends Error {
  code: string;
  statusCode: number;

  constructor(message: string, code = 'ERROR', statusCode = 0) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  url: string;
  method?: Method;
  data?: Record<string, any>;
  /** 静默模式：不自动弹出错误提示 */
  silent?: boolean;
  showLoading?: boolean;
}

interface RawResponse {
  statusCode: number;
  body: any;
}

function compactData(data?: Record<string, any>) {
  if (!data) return undefined;
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
}

function toast(message: string) {
  uni.showToast({ title: message, icon: 'none', duration: 2000 });
}

let redirecting = false;

function handleUnauthorized() {
  uni.removeStorageSync(STORAGE_KEYS.token);
  if (redirecting) return;
  redirecting = true;
  setTimeout(() => {
    redirecting = false;
  }, 2000);
  uni.reLaunch({ url: '/pages/home/index' });
}

/** 统一出口：HTTP 直连 或 微信云托管内网调用 */
function send(options: RequestOptions, token: string): Promise<RawResponse> {
  const method = options.method || 'GET';
  const header: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) header.Authorization = `Bearer ${token}`;

  if (API_MODE === 'cloudrun') {
    return new Promise<RawResponse>((resolve, reject) => {
      const cloud = (uni as any).cloud;
      if (!cloud || !cloud.callContainer) {
        reject(new ApiError('当前基础库不支持云托管调用，请升级微信版本', 'CLOUD_UNSUPPORTED'));
        return;
      }
      cloud.callContainer({
        config: { env: CLOUD_RUN.env },
        path: `/api/v1${options.url}`,
        method,
        header: { 'X-WX-SERVICE': CLOUD_RUN.service, ...header },
        data: compactData(options.data),
        success: (res: any) => resolve({ statusCode: res.statusCode, body: res.data }),
        fail: () => reject(new ApiError('网络连接失败，请检查网络后重试', 'NETWORK_ERROR')),
      });
    });
  }

  return new Promise<RawResponse>((resolve, reject) => {
    uni.request({
      url: API_BASE_URL + options.url,
      method,
      data: compactData(options.data),
      timeout: 15000,
      header,
      success: (res) => resolve({ statusCode: res.statusCode, body: res.data }),
      fail: () => reject(new ApiError('网络连接失败，请检查网络后重试', 'NETWORK_ERROR')),
    });
  });
}

export async function request<T = any>(options: RequestOptions): Promise<T> {
  const token = uni.getStorageSync(STORAGE_KEYS.token);
  if (options.showLoading) uni.showLoading({ title: '加载中', mask: true });

  try {
    const res = await send(options, token);
    const body = res.body as any;

    if (res.statusCode === 401) {
      handleUnauthorized();
      const err = new ApiError(body?.message || '登录已过期', 'UNAUTHORIZED', 401);
      if (!options.silent) toast(err.message);
      throw err;
    }

    if (body && body.code === 'SUCCESS') return body.data as T;

    const err = new ApiError(
      body?.message || '请求失败，请稍后重试',
      body?.code || 'ERROR',
      res.statusCode,
    );
    if (!options.silent) toast(err.message);
    throw err;
  } catch (err) {
    if (err instanceof ApiError) {
      if (!options.silent && err.code === 'NETWORK_ERROR') toast(err.message);
      throw err;
    }
    const fallback = new ApiError('请求失败，请稍后重试', 'ERROR');
    if (!options.silent) toast(fallback.message);
    throw fallback;
  } finally {
    if (options.showLoading) uni.hideLoading();
  }
}

export const http = {
  get: <T = any>(url: string, data?: Record<string, any>, opts?: Partial<RequestOptions>) =>
    request<T>({ url, method: 'GET', data, ...opts }),
  post: <T = any>(url: string, data?: Record<string, any>, opts?: Partial<RequestOptions>) =>
    request<T>({ url, method: 'POST', data, ...opts }),
  put: <T = any>(url: string, data?: Record<string, any>, opts?: Partial<RequestOptions>) =>
    request<T>({ url, method: 'PUT', data, ...opts }),
  patch: <T = any>(url: string, data?: Record<string, any>, opts?: Partial<RequestOptions>) =>
    request<T>({ url, method: 'PATCH', data, ...opts }),
  delete: <T = any>(url: string, data?: Record<string, any>, opts?: Partial<RequestOptions>) =>
    request<T>({ url, method: 'DELETE', data, ...opts }),
};
