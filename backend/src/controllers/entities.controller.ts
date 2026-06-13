import express from "express";
import type { Knex } from "knex";
import db from "../db/knex.js";
import type { AuthRequest } from "../middleware/auth.js";

const toId = (value: string) => Number(value);

const logActivity = async (
  trx: Knex.Transaction,
  userId: number | undefined,
  action: string,
  entity: string,
  entityId: number | undefined,
  details: string,
) => {
  await trx("activity_log").insert({
    user_id: userId ?? null,
    action,
    entity,
    entity_id: entityId ?? null,
    details,
  });
};

export const getCategories = async (_req: express.Request, res: express.Response) => {
  try {
    const categories = await db("categories").select("*").orderBy("name", "asc");
    res.json({ success: true, data: categories });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Error fetching categories" });
  }
};

export const getCategory = async (req: express.Request, res: express.Response) => {
  try {
    const category = await db("categories").where({ id: toId(String(req.params.id)) }).first();
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }
    res.json({ success: true, data: category });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Error fetching category" });
  }
};

export const createCategory = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const [insertedId] = await trx("categories").insert(req.body);
    const id = Number(insertedId);
    const category = await trx("categories").where({ id }).first();
    await logActivity(trx, req.user?.id, "CREATE", "categories", id, `Created category ${category?.name ?? id}`);
    await trx.commit();
    res.status(201).json({ success: true, data: category });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error creating category" });
  }
};

export const updateCategory = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const categoryId = toId(String(req.params.id));
    const updated = await trx("categories").where({ id: categoryId }).update(req.body);
    if (!updated) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    const category = await trx("categories").where({ id: categoryId }).first();
    await logActivity(trx, req.user?.id, "UPDATE", "categories", categoryId, `Updated category ${category?.name ?? categoryId}`);
    await trx.commit();
    res.json({ success: true, data: category });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error updating category" });
  }
};

export const deleteCategory = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const categoryId = toId(String(req.params.id));
    const category = await trx("categories").where({ id: categoryId }).first();
    if (!category) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    await trx("categories").where({ id: categoryId }).del();
    await logActivity(trx, req.user?.id, "DELETE", "categories", categoryId, `Deleted category ${category.name}`);
    await trx.commit();
    res.json({ success: true, message: "Category deleted successfully" });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error deleting category" });
  }
};

export const getSuppliers = async (_req: express.Request, res: express.Response) => {
  try {
    const suppliers = await db("suppliers").select("*").orderBy("name", "asc");
    res.json({ success: true, data: suppliers });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Error fetching suppliers" });
  }
};

export const getSupplier = async (req: express.Request, res: express.Response) => {
  try {
    const supplier = await db("suppliers").where({ id: toId(String(req.params.id)) }).first();
    if (!supplier) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }
    res.json({ success: true, data: supplier });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Error fetching supplier" });
  }
};

export const createSupplier = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const [insertedId] = await trx("suppliers").insert(req.body);
    const id = Number(insertedId);
    const supplier = await trx("suppliers").where({ id }).first();
    await logActivity(trx, req.user?.id, "CREATE", "suppliers", id, `Created supplier ${supplier?.name ?? id}`);
    await trx.commit();
    res.status(201).json({ success: true, data: supplier });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error creating supplier" });
  }
};

export const updateSupplier = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const supplierId = toId(String(req.params.id));
    const updated = await trx("suppliers").where({ id: supplierId }).update(req.body);
    if (!updated) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    const supplier = await trx("suppliers").where({ id: supplierId }).first();
    await logActivity(trx, req.user?.id, "UPDATE", "suppliers", supplierId, `Updated supplier ${supplier?.name ?? supplierId}`);
    await trx.commit();
    res.json({ success: true, data: supplier });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error updating supplier" });
  }
};

export const deleteSupplier = async (req: AuthRequest, res: express.Response) => {
  const trx = await db.transaction();
  try {
    const supplierId = toId(String(req.params.id));
    const supplier = await trx("suppliers").where({ id: supplierId }).first();
    if (!supplier) {
      await trx.rollback();
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    await trx("suppliers").where({ id: supplierId }).del();
    await logActivity(trx, req.user?.id, "DELETE", "suppliers", supplierId, `Deleted supplier ${supplier.name}`);
    await trx.commit();
    res.json({ success: true, message: "Supplier deleted successfully" });
  } catch (_error) {
    await trx.rollback();
    res.status(500).json({ success: false, message: "Error deleting supplier" });
  }
};
