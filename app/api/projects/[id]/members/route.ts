import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { User } from '@/models/User';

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

    const memberIds = [project.userId, ...(project.members || [])];
    const users = await User.find({ _id: { $in: memberIds } })
      .select('_id name email role')
      .lean();

    return NextResponse.json(
      users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        isOwner: u._id.toString() === project.userId.toString(),
      }))
    );
  } catch (error) {
    console.error('Fetch project members error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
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
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const project = await Project.findById(id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (auth.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can manage project members' }, { status: 403 });
    }

    await Project.updateOne({ _id: id }, { $addToSet: { members: userId } });
    return NextResponse.json({ added: true }, { status: 200 });
  } catch (error) {
    console.error('Add project member error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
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
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const project = await Project.findById(id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (auth.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can manage project members' }, { status: 403 });
    }

    await Project.updateOne({ _id: id }, { $pull: { members: userId } });
    return NextResponse.json({ removed: true }, { status: 200 });
  } catch (error) {
    console.error('Remove project member error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
