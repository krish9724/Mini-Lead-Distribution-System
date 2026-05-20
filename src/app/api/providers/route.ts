import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Provider } from '@/models/Provider';
import { Lead } from '@/models/Lead';

export async function GET() {
  try {
    await connectDB();

    // Fetch all providers sorted by ID
    const providers = await Provider.find({}).sort({ id: 1 });
    
    // Fetch all leads sorted by newest first
    const allLeads = await Lead.find({}).sort({ createdAt: -1 });

    // Map leads to providers in memory to avoid multiple queries
    const providersWithLeads = providers.map((provider) => {
      const assignedLeads = allLeads.filter((lead) =>
        lead.assignedProviders.includes(provider.id)
      );

      return {
        id: provider.id,
        name: provider.name,
        monthlyQuota: provider.monthlyQuota,
        remainingQuota: provider.remainingQuota,
        leadsReceivedCount: provider.leadsReceivedCount,
        leads: assignedLeads,
      };
    });

    return NextResponse.json({ providers: providersWithLeads });
  } catch (error: any) {
    console.error('Failed to fetch providers dashboard data:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
