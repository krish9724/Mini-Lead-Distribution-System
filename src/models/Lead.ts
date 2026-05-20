import mongoose, { Schema, Document } from 'mongoose';

export interface ILead extends Document {
  name: string;
  phone: string;
  city: string;
  service: string; // 'Service 1', 'Service 2', 'Service 3'
  description: string;
  assignedProviders: number[]; // Array of provider IDs (1-8)
  createdAt: Date;
}

const LeadSchema: Schema = new Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  city: { type: String, required: true },
  service: { 
    type: String, 
    required: true, 
    enum: ['Service 1', 'Service 2', 'Service 3'] 
  },
  description: { type: String, required: true },
  assignedProviders: { type: [Number], required: true, default: [] },
  createdAt: { type: Date, default: Date.now },
});

// Enforce unique phone number per service at the database level
LeadSchema.index({ phone: 1, service: 1 }, { unique: true });

export const Lead = mongoose.models.Lead || mongoose.model<ILead>('Lead', LeadSchema);
