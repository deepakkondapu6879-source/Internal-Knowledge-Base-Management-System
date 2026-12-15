const mongoose = require('mongoose');

// Connects to MongoDB (Atlas or local). All data is stored in the database - nothing in memory.
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is missing. Add your MongoDB connection string to .env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  return mongoose.connection;
}

module.exports = { connectDB, mongoose };
