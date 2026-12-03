import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { hashPassword, signJWT } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    await connectDB();
    const userCount = await User.countDocuments();
    const isSelfHosted = process.env.NEXT_PUBLIC_SELF_HOSTED === 'true';

    // In self-hosted mode, only allow signup if no users exist yet (initial admin setup)
    if (isSelfHosted && userCount > 0) {
      return NextResponse.json(
        { error: 'Public signup is disabled in self-hosted mode. Contact your admin.' },
        { status: 403 }
      );
    }

    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const existing = await User.findOne({ email }).select('_id');
    if (existing) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const hashedPassword = await hashPassword(password);
    const role = userCount === 0 ? 'admin' : 'member';
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    const userId = user._id.toString();
    const token = signJWT({ userId, email: user.email, role });

    return NextResponse.json(
      {
        token,
        user: {
          id: userId,
          name: user.name,
          email: user.email,
          role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
