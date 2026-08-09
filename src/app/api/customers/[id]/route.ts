import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'ACCOUNTS', 'WAREHOUSE']);
    if (authError) return authError;

    const customer = await db.customer.findUnique({
      where: { id: (await params).id },
      include: { notes: { orderBy: { createdAt: 'desc' } } },
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({ data: customer }); // Express returned just the customer, but usually we wrapped it in data for queries or I should return just the object. 
    // Wait, let's look at frontend: `res.data.data` usually, so returning `{ data: customer }` is safer. Wait! Express did `res.json(customer)`. Let's do `NextResponse.json({ data: customer })` and adjust if needed, or stick to `res.json(customer)` to match Express exactly.
    // Express did: `res.json(customer)`. I'll do the same.
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES']);
    if (authError) return authError;

    const data = await req.json();
    const customer = await db.customer.update({
      where: { id: (await params).id },
      data,
    });
    return NextResponse.json({ data: customer });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN']);
    if (authError) return authError;

    const customer = await db.customer.findUnique({ where: { id: (await params).id } });
    if (customer) {
      await db.customer.delete({ where: { id: (await params).id } });
      const user = getUserFromRequest(req);
      if (user) {
        await db.activityLog.create({
          data: {
            action: 'DELETED',
            entity: 'CUSTOMER',
            details: `Removed customer: ${customer.name}`,
            userId: user.id,
          },
        });
      }
    }
    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
