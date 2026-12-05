import { handle } from '@hono/node-server/vercel'
import { app } from '../server/app'

/** Vercel serverless entry (Node.js runtime): every /api/* request goes to the one Hono app. */
export default handle(app)
