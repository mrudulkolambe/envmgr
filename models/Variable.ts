import mongoose, { Schema, Document } from 'mongoose';

export interface IVariable extends Document {
  key: string;
  value: string;
  isSecret: boolean;
  environmentId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const VariableSchema = new Schema<IVariable>(
  {
    key: { type: String, required: true },
    value: { type: String, required: true },
    isSecret: { type: Boolean, default: false },
    environmentId: { type: Schema.Types.ObjectId, ref: 'Environment', required: true },
  },
  { timestamps: true }
);

VariableSchema.index({ environmentId: 1, key: 1 }, { unique: true });

export const Variable =
  mongoose.models.Variable || mongoose.model<IVariable>('Variable', VariableSchema);
