/**
 * Small client for the LIYONSA API. Same-origin requests with the session cookie;
 * every response is `{ ok, data }` or `{ ok: false, error }`.
 */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>, public issues?: { key: string; name: string; issue: string; available: number }[]) {
    super(message)
  }
}

export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: { accept: 'application/json', ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'We couldn’t reach LIYONSA. Check your connection and try again.')
  }
  const json = await res.json().catch(() => null) as { ok: boolean; data?: T; error?: { code: string; message: string; fields?: Record<string, string>; issues?: ApiError['issues'] } } | null
  if (!res.ok || !json?.ok) {
    const e = json?.error
    throw new ApiError(res.status, e?.code ?? 'ERROR', e?.message ?? 'Something went wrong. Please try again.', e?.fields, e?.issues)
  }
  return json.data as T
}

/* Shapes returned by the API (see server/services). */

export type ApiUser = { id: string; name: string; email?: string; phone?: string; role: 'customer' | 'admin'; createdAt: string; addresses: ApiAddress[] }
export type ApiAddress = { _id: string; label: string; name?: string; phone?: string; line: string; city: string; district: string; isDefault: boolean }

export type ApiCart = {
  lines: { key: string; productId: string; variant?: string; qty: number; name: string; image: string; unitPrice: number; lineTotal: number; available: number; issue: 'unavailable' | 'insufficient_stock' | null }[]
  wishlist: string[]
  coupon: { code: string; label: string } | null
  quote: { count: number; subtotal: number; discount: number; delivery: number; total: number; freeDeliveryOver: number; couponError: string | null; blocked: boolean }
  notice?: string | null
  saved?: boolean
}

export type ApiOrder = {
  number: string
  status: string
  createdAt: string
  customer: { name: string; phone: string; email?: string }
  address: { line: string; city: string; district: string; notes?: string }
  items: { productId: string; name: string; variant?: string; image: string; unitPrice: number; qty: number; lineTotal: number }[]
  subtotal: number
  discount: number
  delivery: number
  total: number
  coupon?: string
  payment: { method: 'cod' | 'online'; label: string; status: string }
  history: { status: string; at: string }[]
  tracking?: { courier: string; number: string }
  canCancel: boolean
}

export type ApiStore = {
  delivery: { fee: number; freeOver: number; estimate: string }
  payments: { cod: boolean; codMax: number; online: boolean }
  orders: { guestCheckout: boolean; cancelWindowHours: number }
  districts: string[]
}

/** Remembers guest order tokens in this browser, so the confirmation and tracking pages survive a refresh. */
export const orderTokens = {
  get: (n: string) => { try { return localStorage.getItem(`ly_order_${n}`) ?? undefined } catch { return undefined } },
  set: (n: string, t: string) => { try { localStorage.setItem(`ly_order_${n}`, t) } catch { /* storage unavailable */ } },
}
