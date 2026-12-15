const bcrypt = require('bcryptjs');
const { connectDB } = require('./config/db');
const { User } = require('./models');

// Connects to MongoDB and makes sure indexes (e.g. unique email) exist.
async function initDatabase() {
  await connectDB();
  await User.init();
}

// Public registration only creates CONTRIBUTORS, so the first ADMIN comes from .env.
async function ensureAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return null;

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const admin = await User.create({
    name: ADMIN_NAME || 'Administrator',
    email,
    passwordHash,
    role: 'ADMIN',
  });
  console.log(`Default admin created: ${email}`);
  return admin;
}

module.exports = { initDatabase, ensureAdmin };
