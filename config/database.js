const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  if (isConnected) return mongoose.connection;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to your .env file.');
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      // Never log the URI itself - it contains credentials.
    });
    isConnected = true;
    console.log(`[db] Connected to MongoDB Atlas (db: ${mongoose.connection.name})`);
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    throw err;
  }

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('[db] MongoDB disconnected');
  });

  return mongoose.connection;
}

module.exports = { connectDB };
