import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'ACCOUNTS', 'WAREHOUSE']);
    if (authError) return authError;

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search');
    const status = searchParams.get('status');

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search } },
      ];
    }
    if (status) {
      where.status = status;
    }

    const [customers, total] = await Promise.all([
      db.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.customer.count({ where }),
    ]);

    return NextResponse.json({ data: customers, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES']);
    if (authError) return authError;

    const data = await req.json();
    const customer = await db.customer.create({ data });

    const user = getUserFromRequest(req);
    if (user) {
      await db.activityLog.create({
        data: {
          action: 'CREATED',
          entity: 'CUSTOMER',
          details: `Added new customer: ${customer.name}`,
          userId: user.id,
        },
      });
    }

    return NextResponse.json(customer, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
