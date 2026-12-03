import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { comparePassword, hashPassword, signJWT } from '@/lib/auth';
import { sendMail } from '@/lib/mail';

async function ensureSelfHostedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'Admin';

  if (!adminEmail || !adminPassword) return;

  const existing = await User.findOne({ email: adminEmail }).select('_id');
  if (!existing) {
    const hashedPassword = await hashPassword(adminPassword);
    await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
    });
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    await ensureSelfHostedAdmin();

    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const userId = user._id.toString();
    const role = user.role || 'member';
    const token = signJWT({ userId, email: user.email, role });

    // Send login notification email
    sendMail({
      to: user.email,
      subject: 'New Login to EnvMgr',
      text: `Hi ${user.name},\n\nA new login to your EnvMgr account was detected at ${new Date().toUTCString()}.\n\nIf this wasn't you, please reset your password immediately.`,
    }).catch((err) => console.error('Login email error:', err));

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
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
