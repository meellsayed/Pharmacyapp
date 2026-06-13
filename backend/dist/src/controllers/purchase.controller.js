import express from "express";
import db from "../db/knex.js";
export const createPurchase = async (req, res) => {
    const { supplier_id, items, notes } = req.body;
    const userId = Number(req.user?.id);
    const trx = await db.transaction();
    try {
        let totalAmount = 0;
        for (const item of items) {
            const medicine = await trx("medicines").where({ id: item.medicine_id }).forUpdate().first();
            if (!medicine) {
                throw new Error(`Medicine with ID ${item.medicine_id} not found`);
            }
            totalAmount += Number(item.buy_price) * item.quantity;
        }
        const [insertedPurchaseId] = await trx("purchases").insert({
            supplier_id,
            total_amount: totalAmount,
            notes,
        });
        const purchaseId = Number(insertedPurchaseId);
        for (const item of items) {
            await trx("purchase_items").insert({
                purchase_id: purchaseId,
                medicine_id: item.medicine_id,
                quantity: item.quantity,
                buy_price: item.buy_price,
            });
            await trx("medicines")
                .where({ id: item.medicine_id })
                .update({
                quantity: trx.raw("quantity + ?", [item.quantity]),
                buy_price: item.buy_price,
                supplier_id,
            });
        }
        await trx("activity_log").insert({
            user_id: userId,
            action: "CREATE",
            entity: "purchases",
            entity_id: purchaseId,
            details: `Purchase of ${items.length} items. Total: ${totalAmount}`,
        });
        await trx.commit();
        const purchase = await db("purchases").where({ id: purchaseId }).first();
        res.status(201).json({ success: true, data: purchase });
    }
    catch (error) {
        await trx.rollback();
        res.status(400).json({ success: false, message: error.message || "Error creating purchase" });
    }
};
export const getPurchases = async (req, res) => {
    try {
        const from = typeof req.query.from === "string" ? req.query.from : undefined;
        const to = typeof req.query.to === "string" ? req.query.to : undefined;
        const pageNumber = Number(typeof req.query.page === "string" ? req.query.page : 1);
        const pageSize = Number(typeof req.query.limit === "string" ? req.query.limit : 10);
        const offset = (pageNumber - 1) * pageSize;
        const baseQuery = db("purchases")
            .leftJoin("suppliers", "purchases.supplier_id", "suppliers.id")
            .select("purchases.*", "suppliers.name as supplier_name")
            .modify((query) => {
            if (from) {
                query.whereRaw("date(purchases.created_at) >= date(?)", [from]);
            }
            if (to) {
                query.whereRaw("date(purchases.created_at) <= date(?)", [to]);
            }
        });
        const totalRow = await baseQuery.clone().count("purchases.id as count").first();
        const purchases = await baseQuery.orderBy("purchases.created_at", "desc").limit(pageSize).offset(offset);
        res.json({
            success: true,
            data: {
                purchases,
                pagination: {
                    total: Number(totalRow?.count || 0),
                    page: pageNumber,
                    limit: pageSize,
                },
            },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching purchases" });
    }
};
export const getPurchase = async (req, res) => {
    try {
        const purchaseId = Number(req.params.id);
        const purchase = await db("purchases")
            .leftJoin("suppliers", "purchases.supplier_id", "suppliers.id")
            .select("purchases.*", "suppliers.name as supplier_name")
            .where("purchases.id", purchaseId)
            .first();
        if (!purchase) {
            return res.status(404).json({ success: false, message: "Purchase not found" });
        }
        const items = await db("purchase_items")
            .leftJoin("medicines", "purchase_items.medicine_id", "medicines.id")
            .select("purchase_items.*", "medicines.name as medicine_name", "medicines.barcode as medicine_barcode")
            .where("purchase_items.purchase_id", purchaseId);
        res.json({ success: true, data: { ...purchase, items } });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching purchase" });
    }
};
