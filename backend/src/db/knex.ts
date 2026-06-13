import knex from "knex";
import config from "../../knexfile.js";

const developmentConfig = config.development ?? config.default ?? config;
const db = knex(developmentConfig);

export default db;
