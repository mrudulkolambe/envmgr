import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Environment } from '@/models/Environment';
import { AuditLog } from '@/models/AuditLog';

export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await connectDB();
    const { name, description, projectId } = await request.json();
    if (!name || !projectId) {
      return NextResponse.json({ error: 'Name and projectId are required' }, { status: 400 });
    }

    const project = await Project.findById(projectId).select('_id userId members').lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const environment = await Environment.create({
      name,
      description,
      projectId,
    });

    await AuditLog.create({
      projectId,
      environmentId: environment._id,
      environmentName: environment.name,
      userId: auth.userId,
      userEmail: auth.email,
      action: 'ENV_CREATED',
      details: `Created environment "${environment.name}"`,
    });

    return NextResponse.json(
      {
        id: environment._id.toString(),
        name: environment.name,
        description: environment.description ?? null,
        projectId: environment.projectId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create environment error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
