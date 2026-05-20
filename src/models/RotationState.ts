import mongoose, { Schema, Document } from 'mongoose';

export interface IRotationState extends Document {
  service: string; // 'Service 1', 'Service 2', 'Service 3'
  lastAssignedIndex: number;
}

const RotationStateSchema: Schema = new Schema({
  service: { type: String, required: true, unique: true },
  lastAssignedIndex: { type: Number, required: true, default: -1 },
});

export const RotationState = mongoose.models.RotationState || mongoose.model<IRotationState>('RotationState', RotationStateSchema);
