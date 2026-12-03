import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Environment } from '@/models/Environment';
import { Variable } from '@/models/Variable';
import { AuditLog } from '@/models/AuditLog';

export async function GET(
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

    const env = await Environment.findOne({ _id: envId, projectId: id }).select('_id name');
    if (!env) {
      return NextResponse.json({ error: 'Environment not found' }, { status: 404 });
    }

    const variables = await Variable.find({ environmentId: envId }).lean();
    return NextResponse.json(
      variables.map((v) => ({
        id: v._id.toString(),
        key: v.key,
        value: v.value,
        isSecret: v.isSecret,
        environmentId: v.environmentId.toString(),
      }))
    );
  } catch (error) {
    console.error('Fetch variables error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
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
    const { key, value, isSecret = false } = await request.json();
    if (!key || value === undefined) {
      return NextResponse.json({ error: 'Key and value are required' }, { status: 400 });
    }

    const project = await Project.findById(id).select('_id userId members').lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const env = await Environment.findOne({ _id: envId, projectId: id }).select('_id name');
    if (!env) {
      return NextResponse.json({ error: 'Environment not found' }, { status: 404 });
    }

    const existing = await Variable.findOne({ environmentId: envId, key }).select('_id');
    const variable = await Variable.findOneAndUpdate(
      { environmentId: envId, key },
      { value, isSecret },
      { new: true, upsert: true }
    );

    await AuditLog.create({
      projectId: id,
      environmentId: envId,
      environmentName: env.name,
      userId: auth.userId,
      userEmail: auth.email,
      action: existing ? 'VARIABLE_UPDATED' : 'VARIABLE_CREATED',
      details: `${existing ? 'Updated' : 'Created'} variable "${key}"${isSecret ? ' (secret)' : ''}`,
    });

    return NextResponse.json(
      {
        id: variable._id.toString(),
        key: variable.key,
        value: variable.value,
        isSecret: variable.isSecret,
        environmentId: variable.environmentId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Upsert variable error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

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
    const { variableId } = await request.json();
    if (!variableId) {
      return NextResponse.json({ error: 'variableId is required' }, { status: 400 });
    }

    const project = await Project.findById(id).select('_id userId members').lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }
    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const deletedVar = await Variable.findOneAndDelete({ _id: variableId, environmentId: envId });
    if (deletedVar) {
      const env = await Environment.findById(envId).select('name');
      await AuditLog.create({
        projectId: id,
        environmentId: envId,
        environmentName: env?.name,
        userId: auth.userId,
        userEmail: auth.email,
        action: 'VARIABLE_DELETED',
        details: `Deleted variable "${deletedVar.key}"`,
      });
    }
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error('Delete variable error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
