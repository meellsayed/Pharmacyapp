export async function up(knex) {
    await knex.schema.createTable("refresh_tokens", (table) => {
        table.increments("id").primary();
        table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
        table.text("token").notNullable().unique();
        table.timestamp("expires_at").notNullable();
        table.timestamp("revoked_at");
        table.timestamps(true, true);
        table.index(["user_id"]);
    });
}
export async function down(knex) {
    await knex.schema.dropTableIfExists("refresh_tokens");
}
