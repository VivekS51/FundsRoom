import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    let user = await db.user.findUnique({ where: { email } });
    let role = user?.role;

    let customer = null;
    if (!user) {
      // If not a staff user, check if it's a customer
      customer = await db.customer.findFirst({ where: { email } });
      if (!customer || !customer.password) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      }
      role = 'CUSTOMER' as any;
    }

    const hashedPassword = user ? user.password : (customer ? customer.password : null);
    if (!hashedPassword) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isValidPassword = await bcrypt.compare(password, hashedPassword);
    if (!isValidPassword) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const id = user ? user.id : (customer ? customer.id : '');
    const name = user ? user.name : (customer ? customer.name : '');

    const token = jwt.sign(
      { id, role },
      process.env.JWT_SECRET as string,
      { expiresIn: '24h' }
    );

    return NextResponse.json({ token, user: { id, name, email, role } });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
