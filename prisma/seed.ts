import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 10);

  const roles: Role[] = ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'];
  
  for (const role of roles) {
    const email = `${role.toLowerCase()}@test.com`;
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: `${role} User`,
        password,
        role,
      },
    });
    console.log(`Seeded user ${email}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
