import { Router } from 'express';
import prompt from './routes/prompt.js';

export function setupRoutes() {
  const router = Router();

  prompt(router);

  return router;
}
