import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']);
    if (authError) return authError;

    const challan = await db.challan.findUnique({
      where: { id: (await params).id },
      include: {
        customer: true,
        items: true,
      },
    });

    if (!challan) {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }

    return NextResponse.json({ data: challan });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN']);
    if (authError) return authError;

    const challan = await db.challan.findUnique({ where: { id: (await params).id } });
    if (challan) {
      await db.challan.delete({ where: { id: (await params).id } });
      const user = getUserFromRequest(req);
      if (user) {
        await db.activityLog.create({
          data: {
            action: 'DELETED',
            entity: 'CHALLAN',
            details: `Removed challan: ${challan.challanNumber}`,
            userId: user.id,
          },
        });
      }
    }
    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Challan not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
