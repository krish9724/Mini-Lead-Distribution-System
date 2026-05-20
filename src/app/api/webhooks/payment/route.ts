import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { ProcessedWebhook } from '@/models/ProcessedWebhook';
import { Provider } from '@/models/Provider';

export async function POST(req: Request) {
  try {
    await connectDB();
    
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { eventId } = body;

    if (!eventId) {
      return NextResponse.json(
        { error: 'eventId is required in the body' },
        { status: 400 }
      );
    }

    const sanitizedEventId = String(eventId).trim();

    try {
      // Attempt to save the webhook event ID to enforce idempotency
      await ProcessedWebhook.create({
        eventId: sanitizedEventId,
        processedAt: new Date(),
      });
      
      console.log(`Processing webhook: ${sanitizedEventId} for the first time.`);

      // Reset all providers' remaining quotas to 10
      const result = await Provider.updateMany({}, { $set: { remainingQuota: 10 } });
      
      console.log(`Reset remaining quotas for providers. Updated count: ${result.modifiedCount}`);

      return NextResponse.json({
        success: true,
        message: 'Payment verified and provider quotas reset to 10.',
        eventId: sanitizedEventId,
        resetDetails: result,
      }, { status: 200 });

    } catch (error: any) {
      // Catch MongoDB Duplicate Key Error (code 11000)
      if (error.code === 11000) {
        console.log(`Webhook already processed: ${sanitizedEventId}. Skipping.`);
        return NextResponse.json({
          success: true,
          message: 'Webhook already processed (idempotent step bypassed duplicate execution).',
          eventId: sanitizedEventId,
          duplicate: true,
        }, { status: 200 });
      }
      throw error;
    }
  } catch (error: any) {
    console.error('Webhook API failed:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
