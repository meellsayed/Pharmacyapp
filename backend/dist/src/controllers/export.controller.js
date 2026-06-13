import express from "express";
import * as XLSX from "xlsx";
import db from "../db/knex.js";
const setExcelHeaders = (res, filename) => {
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
};
export const exportSales = async (req, res) => {
    try {
        const from = typeof req.query.from === "string" ? req.query.from : undefined;
        const to = typeof req.query.to === "string" ? req.query.to : undefined;
        const sales = await db("sales")
            .leftJoin("users", "sales.user_id", "users.id")
            .select("sales.*", "users.username as cashier_name")
            .modify((query) => {
            if (from) {
                query.whereRaw("date(sales.created_at) >= date(?)", [from]);
            }
            if (to) {
                query.whereRaw("date(sales.created_at) <= date(?)", [to]);
            }
        })
            .orderBy("sales.created_at", "desc");
        const saleItems = await db("sale_items")
            .leftJoin("medicines", "sale_items.medicine_id", "medicines.id")
            .select("sale_items.sale_id", "medicines.name as medicine_name", "medicines.barcode as medicine_barcode", "sale_items.quantity", "sale_items.price_at_sale");
        const rows = sales.flatMap((sale) => {
            const items = saleItems.filter((item) => Number(item.sale_id) === Number(sale.id));
            return items.map((item) => ({
                sale_id: sale.id,
                created_at: sale.created_at,
                cashier_name: sale.cashier_name,
                total_amount: sale.total_amount,
                discount: sale.discount,
                payment_method: sale.payment_method,
                medicine_name: item.medicine_name,
                medicine_barcode: item.medicine_barcode,
                quantity: item.quantity,
                price_at_sale: item.price_at_sale,
            }));
        });
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sales");
        const buffer = Buffer.from(XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
        setExcelHeaders(res, `sales-${from ?? "all"}-${to ?? "all"}.xlsx`);
        res.send(buffer);
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error exporting sales" });
    }
};
export const exportInventory = async (_req, res) => {
    try {
        const inventory = await db("medicines")
            .leftJoin("categories", "medicines.category_id", "categories.id")
            .leftJoin("suppliers", "medicines.supplier_id", "suppliers.id")
            .select("medicines.id", "medicines.name", "medicines.barcode", "categories.name as category_name", "suppliers.name as supplier_name", "medicines.buy_price", "medicines.sell_price", "medicines.quantity", "medicines.min_quantity", "medicines.expiry_date")
            .orderBy("medicines.name", "asc");
        const worksheet = XLSX.utils.json_to_sheet(inventory);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventory");
        const buffer = Buffer.from(XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
        setExcelHeaders(res, "inventory.xlsx");
        res.send(buffer);
    }
    catch (_error) {
        res.status(500).json({ success: false, message: "Error exporting inventory" });
    }
};
