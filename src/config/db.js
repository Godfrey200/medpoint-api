import mongoose from "mongoose";
import env from "./env.js";

/**
 * Connect to MongoDB using Mongoose.
 * Uses the validated MONGODB_URI from env.js.
 * Throws on failure so the server does not start with a broken DB connection.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      // Recommended options for Mongoose 8+
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
