import mongoose, { Schema, Document } from 'mongoose';

export interface IProvider extends Document {
  id: number;
  name: string;
  monthlyQuota: number;
  remainingQuota: number;
  leadsReceivedCount: number;
}

const ProviderSchema: Schema = new Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  monthlyQuota: { type: Number, required: true, default: 10 },
  remainingQuota: { type: Number, required: true, default: 10 },
  leadsReceivedCount: { type: Number, required: true, default: 0 },
});

export const Provider = mongoose.models.Provider || mongoose.model<IProvider>('Provider', ProviderSchema);
