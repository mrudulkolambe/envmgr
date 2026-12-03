import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Environment } from '@/models/Environment';
import { Variable } from '@/models/Variable';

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
    const project = await Project.findById(id).select('_id userId members').lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const isOwner = project.userId.toString() === auth.userId;
    const isMember = project.members?.some((m: { toString(): string }) => m.toString() === auth.userId);
    if (auth.role !== 'admin' && !isOwner && !isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const environments = await Environment.find({ projectId: id, isDeleted: { $ne: true } }).lean();
    const envIds = environments.map((e) => e._id);
    const variables = await Variable.find({ environmentId: { $in: envIds } }).lean();

    const result = environments.map((e) => ({
      id: e._id.toString(),
      name: e.name,
      description: e.description ?? null,
      projectId: e.projectId.toString(),
      variables: variables
        .filter((v) => v.environmentId.toString() === e._id.toString())
        .map((v) => ({
          id: v._id.toString(),
          key: v.key,
          value: v.value,
          isSecret: v.isSecret,
          environmentId: v.environmentId.toString(),
        })),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Fetch environments error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
