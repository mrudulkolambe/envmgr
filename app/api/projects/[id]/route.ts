import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { AuditLog } from '@/models/AuditLog';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    await connectDB();
    const project = await Project.findById(id).lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({
      id: project._id.toString(),
      name: project.name,
      description: project.description ?? '',
      userId: project.userId.toString(),
      createdAt: project.createdAt,
    });
  } catch (error) {
    console.error('Fetch project error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    await connectDB();
    const project = await Project.findById(id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (auth.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can update project settings' }, { status: 403 });
    }

    const { name, description } = await request.json();
    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    await project.save();

    await AuditLog.create({
      projectId: project._id,
      userId: auth.userId,
      userEmail: auth.email,
      action: 'PROJECT_UPDATED',
      details: `Updated project settings (name: "${project.name}")`,
    });

    return NextResponse.json({
      id: project._id.toString(),
      name: project.name,
      description: project.description ?? '',
    });
  } catch (error) {
    console.error('Update project error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
