import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { ZodError, type ZodType } from 'zod'

/**
 * Every API response has the same shape:
 *   success: { ok: true, data }
 *   failure: { ok: false, error: { code, message, fields? } }
 */
export class ApiError extends Error {
  constructor(public status: ContentfulStatusCode, public code: string, message: string, public fields?: Record<string, string>) {
    super(message)
  }
}

export const ok = <T>(c: Context, data: T, status: ContentfulStatusCode = 200) => c.json({ ok: true as const, data }, status)

export const badRequest = (message: string, fields?: Record<string, string>) => new ApiError(400, 'BAD_REQUEST', message, fields)
export const unauthorized = (message = 'Please sign in to continue.') => new ApiError(401, 'UNAUTHORIZED', message)
export const forbidden = (message = 'You don’t have permission to do that.') => new ApiError(403, 'FORBIDDEN', message)
export const notFound = (message = 'Not found.') => new ApiError(404, 'NOT_FOUND', message)
export const conflict = (message: string, code = 'CONFLICT') => new ApiError(409, code, message)

/** Parses untrusted input with a zod schema. Unknown keys are stripped (no mass assignment). */
export function parse<T>(schema: ZodType<T>, input: unknown): T {
  return schema.parse(input)
}

export async function body<T>(c: Context, schema: ZodType<T>): Promise<T> {
  let raw: unknown
  try { raw = await c.req.json() } catch { throw badRequest('The request body must be valid JSON.') }
  return parse(schema, raw)
}

export function toErrorResponse(err: unknown, c: Context) {
  if (err instanceof ApiError) {
    const issues = (err as ApiError & { issues?: unknown[] }).issues
    return c.json({ ok: false as const, error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}), ...(issues ? { issues } : {}) } }, err.status)
  }
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {}
    for (const i of err.issues) fields[i.path.join('.') || '_'] ??= i.message
    return c.json({ ok: false as const, error: { code: 'VALIDATION', message: 'Please check the highlighted fields.', fields } }, 400)
  }
  const e = err as { code?: number; keyValue?: Record<string, unknown> }
  if (e?.code === 11000) {
    const field = Object.keys(e.keyValue ?? {})[0] ?? 'value'
    return c.json({ ok: false as const, error: { code: 'DUPLICATE', message: `That ${field} is already in use.`, fields: { [field]: 'Already in use.' } } }, 409)
  }
  console.error('[liyonsa] Unhandled API error', err)
  return c.json({ ok: false as const, error: { code: 'SERVER_ERROR', message: 'Something went wrong on our side. Please try again.' } }, 500)
}
