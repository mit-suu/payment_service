import dotenv from 'dotenv';
import mongoose from 'mongoose';

import connectDB from '../config/db.js';
import ClientApp from '../models/ClientApp.js';

dotenv.config();

const clients = [
  {
    client_id: 'client_demo_1',
    name: 'Demo Client 1',
    api_key: 'demo_key_1_abc',
  },
  {
    client_id: 'client_demo_2',
    name: 'Demo Client 2',
    api_key: 'demo_key_2_xyz',
  },
  {
    client_id: 'flintflow_prod',
    name: 'Flintflow',
    api_key: 'flintflow-hiep-123456',
  },
];

try {
  await connectDB();

  for (const client of clients) {
    await ClientApp.updateOne(
      { client_id: client.client_id },
      { $set: client, $setOnInsert: { created_at: new Date() } },
      { upsert: true },
    );
  }

  console.log('Seeded demo clients');
} catch (error) {
  console.error('Failed to seed demo clients:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
