import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Lead } from '@/models/Lead';
import { Provider } from '@/models/Provider';
import { ProcessedWebhook } from '@/models/ProcessedWebhook';
import { RotationState } from '@/models/RotationState';
import { Lock } from '@/models/Lock';

export async function POST() {
  try {
    await connectDB();

    // Clear all collections
    await Lead.deleteMany({});
    await ProcessedWebhook.deleteMany({});
    await Lock.deleteMany({});
    await Provider.deleteMany({});
    await RotationState.deleteMany({});

    // Seed providers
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

    // Seed rotation states
    const services = ['Service 1', 'Service 2', 'Service 3'];
    for (const service of services) {
      await RotationState.create({
        service,
        lastAssignedIndex: -1,
      });
    }

    // Seed lock
    await Lock.create({
      _id: 'lead_allocation',
      locked: false,
      acquiredAt: new Date(0),
    });

    console.log('Database fully reset to seeded state.');

    return NextResponse.json({
      success: true,
      message: 'Database has been fully reset to initial seed state.',
    }, { status: 200 });

  } catch (error: any) {
    console.error('Failed to reset database:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
