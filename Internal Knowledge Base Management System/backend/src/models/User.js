const mongoose = require('mongoose');

const ROLES = ['CONTRIBUTOR', 'ADMIN'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 160 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'CONTRIBUTOR', required: true },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
module.exports = User;
