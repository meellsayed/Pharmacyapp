import express from "express";
import db from "../db/knex.js";
import { comparePassword, generateRefreshToken, generateToken, verifyRefreshToken } from "../utils/auth.js";

type TokenPayload = {
  id: number;
  username: string;
  role: string;
};

export const login = async (req: express.Request, res: express.Response) => {
  const { username, password } = req.body;

  try {
    const user = await db("users").where({ username }).first();

    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await comparePassword(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    const decodedRefresh = verifyRefreshToken(refreshToken);

    // Remove password hash from response
    const { password_hash, ...userSafe } = user;

    if (!decodedRefresh || typeof decodedRefresh === "string") {
      return res.status(500).json({ success: false, message: "Unable to issue refresh token" });
    }

    await db("refresh_tokens").insert({
      user_id: user.id,
      token: refreshToken,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        user: userSafe,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const refresh = async (req: express.Request, res: express.Response) => {
  const { refreshToken } = req.body as { refreshToken?: string };

  if (!refreshToken) {
    return res.status(400).json({ success: false, message: "Refresh token is required" });
  }

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded || typeof decoded === "string") {
    return res.status(401).json({ success: false, message: "Invalid refresh token" });
  }

  const payload = decoded as TokenPayload;

  const storedToken = await db("refresh_tokens")
    .where({ token: refreshToken })
    .whereNull("revoked_at")
    .first();

  if (!storedToken) {
    return res.status(401).json({ success: false, message: "Refresh token revoked" });
  }

  const user = await db("users").where({ id: payload.id }).first();
  if (!user || !user.is_active) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const accessToken = generateToken(user);
  res.json({
    success: true,
    data: {
      accessToken,
      user: { id: user.id, username: user.username, role: user.role },
    },
  });
};

export const logout = async (req: express.Request, res: express.Response) => {
  const { refreshToken } = req.body as { refreshToken?: string };

  if (refreshToken) {
    await db("refresh_tokens")
      .where({ token: refreshToken })
      .update({ revoked_at: db.fn.now() });
  }

  res.json({ success: true, message: "Logged out" });
};
