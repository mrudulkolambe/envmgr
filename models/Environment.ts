import mongoose, { Schema, Document } from 'mongoose';

export interface IEnvironment extends Document {
  name: string;
  description?: string;
  projectId: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  deletedBy?: mongoose.Types.ObjectId | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EnvironmentSchema = new Schema<IEnvironment>(
  {
    name: { type: String, required: true },
    description: { type: String },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Environment =
  mongoose.models.Environment || mongoose.model<IEnvironment>('Environment', EnvironmentSchema);
