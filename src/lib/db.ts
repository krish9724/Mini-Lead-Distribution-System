import mongoose from 'mongoose';
import { Provider } from '@/models/Provider';
import { RotationState } from '@/models/RotationState';
import { Lock } from '@/models/Lock';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lead_distribution';

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
    await seedDatabase();
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export async function seedDatabase() {
  // 1. Seed Providers if they don't exist or count is not 8
  const providerCount = await Provider.countDocuments();
  if (providerCount !== 8) {
    console.log('Seeding providers...');
    await Provider.deleteMany({});
    
    const providersToSeed = [];
    for (let i = 1; i <= 8; i++) {
      providersToSeed.push({
        id: i,
        name: `Provider ${i}`,
        monthlyQuota: 10,
        remainingQuota: 10,
        leadsReceivedCount: 0,
      });
    }
    await Provider.insertMany(providersToSeed);
    console.log('Providers seeded successfully.');
  }

  // 2. Seed Rotation States if they don't exist
  const services = ['Service 1', 'Service 2', 'Service 3'];
  for (const service of services) {
    const stateExists = await RotationState.findOne({ service });
    if (!stateExists) {
      console.log(`Seeding rotation state for ${service}...`);
      await RotationState.create({
        service,
        lastAssignedIndex: -1,
      });
    }
  }

  // 3. Seed Lock document if it doesn't exist
  const lockExists = await Lock.findById('lead_allocation');
  if (!lockExists) {
    console.log('Seeding lead_allocation lock...');
    await Lock.create({
      _id: 'lead_allocation',
      locked: false,
      acquiredAt: new Date(0), // Beginning of time
    });
  }
}
