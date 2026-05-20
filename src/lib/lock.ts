import { Lock } from '@/models/Lock';

/**
 * Acquires a distributed lock using MongoDB.
 * Uses atomic updates. If the lock is already held and not expired, it retries.
 * If the lock is held but expired (older than 10 seconds), it overrides it.
 */
export async function acquireLock(
  lockName: string,
  timeoutMs = 15000,
  retryIntervalMs = 100
): Promise<boolean> {
  const start = Date.now();
  const lockExpirationMs = 10000; // 10 seconds threshold for crash override

  while (Date.now() - start < timeoutMs) {
    try {
      const expirationDate = new Date(Date.now() - lockExpirationMs);
      
      // Try to acquire the lock:
      // Either locked is false/not-true, OR the acquiredAt timestamp is older than expiration date (override)
      const result = await Lock.updateOne(
        {
          _id: lockName,
          $or: [
            { locked: { $ne: true } },
            { acquiredAt: { $lt: expirationDate } }
          ]
        },
        {
          $set: {
            locked: true,
            acquiredAt: new Date()
          }
        },
        { upsert: true }
      );

      // If we modified an existing lock document or upserted a new one, we acquired it.
      if (result.modifiedCount > 0 || result.upsertedCount > 0) {
        return true;
      }
    } catch (error) {
      // Upserting concurrently might throw a duplicate key error.
      // This is expected, so we ignore it and retry.
    }
    
    // Wait before retrying
    await new Promise((resolve) => setTimeout(resolve, retryIntervalMs));
  }

  throw new Error(`Lock acquisition timeout for: ${lockName}`);
}

/**
 * Releases the distributed lock.
 */
export async function releaseLock(lockName: string): Promise<void> {
  try {
    await Lock.updateOne(
      { _id: lockName },
      { $set: { locked: false } }
    );
  } catch (error) {
    console.error(`Failed to release lock ${lockName}:`, error);
  }
}
