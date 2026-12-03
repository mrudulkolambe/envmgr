import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Environment } from '@/models/Environment';
import { AuditLog } from '@/models/AuditLog';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; envId: string }> }
) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id, envId } = await params;

  try {
    await connectDB();
    const project = await Project.findById(id).select('_id userId members').lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const env = await Environment.findOneAndUpdate(
      { _id: envId, projectId: id, isDeleted: { $ne: true } },
      { $set: { deletedAt: new Date(), deletedBy: auth.userId, isDeleted: true } },
      { new: true, strict: false }
    );

    if (!env) {
      return NextResponse.json({ error: 'Environment not found' }, { status: 404 });
    }

    await AuditLog.create({
      projectId: id,
      environmentId: env._id,
      environmentName: env.name,
      userId: auth.userId,
      userEmail: auth.email,
      action: 'ENV_DELETED',
      details: `Soft-deleted environment "${env.name}"`,
    });

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error('Soft delete environment error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
