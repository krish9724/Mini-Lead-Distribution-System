import mongoose, { Schema } from 'mongoose';

export interface ILock {
  _id: string; // lock name
  locked: boolean;
  acquiredAt: Date;
}

const LockSchema: Schema = new Schema({
  _id: { type: String, required: true },
  locked: { type: Boolean, required: true, default: false },
  acquiredAt: { type: Date, required: true, default: Date.now },
});

export const Lock = mongoose.models.Lock || mongoose.model<ILock>('Lock', LockSchema);
