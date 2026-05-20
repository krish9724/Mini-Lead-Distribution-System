import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { acquireLock, releaseLock } from '@/lib/lock';
import { allocateProviders } from '@/lib/allocation';
import { Lead } from '@/models/Lead';

export async function POST(req: Request) {
  try {
    await connectDB();
    
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { name, phone, city, service, description } = body;

    // Basic validation
    if (!name || !phone || !city || !service || !description) {
      return NextResponse.json(
        { error: 'All fields are required (name, phone, city, service, description)' },
        { status: 400 }
      );
    }

    // Sanitize phone number (strip whitespace)
    const sanitizedPhone = String(phone).trim();

    if (!['Service 1', 'Service 2', 'Service 3'].includes(service)) {
      return NextResponse.json(
        { error: 'Invalid service type. Must be Service 1, Service 2, or Service 3.' },
        { status: 400 }
      );
    }

    // Acquire lock to serialize lead submission and allocation
    await acquireLock('lead_allocation');

    try {
      // 1. Check for duplicates
      const existingLead = await Lead.findOne({ phone: sanitizedPhone, service });
      if (existingLead) {
        return NextResponse.json(
          { error: 'Duplicate lead: A lead with this phone number already exists for this service.' },
          { status: 409 }
        );
      }

      // 2. Allocate providers
      const assignedProviders = await allocateProviders(service);

      // 3. Create lead document
      const lead = await Lead.create({
        name: name.trim(),
        phone: sanitizedPhone,
        city: city.trim(),
        service,
        description: description.trim(),
        assignedProviders,
      });

      return NextResponse.json({ success: true, lead }, { status: 201 });
    } finally {
      // Always release lock, even if check/allocation fails
      await releaseLock('lead_allocation');
    }
  } catch (error: any) {
    console.error('Lead creation API failed:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
