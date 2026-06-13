import express from "express";
import db from "../db/knex.js";
const toId = (value) => Number(value);
export const createSale = async (req, res) => {
    const { items, discount = 0, payment_method, notes } = req.body;
    const user_id = Number(req.user?.id);
    const trx = await db.transaction();
    try {
        let total_amount = 0;
        for (const item of items) {
            const medicine = await trx("medicines").where({ id: item.medicine_id }).forUpdate().first();
            if (!medicine) {
                throw new Error(`Medicine with ID ${item.medicine_id} not found`);
            }
            if (Number(medicine.quantity) < item.quantity) {
                throw new Error(`Insufficient stock for ${medicine.name}`);
            }
            total_amount += Number(medicine.sell_price) * item.quantity;
        }
        const final_amount = total_amount - Number(discount);
        const [insertedSaleId] = await trx("sales").insert({
            user_id,
            total_amount: final_amount,
            discount,
            payment_method,
            notes,
        });
        const sale_id = Number(insertedSaleId);
        for (const item of items) {
            const medicine = await trx("medicines").where({ id: item.medicine_id }).first();
            await trx("sale_items").insert({
                sale_id,
                medicine_id: item.medicine_id,
                quantity: item.quantity,
                price_at_sale: Number(medicine.sell_price),
            });
            await trx("medicines").where({ id: item.medicine_id }).decrement("quantity", item.quantity);
        }
        await trx("activity_log").insert({
            user_id,
            action: "CREATE",
            entity: "sales",
            entity_id: sale_id,
            details: `Sale of ${items.length} items. Total: ${final_amount}`,
        });
        await trx.commit();
        const sale = await db("sales").where({ id: sale_id }).first();
        res.status(201).json({ success: true, data: sale });
    }
    catch (error) {
        await trx.rollback();
        res.status(400).json({ success: false, message: error.message || "Error processing sale" });
    }
};
export const getSales = async (req, res) => {
    try {
        const from = typeof req.query.from === "string" ? req.query.from : undefined;
        const to = typeof req.query.to === "string" ? req.query.to : undefined;
        const pageNumber = Number(typeof req.query.page === "string" ? req.query.page : 1);
        const pageSize = Number(typeof req.query.limit === "string" ? req.query.limit : 10);
        const offset = (pageNumber - 1) * pageSize;
        const baseQuery = db("sales")
            .leftJoin("users", "sales.user_id", "users.id")
            .select("sales.*", "users.username as cashier_name")
            .modify((query) => {
            if (from) {
                query.whereRaw("date(sales.created_at) >= date(?)", [from]);
            }
            if (to) {
                query.whereRaw("date(sales.created_at) <= date(?)", [to]);
            }
        });
        const totalRow = await baseQuery.clone().count("sales.id as count").first();
        const sales = await baseQuery.orderBy("sales.created_at", "desc").limit(pageSize).offset(offset);
        res.json({
            success: true,
            data: {
                sales,
                pagination: {
                    total: Number(totalRow?.count || 0),
                    page: pageNumber,
                    limit: pageSize,
                },
            },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching sales" });
    }
};
export const getSale = async (req, res) => {
    try {
        const saleId = toId(String(req.params.id));
        const sale = await db("sales")
            .leftJoin("users", "sales.user_id", "users.id")
            .select("sales.*", "users.username as cashier_name")
            .where("sales.id", saleId)
            .first();
        if (!sale) {
            return res.status(404).json({ success: false, message: "Sale not found" });
        }
        const items = await db("sale_items")
            .leftJoin("medicines", "sale_items.medicine_id", "medicines.id")
            .select("sale_items.*", "medicines.name as medicine_name", "medicines.barcode as medicine_barcode")
            .where("sale_items.sale_id", saleId);
        res.json({ success: true, data: { ...sale, items } });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching sale" });
    }
};
