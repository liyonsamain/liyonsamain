import { handle } from 'hono/vercel'
import { app } from '../server/app'

/**
 * Vercel serverless entry (Node.js runtime, web-standard Request/Response handlers):
 * every /api/* request goes to the one Hono app.
 */
const handler = handle(app)

export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler
export const OPTIONS = handler
