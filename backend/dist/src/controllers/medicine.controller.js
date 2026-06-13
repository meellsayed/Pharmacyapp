import express from "express";
import db from "../db/knex.js";
const toId = (value) => Number(value);
const logActivity = async (trx, userId, action, entityId, details) => {
    await trx("activity_log").insert({
        user_id: userId ?? null,
        action,
        entity: "medicines",
        entity_id: entityId,
        details,
    });
};
export const getMedicines = async (req, res) => {
    const search = typeof req.query.q === "string" ? req.query.q : undefined;
    const categoryFilter = typeof req.query.category === "string" ? Number(req.query.category) : undefined;
    const pageNumber = Number(typeof req.query.page === "string" ? req.query.page : 1);
    const pageSize = Number(typeof req.query.limit === "string" ? req.query.limit : 10);
    const offset = (pageNumber - 1) * pageSize;
    try {
        const baseQuery = db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .modify((query) => {
            if (search) {
                query.where((builder) => {
                    builder
                        .where("medicines.name", "like", `%${search}%`)
                        .orWhere("medicines.barcode", "like", `%${search}%`);
                });
            }
            if (categoryFilter !== undefined) {
                query.where("medicines.category_id", categoryFilter);
            }
        });
        const totalRow = await baseQuery.clone().count("medicines.id as count").first();
        const medicines = await baseQuery.orderBy("medicines.created_at", "desc").limit(pageSize).offset(offset);
        res.json({
            success: true,
            data: {
                medicines,
                pagination: {
                    total: Number(totalRow?.count || 0),
                    page: pageNumber,
                    limit: pageSize,
                },
            },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching medicines" });
    }
};
export const getMedicine = async (req, res) => {
    try {
        const medicine = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .where("medicines.id", toId(String(req.params.id)))
            .first();
        if (!medicine) {
            return res.status(404).json({ success: false, message: "Medicine not found" });
        }
        res.json({ success: true, data: medicine });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching medicine" });
    }
};
export const getMedicineByBarcode = async (req, res) => {
    try {
        const medicine = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .where("medicines.barcode", String(req.params.barcode))
            .first();
        if (!medicine) {
            return res.status(404).json({ success: false, message: "Medicine not found" });
        }
        res.json({ success: true, data: medicine });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching medicine" });
    }
};
export const createMedicine = async (req, res) => {
    const trx = await db.transaction();
    try {
        const [insertedId] = await trx("medicines").insert(req.body);
        const id = Number(insertedId);
        const medicine = await trx("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .where("medicines.id", id)
            .first();
        await logActivity(trx, req.user?.id, "CREATE", id, `Created medicine ${medicine?.name ?? id}`);
        await trx.commit();
        res.status(201).json({ success: true, data: medicine });
    }
    catch (error) {
        await trx.rollback();
        if (error?.code === "SQLITE_CONSTRAINT") {
            return res.status(409).json({ success: false, message: "Barcode already exists" });
        }
        res.status(500).json({ success: false, message: "Error creating medicine" });
    }
};
export const updateMedicine = async (req, res) => {
    const trx = await db.transaction();
    try {
        const medicineId = toId(String(req.params.id));
        const updated = await trx("medicines").where({ id: medicineId }).update(req.body);
        if (!updated) {
            await trx.rollback();
            return res.status(404).json({ success: false, message: "Medicine not found" });
        }
        const medicine = await trx("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .where("medicines.id", medicineId)
            .first();
        await logActivity(trx, req.user?.id, "UPDATE", medicineId, `Updated medicine ${medicine?.name ?? medicineId}`);
        await trx.commit();
        res.json({ success: true, data: medicine });
    }
    catch (error) {
        await trx.rollback();
        if (error?.code === "SQLITE_CONSTRAINT") {
            return res.status(409).json({ success: false, message: "Barcode already exists" });
        }
        res.status(500).json({ success: false, message: "Error updating medicine" });
    }
};
export const deleteMedicine = async (req, res) => {
    const trx = await db.transaction();
    try {
        const medicineId = toId(String(req.params.id));
        const medicine = await trx("medicines").where({ id: medicineId }).first();
        if (!medicine) {
            await trx.rollback();
            return res.status(404).json({ success: false, message: "Medicine not found" });
        }
        await trx("medicines").where({ id: medicineId }).del();
        await logActivity(trx, req.user?.id, "DELETE", medicineId, `Deleted medicine ${medicine.name}`);
        await trx.commit();
        res.json({ success: true, message: "Medicine deleted successfully" });
    }
    catch (_error) {
        await trx.rollback();
        res.status(500).json({ success: false, message: "Error deleting medicine" });
    }
};
export const getAlerts = async (_req, res) => {
    try {
        const lowStock = await db("medicines")
            .whereRaw("quantity <= min_quantity")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .select("medicines.*", "categories.name as category_name")
            .orderBy("medicines.quantity", "asc");
        const today = new Date().toISOString().slice(0, 10);
        const expiringSoon = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .select("medicines.*", "categories.name as category_name")
            .whereRaw("expiry_date >= ? AND expiry_date <= date('now', '+30 days')", [today])
            .orderBy("expiry_date", "asc");
        res.json({
            success: true,
            data: { lowStock, expiringSoon },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching alerts" });
    }
};
