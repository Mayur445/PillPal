import * as SecureStore from 'expo-secure-store';

export const BASE_URL = 'https://pillpal-api-lpkv.onrender.com';

const ACCESS = 'pp_access';
const REFRESH = 'pp_refresh';

export async function saveTokens(access: string, refresh: string) {
  await SecureStore.setItemAsync(ACCESS, access);
  await SecureStore.setItemAsync(REFRESH, refresh);
}

export async function getAccessToken() {
  return SecureStore.getItemAsync(ACCESS);
}

export async function logout() {
  await SecureStore.deleteItemAsync(ACCESS);
  await SecureStore.deleteItemAsync(REFRESH);
}

async function post(path: string, body: object) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data;
}

export async function register(username: string, email: string, password: string) {
  await post('/api/auth/register/', { username, email, password });
  return login(username, password);
}

export async function login(username: string, password: string) {
  const data = await post('/api/auth/login/', { username, password });
  await saveTokens(data.access, data.refresh);
}

async function refreshAccess(): Promise<boolean> {
  const refresh = await SecureStore.getItemAsync(REFRESH);
  if (!refresh) return false;
  try {
    const data = await post('/api/auth/refresh/', { refresh });
    await SecureStore.setItemAsync(ACCESS, data.access);
    return true;
  } catch {
    await logout();
    return false;
  }
}

export async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const run = async () =>
    fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        Authorization: `Bearer ${await getAccessToken()}`,
      },
    });
  let res = await run();
  if (res.status === 401 && (await refreshAccess())) res = await run();
  return res;
}