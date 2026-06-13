const config = {
    development: {
        client: "sqlite3",
        connection: {
            filename: "./src/db/dev.sqlite3"
        },
        useNullAsDefault: true,
        migrations: {
            directory: "./src/db/migrations",
            extension: "ts"
        },
        seeds: {
            directory: "./src/db/seeds",
            extension: "ts"
        }
    }
};
export default config;
