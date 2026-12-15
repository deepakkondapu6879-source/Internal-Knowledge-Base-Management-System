// Optional demo data:  npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { mongoose, User, Article } = require('./models');
const { initDatabase, ensureAdmin } = require('./bootstrap');

(async () => {
  await initDatabase();
  const admin = await ensureAdmin();

  const email = 'contributor@kb.com';
  let alice = await User.findOne({ email });
  if (!alice) {
    alice = await User.create({
      name: 'Demo Contributor',
      email,
      passwordHash: await bcrypt.hash('Contrib@123', 10),
      role: 'CONTRIBUTOR',
    });
  }

  if ((await Article.countDocuments()) === 0) {
    const now = new Date();
    await Article.insertMany([
      {
        title: 'How to request VPN access',
        content:
          'Raise a ticket on the IT portal, choose "VPN Access", add your manager as approver and wait for the confirmation email. Access is usually granted within one business day.',
        status: 'APPROVED',
        author: alice._id,
        reviewedBy: admin ? admin._id : null,
        reviewedAt: now,
        publishedAt: now,
      },
      {
        title: 'Onboarding checklist for new joiners',
        content:
          '1. Collect your laptop from IT. 2. Set up email and MFA. 3. Join the team chat channels. 4. Complete the security awareness course in your first week.',
        status: 'PENDING',
        author: alice._id,
      },
      {
        title: 'My rough notes on deployments',
        content: 'run the script and hope it works',
        status: 'REJECTED',
        rejectionReason: 'Too vague - please add the exact deployment steps and rollback plan.',
        author: alice._id,
        reviewedBy: admin ? admin._id : null,
        reviewedAt: now,
      },
    ]);
  }

  console.log('Seed complete.\n  Admin       : ' + (process.env.ADMIN_EMAIL || '-') + ' / ' + (process.env.ADMIN_PASSWORD || '-'));
  console.log('  Contributor : contributor@kb.com / Contrib@123');
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
