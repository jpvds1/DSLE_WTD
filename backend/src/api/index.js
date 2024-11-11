import { Router } from 'express';
import prompt from './routes/prompt.js';
import express from 'express';
import refactor from './routes/refactor.js';

export function setupRoutes() {
  const router = Router();
  router.use(express.json());

  prompt(router);
  refactor(router);

  return router;
}
