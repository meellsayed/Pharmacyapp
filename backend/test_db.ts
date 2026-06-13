import db from './src/db/knex.js';

async function test() {
  try {
    const meds = await db('medicines').select('*');
    console.log('Medicines Count:', meds.length);
    if (meds.length > 0) {
      console.log('First Medicine:', meds[0].name);
    }
    const users = await db('users').select('username');
    console.log('Users:', users.map(u => u.username));
  } catch (err) {
    console.error('Database Error:', err);
  } finally {
    process.exit();
  }
}

test();
