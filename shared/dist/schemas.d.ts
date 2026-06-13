import { z } from "zod";
export declare const loginSchema: z.ZodObject<{
    username: z.ZodString;
    password: z.ZodString;
}, z.core.$strict>;
export declare const categorySchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const categoryUpdateSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const supplierSchema: z.ZodObject<{
    name: z.ZodString;
    phone: z.ZodOptional<z.ZodString>;
    address: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const supplierUpdateSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    address: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const medicineSchema: z.ZodObject<{
    name: z.ZodString;
    category_id: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    barcode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    buy_price: z.ZodNumber;
    sell_price: z.ZodNumber;
    quantity: z.ZodDefault<z.ZodNumber>;
    min_quantity: z.ZodDefault<z.ZodNumber>;
    expiry_date: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    supplier_id: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strict>;
export declare const medicineUpdateSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    category_id: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    barcode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    buy_price: z.ZodOptional<z.ZodNumber>;
    sell_price: z.ZodOptional<z.ZodNumber>;
    quantity: z.ZodOptional<z.ZodNumber>;
    min_quantity: z.ZodOptional<z.ZodNumber>;
    expiry_date: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    supplier_id: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strict>;
export declare const saleItemSchema: z.ZodObject<{
    medicine_id: z.ZodNumber;
    quantity: z.ZodNumber;
}, z.core.$strict>;
export declare const createSaleSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        medicine_id: z.ZodNumber;
        quantity: z.ZodNumber;
    }, z.core.$strict>>;
    discount: z.ZodDefault<z.ZodNumber>;
    payment_method: z.ZodDefault<z.ZodEnum<{
        cash: "cash";
        card: "card";
    }>>;
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const purchaseItemSchema: z.ZodObject<{
    medicine_id: z.ZodNumber;
    quantity: z.ZodNumber;
    buy_price: z.ZodNumber;
}, z.core.$strict>;
export declare const createPurchaseSchema: z.ZodObject<{
    supplier_id: z.ZodNumber;
    items: z.ZodArray<z.ZodObject<{
        medicine_id: z.ZodNumber;
        quantity: z.ZodNumber;
        buy_price: z.ZodNumber;
    }, z.core.$strict>>;
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const userCreateSchema: z.ZodObject<{
    username: z.ZodString;
    password: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<{
        admin: "admin";
        cashier: "cashier";
    }>>;
}, z.core.$strict>;
export declare const userUpdateSchema: z.ZodObject<{
    password: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<{
        admin: "admin";
        cashier: "cashier";
    }>>;
    is_active: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type LoginInput = z.infer<typeof loginSchema>;
export type MedicineInput = z.infer<typeof medicineSchema>;
export type MedicineUpdateInput = z.infer<typeof medicineUpdateSchema>;
export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type SupplierInput = z.infer<typeof supplierSchema>;
export type SupplierUpdateInput = z.infer<typeof supplierUpdateSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
//# sourceMappingURL=schemas.d.ts.map