const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/alangship_connect';
  const forceMemory = process.env.USE_MEMORY_DB === 'true';
  const allowFallback = process.env.AUTO_MEMORY_FALLBACK !== 'false';

  if (!forceMemory) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
      return { conn, isMemory: false };
    } catch (error) {
      if (!allowFallback) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        process.exit(1);
      }
      console.warn(`Could not reach MongoDB at "${uri}" (${error.message}).`);
      console.warn('Starting built-in in-memory MongoDB fallback so you can preview immediately...');
    }
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('alangship_connect');
    const conn = await mongoose.connect(memUri);
    console.log('In-Memory MongoDB Ready (data resets when server stops).');
    console.log('To persist data permanently, set MONGODB_URI in server/.env to MongoDB Atlas or local MongoDB.');
    return { conn, isMemory: true };
  } catch (memError) {
    console.error(`MongoDB Fallback Error: ${memError.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
