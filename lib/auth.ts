import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export interface AuthPayload {
  userId: string;
  email: string;
  role: 'admin' | 'member';
}

export const hashPassword = async (password: string) => {
  return bcrypt.hash(password, 10);
};

export const comparePassword = async (password: string, hashed: string) => {
  return bcrypt.compare(password, hashed);
};

export const signJWT = (payload: AuthPayload) => {
  return jwt.sign(payload, JWT_SECRET);
};

export const verifyJWT = (token: string) => {
  return jwt.verify(token, JWT_SECRET) as AuthPayload;
};

export const getAuthUser = (request: Request): AuthPayload | null => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  try {
    return verifyJWT(token);
  } catch {
    return null;
  }
};
