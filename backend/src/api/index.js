import { Router } from 'express';
import prompt from './routes/prompt.js';
import express from 'express';

export function setupRoutes() {
  const router = Router();
  router.use(express.json());

  prompt(router);

  return router;
}
