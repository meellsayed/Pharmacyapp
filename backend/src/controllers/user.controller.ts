import express from "express";
import db from "../db/knex.js";
import { hashPassword } from "../utils/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const toId = (value: string) => Number(value);

export const getUsers = async (_req: express.Request, res: express.Response) => {
  try {
    const users = await db("users").select("id", "username", "role", "is_active", "created_at").orderBy("created_at", "desc");
    res.json({ success: true, data: users });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Error fetching users" });
  }
};

export const createUser = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const { username, password, role } = req.body as {
      username: string;
      password: string;
      role: "admin" | "cashier";
    };

    const password_hash = await hashPassword(password);
    const [insertedId] = await trx("users").insert({ username, password_hash, role });
    const id = Number(insertedId);
    const user = await trx("users").where({ id }).select("id", "username", "role", "is_active", "created_at").first();

    await trx("activity_log").insert({
      user_id: req.user?.id ?? null,
      action: "CREATE",
      entity: "users",
      entity_id: id,
      details: `Created user ${username}`,
    });

    await trx.commit();
    res.status(201).json({ success: true, data: user });
  } catch (error: any) {
    await trx.rollback();
    if (error?.code === "SQLITE_CONSTRAINT") {
      return res.status(409).json({ success: false, message: "Username already exists" });
    }
    res.status(500).json({ success: false, message: "Error creating user" });
  }
};

export const updateUser = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const userId = toId(String(req.params.id));
    const { password, role, is_active } = req.body as {
      password?: string;
      role?: "admin" | "cashier";
      is_active?: boolean;
    };

    const updateData: Record<string, unknown> = {};
    if (role !== undefined) updateData.role = role;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (password) updateData.password_hash = await hashPassword(password);

    if (Object.keys(updateData).length === 0) {
      await trx.rollback();
      return res.status(400).json({ success: false, message: "No update fields provided" });
    }

    const updated = await trx("users").where({ id: userId }).update(updateData);
    if (!updated) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const user = await trx("users").where({ id: userId }).select("id", "username", "role", "is_active", "created_at").first();
    await trx("activity_log").insert({
      user_id: req.user?.id ?? null,
      action: "UPDATE",
      entity: "users",
      entity_id: userId,
      details: `Updated user ${user?.username ?? userId}`,
    });

    await trx.commit();
    res.json({ success: true, data: user });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error updating user" });
  }
};

export const deleteUser = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const userId = toId(String(req.params.id));
    const user = await trx("users").where({ id: userId }).first();
    if (!user) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await trx("users").where({ id: userId }).update({ is_active: false });
    await trx("activity_log").insert({
      user_id: req.user?.id ?? null,
      action: "DELETE",
      entity: "users",
      entity_id: userId,
      details: `Deactivated user ${user.username}`,
    });

    await trx.commit();
    res.json({ success: true, message: "User deactivated successfully" });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error deleting user" });
  }
};
