const mongoose = require('mongoose');
const { env } = require('./env');

const connectDB = async (uri = env.mongodbUri) => {
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });

  if (!env.isTest) {
    console.log(`[db] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);
  }

  return conn;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

const getDBStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

module.exports = { connectDB, disconnectDB, getDBStatus };
