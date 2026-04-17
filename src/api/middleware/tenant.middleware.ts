import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';

export const extractTenant = (req: AuthRequest, res: Response, next: NextFunction) => {
  // Extract tenant from subdomain or header
  const host = req.get('host') || '';
  const subdomain = host.split('.')[0];
  
  // Check if subdomain is a valid tenant identifier (not 'www', 'api', etc.)
  const reservedSubdomains = ['www', 'api', 'admin', 'app'];
  
  if (subdomain && !reservedSubdomains.includes(subdomain)) {
    req.tenantId = subdomain;
  }
  
  // Also check for tenant in header
  const tenantHeader = req.get('X-Tenant-ID');
  if (tenantHeader) {
    req.tenantId = tenantHeader;
  }
  
  next();
};

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}
