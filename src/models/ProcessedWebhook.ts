import mongoose, { Schema, Document } from 'mongoose';

export interface IProcessedWebhook extends Document {
  eventId: string;
  processedAt: Date;
}

const ProcessedWebhookSchema: Schema = new Schema({
  eventId: { type: String, required: true, unique: true },
  processedAt: { type: Date, default: Date.now },
});

export const ProcessedWebhook = mongoose.models.ProcessedWebhook || mongoose.model<IProcessedWebhook>('ProcessedWebhook', ProcessedWebhookSchema);
