export type UserInfo = {
  id: string;
  email: string;
  name: string | null;
  role: 'admin' | 'user';
  plan: 'free' | 'max' | 'max_lifetime' | string;
  planExpiresAt: string | null;
};

export async function fetchJson<T = any>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed with ${res.status}`);
  }
  return data as T;
}

export function planLabel(plan: string | undefined | null): string {
  switch (plan) {
    case 'max_lifetime':
      return 'Max Lifetime';
    case 'max':
      return 'Claude Max';
    case 'free':
    default:
      return 'Free';
  }
}

export function planBadgeClass(plan: string | undefined | null): string {
  switch (plan) {
    case 'max_lifetime':
      return 'bg-amber-100 text-amber-900 ring-amber-300';
    case 'max':
      return 'bg-violet-100 text-violet-900 ring-violet-300';
    default:
      return 'bg-stone-100 text-stone-700 ring-stone-300';
  }
}
