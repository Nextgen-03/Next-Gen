import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function run() {
  try {
    const mods = await pool.query("SELECT id, title, parent_module_id, display_order, learning_cycle FROM course_modules ORDER BY id");
    console.log("All Modules:", mods.rows);

    const cps = await pool.query("SELECT * FROM coding_practices ORDER BY id");
    console.log("All Coding Practices:", cps.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
