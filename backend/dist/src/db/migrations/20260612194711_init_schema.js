export async function up(knex) {
    // Users table
    await knex.schema.createTable("users", (table) => {
        table.increments("id").primary();
        table.string("username").unique().notNullable();
        table.string("password_hash").notNullable();
        table.enum("role", ["admin", "cashier"]).defaultTo("cashier");
        table.boolean("is_active").defaultTo(true);
        table.timestamps(true, true);
    });
    // Categories table
    await knex.schema.createTable("categories", (table) => {
        table.increments("id").primary();
        table.string("name").unique().notNullable();
        table.string("description");
    });
    // Suppliers table
    await knex.schema.createTable("suppliers", (table) => {
        table.increments("id").primary();
        table.string("name").notNullable();
        table.string("phone");
        table.string("address");
        table.string("notes");
    });
    // Medicines table
    await knex.schema.createTable("medicines", (table) => {
        table.increments("id").primary();
        table.string("name").notNullable();
        table.integer("category_id").unsigned().references("id").inTable("categories").onDelete("SET NULL");
        table.string("barcode").unique();
        table.decimal("buy_price", 10, 2).notNullable();
        table.decimal("sell_price", 10, 2).notNullable();
        table.integer("quantity").defaultTo(0);
        table.integer("min_quantity").defaultTo(5);
        table.date("expiry_date");
        table.integer("supplier_id").unsigned().references("id").inTable("suppliers").onDelete("SET NULL");
        table.timestamps(true, true);
        table.index(["barcode", "expiry_date"]);
    });
    // Purchases (Restocking)
    await knex.schema.createTable("purchases", (table) => {
        table.increments("id").primary();
        table.integer("supplier_id").unsigned().references("id").inTable("suppliers").onDelete("CASCADE");
        table.decimal("total_amount", 10, 2).notNullable();
        table.string("notes");
        table.timestamps(true, true);
    });
    // Purchase Items
    await knex.schema.createTable("purchase_items", (table) => {
        table.increments("id").primary();
        table.integer("purchase_id").unsigned().references("id").inTable("purchases").onDelete("CASCADE");
        table.integer("medicine_id").unsigned().references("id").inTable("medicines").onDelete("CASCADE");
        table.integer("quantity").notNullable();
        table.decimal("buy_price", 10, 2).notNullable();
    });
    // Sales
    await knex.schema.createTable("sales", (table) => {
        table.increments("id").primary();
        table.integer("user_id").unsigned().references("id").inTable("users").onDelete("SET NULL");
        table.decimal("total_amount", 10, 2).notNullable();
        table.decimal("discount", 10, 2).defaultTo(0);
        table.enum("payment_method", ["cash", "card"]).defaultTo("cash");
        table.string("notes");
        table.timestamps(true, true);
        table.index(["created_at"]);
    });
    // Sale Items
    await knex.schema.createTable("sale_items", (table) => {
        table.increments("id").primary();
        table.integer("sale_id").unsigned().references("id").inTable("sales").onDelete("CASCADE");
        table.integer("medicine_id").unsigned().references("id").inTable("medicines").onDelete("CASCADE");
        table.integer("quantity").notNullable();
        table.decimal("price_at_sale", 10, 2).notNullable();
    });
    // Activity Log
    await knex.schema.createTable("activity_log", (table) => {
        table.increments("id").primary();
        table.integer("user_id").unsigned().references("id").inTable("users").onDelete("SET NULL");
        table.string("action").notNullable();
        table.string("entity");
        table.integer("entity_id");
        table.text("details");
        table.timestamps(true, true);
    });
}
export async function down(knex) {
    await knex.schema.dropTableIfExists("activity_log");
    await knex.schema.dropTableIfExists("sale_items");
    await knex.schema.dropTableIfExists("sales");
    await knex.schema.dropTableIfExists("purchase_items");
    await knex.schema.dropTableIfExists("purchases");
    await knex.schema.dropTableIfExists("medicines");
    await knex.schema.dropTableIfExists("suppliers");
    await knex.schema.dropTableIfExists("categories");
    await knex.schema.dropTableIfExists("users");
}
