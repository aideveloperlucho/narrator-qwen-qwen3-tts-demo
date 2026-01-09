import cors from 'cors';

/**
 * CORS configuration for Express
 * Allows requests from Angular frontend
 */
export const corsMiddleware = cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

