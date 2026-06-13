/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> } 
 */
import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  await knex("users").del();

  await knex("users").insert([
    {
      username: "admin",
      password_hash: "$2b$12$Flt7rQ3tvY0Dkl772Geo0uPUk2m5To9RdwetbVBx3Ii8O31Gf79x.",
      role: "admin",
      is_active: true,
    },
  ]);
}
