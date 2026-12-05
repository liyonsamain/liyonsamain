import { randomInt } from 'node:crypto'
import { app } from '../server/app'

type Json = Record<string, unknown>
export type ApiResult<T = Json> = { status: number; body: { ok: boolean; data: T; error: { code: string; message: string; fields?: Record<string, string> } }; headers: Headers }

/**
 * A tiny browser stand-in: keeps cookies between calls and sends requests
 * from its own IP so rate limits don't leak between tests.
 */
export class Client {
  cookies = new Map<string, string>()
  ip = `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}`

  async call<T = Json>(method: string, path: string, json?: unknown, headers: Record<string, string> = {}): Promise<ApiResult<T>> {
    const h: Record<string, string> = { 'x-forwarded-for': this.ip, ...headers }
    if (this.cookies.size) h.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ')
    if (json !== undefined) h['content-type'] ??= 'application/json'
    const res = await app.request(path, { method, headers: h, body: json === undefined ? undefined : typeof json === 'string' ? json : JSON.stringify(json) })
    for (const sc of res.headers.getSetCookie()) {
      const [pair, ...attrs] = sc.split(';')
      const [k, v] = pair.split('=')
      const expired = attrs.some((a) => /max-age=0/i.test(a) || /expires=thu, 01 jan 1970/i.test(a))
      if (expired || !v) this.cookies.delete(k.trim())
      else this.cookies.set(k.trim(), v)
    }
    return { status: res.status, body: await res.json(), headers: res.headers }
  }

  get = <T = Json>(path: string) => this.call<T>('GET', path)
  post = <T = Json>(path: string, json: unknown = {}, headers?: Record<string, string>) => this.call<T>('POST', path, json, headers)
}

let n = 0
/** A unique, valid Sri Lankan mobile number per call. */
export const phone = () => `07${String(70000000 + (++n * 7919) % 29999999).padStart(8, '0')}`
