import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || JWT_SECRET;

export const hashPassword = async (password: string) => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

export const comparePassword = async (password: string, hashed: string) => {
  return bcrypt.compare(password, hashed);
};

const tokenPayload = (user: { id: number; username: string; role: string }) => ({
  id: user.id,
  username: user.username,
  role: user.role,
});

export const generateToken = (user: { id: number; username: string; role: string }) => {
  return jwt.sign(
    tokenPayload(user),
    JWT_SECRET,
    { expiresIn: "15m" }
  );
};

export const generateRefreshToken = (user: { id: number; username: string; role: string }) => {
  return jwt.sign(
    tokenPayload(user),
    REFRESH_SECRET,
    { expiresIn: "7d" }
  );
};

export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
};

export const verifyRefreshToken = (token: string) => {
  try {
    return jwt.verify(token, REFRESH_SECRET);
  } catch (e) {
    return null;
  }
};
