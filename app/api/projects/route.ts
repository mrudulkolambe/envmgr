import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Environment } from '@/models/Environment';

export async function GET(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await connectDB();
    const query =
      auth.role === 'admin'
        ? { isDeleted: { $ne: true } }
        : { isDeleted: { $ne: true }, $or: [{ userId: auth.userId }, { members: auth.userId }] };

    const projects = await Project.find(query).sort({ createdAt: -1 }).lean();
    const projectIds = projects.map((p) => p._id);
    const environments = await Environment.find({ projectId: { $in: projectIds }, isDeleted: { $ne: true } }).lean();

    const result = projects.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description ?? null,
      userId: p.userId.toString(),
      createdAt: p.createdAt,
      environments: environments
        .filter((e) => e.projectId.toString() === p._id.toString())
        .map((e) => ({
          id: e._id.toString(),
          name: e.name,
          projectId: e.projectId.toString(),
        })),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Fetch projects error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await connectDB();
    const { name, description } = await request.json();
    if (!name) {
      return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
    }

    const project = await Project.create({
      name,
      description,
      userId: auth.userId,
      members: [],
    });

    await Environment.create({
      name: 'dev',
      projectId: project._id,
    });

    return NextResponse.json(
      {
        id: project._id.toString(),
        name: project.name,
        description: project.description ?? null,
        userId: project.userId.toString(),
        createdAt: project.createdAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create project error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
