export async function seed(knex) {
    await knex("sale_items").del();
    await knex("sales").del();
    await knex("medicines").del();
    await knex("categories").del();
    await knex("categories").insert([
        { name: "Analgesics", description: "Pain relievers" },
        { name: "Antibiotics", description: "Bacterial infection treatment" },
        { name: "Vitamins", description: "Dietary supplements" },
    ]);
    const categories = await knex("categories").select("id", "name");
    const getCatId = (name) => categories.find((category) => category.name === name)?.id;
    await knex("medicines").insert([
        {
            name: "Panadol Extra",
            barcode: "1001",
            buy_price: 25.0,
            sell_price: 35.0,
            quantity: 100,
            min_quantity: 10,
            category_id: getCatId("Analgesics"),
            expiry_date: "2027-12-31",
        },
        {
            name: "Amoxicillin 500mg",
            barcode: "1002",
            buy_price: 45.0,
            sell_price: 60.0,
            quantity: 20,
            min_quantity: 5,
            category_id: getCatId("Antibiotics"),
            expiry_date: "2026-06-30",
        },
        {
            name: "Vitamin C 1000mg",
            barcode: "1003",
            buy_price: 15.0,
            sell_price: 25.0,
            quantity: 200,
            min_quantity: 20,
            category_id: getCatId("Vitamins"),
            expiry_date: "2028-01-01",
        },
        {
            name: "Brufen 400mg",
            barcode: "1004",
            buy_price: 12.0,
            sell_price: 18.0,
            quantity: 4,
            min_quantity: 10,
            category_id: getCatId("Analgesics"),
            expiry_date: "2026-03-15",
        },
        {
            name: "Augmentin 1g",
            barcode: "1005",
            buy_price: 85.0,
            sell_price: 110.0,
            quantity: 15,
            min_quantity: 5,
            category_id: getCatId("Antibiotics"),
            expiry_date: "2026-09-20",
        },
    ]);
}
