/**
 * Seed script — idempotent.
 *
 * Creates:
 *   - Admin user:  minhmeocute11102012@gmail.com  /  Binhminh12
 *   - Redeem code: MAXCLAUDE  (lifetime Claude Max, unlimited uses)
 *
 * Usage:  bun /home/z/my-project/scripts/seed.ts
 */
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const db = new PrismaClient();

const ADMIN_EMAIL = 'minhmeocute11102012@gmail.com';
const ADMIN_PASSWORD = 'Binhminh12';
const ADMIN_NAME = 'Admin';

const REDEEM_CODE = 'MAXCLAUDE';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

async function main() {
  console.log('→ Seeding admin user…');
  const existing = await db.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (existing) {
    await db.user.update({
      where: { id: existing.id },
      data: {
        role: 'admin',
        plan: 'max_lifetime',
        planExpiresAt: null,
        passwordHash: hashPassword(ADMIN_PASSWORD), // ensure password is reset to known value
        name: ADMIN_NAME,
      },
    });
    console.log(`  ✓ Existing user promoted to admin: ${ADMIN_EMAIL}`);
  } else {
    await db.user.create({
      data: {
        email: ADMIN_EMAIL,
        name: ADMIN_NAME,
        passwordHash: hashPassword(ADMIN_PASSWORD),
        role: 'admin',
        plan: 'max_lifetime',
        planExpiresAt: null,
      },
    });
    console.log(`  ✓ Admin user created: ${ADMIN_EMAIL}`);
  }

  console.log('→ Seeding MAXCLAUDE redeem code…');
  const code = await db.redeemCode.findUnique({ where: { code: REDEEM_CODE } });
  if (code) {
    await db.redeemCode.update({
      where: { code: REDEEM_CODE },
      data: { planType: 'max_lifetime', durationDays: null, maxUses: -1 },
    });
    console.log('  ✓ MAXCLAUDE code updated (lifetime, unlimited uses)');
  } else {
    await db.redeemCode.create({
      data: {
        code: REDEEM_CODE,
        planType: 'max_lifetime',
        durationDays: null,
        maxUses: -1,
      },
    });
    console.log('  ✓ MAXCLAUDE code created (lifetime, unlimited uses)');
  }

  console.log('\n✅ Seed complete.');
  console.log('   Admin login:');
  console.log(`     email:    ${ADMIN_EMAIL}`);
  console.log(`     password: ${ADMIN_PASSWORD}`);
  console.log(`   Redeem code: ${REDEEM_CODE}  (lifetime Claude Max)`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
