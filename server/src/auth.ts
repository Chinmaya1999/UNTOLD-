import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { PERMISSIONS, type Permission, type User as PublicUser } from '../../shared/types.ts';
import { config } from './config.ts';
import { User } from './models.ts';
import { HttpError } from './services/orders.ts';

declare global { namespace Express { interface Request { user?: PublicUser } } }

const COOKIE = 'untold_session';
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

export function startSession(res: Response, user: { _id: unknown; tokenVersion: number }) {
  const token = jwt.sign({ sub: String(user._id), v: user.tokenVersion }, config.jwtSecret, { expiresIn: '7d' });
  res.cookie(COOKIE, token, { httpOnly: true, secure: config.https, sameSite: 'lax', maxAge: 7 * 864e5, path: '/' });
}
export const endSession = (res: Response) => res.clearCookie(COOKIE, { path: '/' });
export const publicUser = (u: { _id: unknown; email: string; name: string; role: string; member: boolean }): PublicUser =>
  ({ id: String(u._id), email: u.email, name: u.name, role: u.role as PublicUser['role'], member: u.member });

/** Reads the session and re-loads the user, so role changes apply immediately. */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const { sub, v } = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as { sub: string; v: number };
      const u = await User.findById(sub);
      if (u && u.tokenVersion === v) req.user = publicUser(u);
    } catch (e) {
      if (!(e instanceof jwt.JsonWebTokenError)) return next(e);
    }
  }
  next();
}
export function requireUser(req: Request, _res: Response, next: NextFunction) {
  next(req.user ? undefined : new HttpError(401, 'Please sign in.'));
}
export const requirePermission = (p: Permission) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new HttpError(401, 'Please sign in.'));
  next(PERMISSIONS[req.user.role].includes(p) ? undefined : new HttpError(403, 'Your role does not allow this.'));
};
