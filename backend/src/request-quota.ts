import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

// Verify signatures before using account identity. Route guards still enforce
// account status, session revocation and permissions independently.
export function requestQuotaKey(secret: string) {
  const jwt = new JwtService({ secret });
  return (req: Request): string => {
    const header = req.headers.authorization;
    if (secret && header?.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(header.slice(7), { algorithms: ['HS256'] });
        if (typeof payload.sub === 'string' && payload.sub) return `account:${payload.sub}`;
      } catch { /* Invalid tokens remain in the anonymous IP quota. */ }
    }
    return `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
  };
}
