import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { PasswordResetToken } from '@/models/PasswordResetToken';
import { hashPassword } from '@/lib/auth';
import { sendMail } from '@/lib/mail';

export async function POST(request: Request) {
  try {
    await connectDB();
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json({ error: 'Token and new password are required' }, { status: 400 });
    }

    const resetRecord = await PasswordResetToken.findOne({
      token,
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired password reset link' },
        { status: 400 }
      );
    }

    const user = await User.findById(resetRecord.userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    user.password = await hashPassword(password);
    await user.save();

    // Mark token as used so it can only be used once
    resetRecord.used = true;
    await resetRecord.save();

    await sendMail({
      to: user.email,
      subject: 'Your EnvMgr Password Was Changed',
      text: `Hi ${user.name},\n\nYour EnvMgr password was successfully changed at ${new Date().toUTCString()}.\n\nIf you did not make this change, please contact your administrator immediately.`,
    });

    return NextResponse.json({ message: 'Password has been reset successfully.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
