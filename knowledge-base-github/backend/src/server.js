require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy backend/.env.example to backend/.env and set it.');
  process.exit(1);
}

const app = require('./app');
const { initDatabase, ensureAdmin } = require('./bootstrap');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await initDatabase();
    await ensureAdmin();
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}/api`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    console.error('Check MONGODB_URI, your Atlas user/password and that your IP is allowed in Atlas Network Access.');
    process.exit(1);
  }
})();
