import express from "express";
import db from "../db/knex.js";
const getDate = () => new Date().toISOString().slice(0, 10);
export const getDashboardStats = async (_req, res) => {
    try {
        const today = getDate();
        const todaySales = await db("sales")
            .whereRaw("date(created_at) = ?", [today])
            .sum("total_amount as total")
            .first();
        const lowStockCount = await db("medicines")
            .whereRaw("quantity <= min_quantity")
            .count("id as count")
            .first();
        const expiringSoonCount = await db("medicines")
            .whereRaw("expiry_date >= ? AND expiry_date <= date('now', '+30 days')", [today])
            .count("id as count")
            .first();
        const totalMedicines = await db("medicines").count("id as count").first();
        const totalSales = await db("sales").whereRaw("date(created_at) = ?", [today]).count("id as count").first();
        const weeklyChart = await db("sales")
            .select(db.raw("date(created_at) as date"))
            .sum("total_amount as amount")
            .whereRaw("date(created_at) >= date('now', '-6 days')")
            .groupBy("date")
            .orderBy("date", "asc");
        res.json({
            success: true,
            data: {
                todayRevenue: Number(todaySales?.total || 0),
                salesCount: Number(totalSales?.count || 0),
                lowStockAlerts: Number(lowStockCount?.count || 0),
                expiringSoon: Number(expiringSoonCount?.count || 0),
                totalMedicines: Number(totalMedicines?.count || 0),
                weeklyChart,
            },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching dashboard stats" });
    }
};
export const getProfitReport = async (req, res) => {
    try {
        const { from, to } = req.query;
        const fromValue = typeof from === "string" ? from : undefined;
        const toValue = typeof to === "string" ? to : undefined;
        const rows = await db("sale_items")
            .leftJoin("sales", "sale_items.sale_id", "sales.id")
            .leftJoin("medicines", "sale_items.medicine_id", "medicines.id")
            .select("sales.created_at as created_at", db.raw("(sale_items.price_at_sale - medicines.buy_price) * sale_items.quantity as profit"))
            .modify((query) => {
            if (fromValue) {
                query.whereRaw("date(sales.created_at) >= date(?)", [fromValue]);
            }
            if (toValue) {
                query.whereRaw("date(sales.created_at) <= date(?)", [toValue]);
            }
        });
        const totalProfit = rows.reduce((sum, row) => sum + Number(row.profit || 0), 0);
        res.json({
            success: true,
            data: {
                from: fromValue ?? null,
                to: toValue ?? null,
                totalProfit,
            },
        });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching profit report" });
    }
};
export const getTopMedicines = async (req, res) => {
    try {
        const limit = Number(req.query.limit || 10);
        const topMedicines = await db("sale_items")
            .leftJoin("medicines", "sale_items.medicine_id", "medicines.id")
            .select("medicines.id", "medicines.name", "medicines.barcode", db.raw("SUM(sale_items.quantity) as sold_quantity"), db.raw("SUM(sale_items.quantity * sale_items.price_at_sale) as revenue"))
            .groupBy("medicines.id", "medicines.name", "medicines.barcode")
            .orderByRaw("sold_quantity DESC")
            .limit(limit);
        res.json({ success: true, data: topMedicines });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching top medicines" });
    }
};
export const getExpiringMedicines = async (req, res) => {
    try {
        const days = Number(typeof req.query.days === "string" ? req.query.days : 30);
        const expiring = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .whereRaw("expiry_date >= date('now') AND expiry_date <= date('now', ?)", [`+${days} days`])
            .orderBy("expiry_date", "asc");
        res.json({ success: true, data: expiring });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching expiring medicines" });
    }
};
export const getLowStock = async (_req, res) => {
    try {
        const lowStock = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.*", "categories.name as category_name", "suppliers.name as supplier_name")
            .whereRaw("quantity <= min_quantity")
            .orderBy("medicines.quantity", "asc");
        res.json({ success: true, data: lowStock });
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error fetching low stock medicines" });
    }
};
