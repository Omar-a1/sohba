const mongoose = require("mongoose");
const { MONGODB_URI, MONGODB_USERNAME, MONGODB_PASSWORD } = require("./config");

// Cache connection across Vercel serverless invocations
let cached = global.__sohbaMongoose;
if (!cached) {
  cached = global.__sohbaMongoose = { conn: null, promise: null };
}

async function connectDb() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI environment variable is not set. Add MONGODB_URI, MONGODB_USERNAME, and MONGODB_PASSWORD in your environment."
    );
  }

  if (!cached.promise) {
    const options = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    };

    if (MONGODB_USERNAME) {
      options.user = MONGODB_USERNAME;
    }
    if (MONGODB_PASSWORD) {
      options.pass = MONGODB_PASSWORD;
    }

    cached.promise = mongoose.connect(MONGODB_URI, options).then((m) => m);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
}

async function closeDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}

module.exports = {
  connectDb,
  closeDb,
};
