import { Provider } from '@/models/Provider';
import { RotationState } from '@/models/RotationState';

const POOLS: Record<string, number[]> = {
  'Service 1': [2, 3, 4],
  'Service 2': [6, 7, 8],
  'Service 3': [2, 3, 5, 6, 7, 8],
};

const MANDATORY: Record<string, number[]> = {
  'Service 1': [1],
  'Service 2': [5],
  'Service 3': [1, 4],
};

/**
 * Allocates a lead to exactly 3 providers based on service rules,
 * rotating remaining slots fairly among pool providers, and respecting quotas.
 * 
 * @param service The service type ('Service 1', 'Service 2', 'Service 3')
 * @returns Array of assigned provider IDs
 */
export async function allocateProviders(service: string): Promise<number[]> {
  // 1. Fetch all 8 providers to have their status in memory
  const providers = await Provider.find({}).sort({ id: 1 });
  const providerMap = new Map(providers.map((p) => [p.id, p]));

  const mandatoryIds = MANDATORY[service] || [];
  const poolIds = POOLS[service] || [];
  
  const chosenIds: number[] = [];

  // 2. Select mandatory providers if they have remaining quota
  for (const mId of mandatoryIds) {
    const prov = providerMap.get(mId);
    if (prov && prov.remainingQuota > 0) {
      chosenIds.push(mId);
    }
  }

  // 3. Determine how many pool providers we need
  let slotsNeeded = 3 - chosenIds.length;

  if (slotsNeeded > 0 && poolIds.length > 0) {
    // Fetch rotation state for this service
    let rotation = await RotationState.findOne({ service });
    if (!rotation) {
      rotation = new RotationState({ service, lastAssignedIndex: -1 });
    }

    let currentIndex = rotation.lastAssignedIndex;
    const poolSize = poolIds.length;
    let checkedCount = 0;

    // Loop through the pool circularly starting from the next index
    while (slotsNeeded > 0 && checkedCount < poolSize) {
      currentIndex = (currentIndex + 1) % poolSize;
      checkedCount++;

      const pId = poolIds[currentIndex];
      const prov = providerMap.get(pId);

      // Check if provider is valid, has quota, and is not already chosen
      if (prov && prov.remainingQuota > 0 && !chosenIds.includes(pId)) {
        chosenIds.push(pId);
        slotsNeeded--;
        // Update the last assigned index to the current pool index
        rotation.lastAssignedIndex = currentIndex;
      }
    }

    // Save the rotation state if it was modified
    if (rotation.isModified('lastAssignedIndex')) {
      await rotation.save();
    }
  }

  // 4. Update the quota and count for the chosen providers
  for (const id of chosenIds) {
    const prov = providerMap.get(id);
    if (prov) {
      prov.remainingQuota -= 1;
      prov.leadsReceivedCount += 1;
      await prov.save();
    }
  }

  return chosenIds;
}
