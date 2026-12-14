import type { Request, Response } from 'express';
import { createApiApp } from '../server/app';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const routedPath = urlObj.searchParams.get('__path');

  if (routedPath !== null) {
    urlObj.searchParams.delete('__path');
    const qs = urlObj.searchParams.toString();
    const cleanPath = routedPath.replace(/^\/+/, '');
    req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
  } else if (urlObj.pathname === '/api/index') {
    const qs = urlObj.searchParams.toString();
    req.url = `/api${qs ? `?${qs}` : ''}`;
  } else if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? req.url : `/${req.url}`}`;
  }

  return app(req, res);
}
