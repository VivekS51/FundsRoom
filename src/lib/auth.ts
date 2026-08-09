import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

export interface TokenPayload {
  id: string;
  role: string;
}

export function getUserFromRequest(req: NextRequest): TokenPayload | null {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
    return decoded;
  } catch (err) {
    return null;
  }
}

export function requireRole(req: NextRequest, allowedRoles: string[]): NextResponse | null {
  const user = getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!allowedRoles.includes(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return null; // Null means authorized
}
