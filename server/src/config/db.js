import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  try {
    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(env.MONGODB_URI, {
      autoIndex: true,
    });

    console.log(`✅ [VayuOps DB] Connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);

    // Verify replica set capability (required for atomic scheduling transactions)
    const admin = conn.connection.db.admin();
    const status = await admin.command({ hello: 1 });
    if (!status.setName) {
      console.warn(
        '⚠️  [VayuOps DB] Warning: MongoDB is running in standalone mode without a replicaSet. ' +
        'Multi-document ACID transactions require MongoDB Atlas or a local replica set (rs0).'
      );
    } else {
      console.log(`🔒 [VayuOps DB] Replica Set active (${status.setName}) — ACID transactions enabled.`);
    }
  } catch (error) {
    console.error(`❌ [VayuOps DB] Connection failed: ${error.message}`);
    process.exit(1);
  }
};