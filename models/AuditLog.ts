import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditLog extends Document {
  projectId: mongoose.Types.ObjectId;
  environmentId?: mongoose.Types.ObjectId;
  environmentName?: string;
  userId: mongoose.Types.ObjectId;
  userEmail: string;
  action: string;
  details: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    environmentId: { type: Schema.Types.ObjectId, ref: 'Environment', index: true },
    environmentName: { type: String },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userEmail: { type: String, required: true },
    action: { type: String, required: true },
    details: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
