// Creates backend/.env and frontend/.env from the examples (only if they do not exist yet).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');

function ensure(dir, transform = (s) => s) {
  const example = path.join(root, dir, '.env.example');
  const target = path.join(root, dir, '.env');
  if (fs.existsSync(target)) return console.log(`✔ ${dir}/.env already exists - left untouched`);
  fs.writeFileSync(target, transform(fs.readFileSync(example, 'utf8')));
  console.log(`✔ created ${dir}/.env`);
}

ensure('backend', (s) =>
  s.replace('change-me-to-a-long-random-string', crypto.randomBytes(32).toString('hex'))
);
ensure('frontend');

console.log('\nNEXT: open backend/.env and paste your MongoDB connection string into MONGODB_URI');
console.log('Then start everything with:  npm run dev');
console.log('Open http://localhost:5173  |  Admin login: admin@kb.com / Admin@123\n');
