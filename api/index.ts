import { createApp } from '../server/app.ts';

// Vercel serverless entrypoint (Node runtime).
// The full Express API is reused as-is; Vite/WebSocket wiring stays in server.ts
// for local development only.
const app = createApp();

export default app;
