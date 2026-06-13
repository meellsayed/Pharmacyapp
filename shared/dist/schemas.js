import { z } from "zod";
// Auth
export const loginSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6),
}).strict();
// Category
export const categorySchema = z.object({
    name: z.string().min(2),
    description: z.string().optional(),
}).strict();
export const categoryUpdateSchema = z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
}).strict();
// Supplier
export const supplierSchema = z.object({
    name: z.string().min(2),
    phone: z.string().optional(),
    address: z.string().optional(),
    notes: z.string().optional(),
}).strict();
export const supplierUpdateSchema = z.object({
    name: z.string().min(2).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    notes: z.string().optional(),
}).strict();
// Medicine
export const medicineSchema = z.object({
    name: z.string().min(2),
    category_id: z.number().optional().nullable(),
    barcode: z.string().optional().nullable(),
    buy_price: z.number().positive(),
    sell_price: z.number().positive(),
    quantity: z.number().int().nonnegative().default(0),
    min_quantity: z.number().int().nonnegative().default(5),
    expiry_date: z.string().optional().nullable(), // ISO string
    supplier_id: z.number().optional().nullable(),
}).strict();
export const medicineUpdateSchema = z.object({
    name: z.string().min(2).optional(),
    category_id: z.number().optional().nullable(),
    barcode: z.string().optional().nullable(),
    buy_price: z.number().positive().optional(),
    sell_price: z.number().positive().optional(),
    quantity: z.number().int().nonnegative().optional(),
    min_quantity: z.number().int().nonnegative().optional(),
    expiry_date: z.string().optional().nullable(),
    supplier_id: z.number().optional().nullable(),
}).strict();
// Sale Item
export const saleItemSchema = z.object({
    medicine_id: z.number().int().positive(),
    quantity: z.number().int().positive(),
}).strict();
// Sale
export const createSaleSchema = z.object({
    items: z.array(saleItemSchema).min(1),
    discount: z.number().nonnegative().default(0),
    payment_method: z.enum(["cash", "card"]).default("cash"),
    notes: z.string().optional(),
}).strict();
// Purchase Item
export const purchaseItemSchema = z.object({
    medicine_id: z.number().int().positive(),
    quantity: z.number().int().positive(),
    buy_price: z.number().positive(),
}).strict();
// Purchase
export const createPurchaseSchema = z.object({
    supplier_id: z.number().int().positive(),
    items: z.array(purchaseItemSchema).min(1),
    notes: z.string().optional(),
}).strict();
export const userCreateSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6),
    role: z.enum(["admin", "cashier"]).default("cashier"),
}).strict();
export const userUpdateSchema = z.object({
    password: z.string().min(6).optional(),
    role: z.enum(["admin", "cashier"]).optional(),
    is_active: z.boolean().optional(),
}).strict();
