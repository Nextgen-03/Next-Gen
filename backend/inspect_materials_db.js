import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function run() {
  try {
    const mats = await pool.query("SELECT id, title, module_id, type, url, content FROM materials ORDER BY id LIMIT 10");
    console.log("Materials:", mats.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
