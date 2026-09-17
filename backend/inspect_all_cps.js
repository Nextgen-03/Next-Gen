import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function run() {
  try {
    const cps = await pool.query(`
      SELECT cp.id, cp.title, cp.module_id, cm.title as module_title, cm.parent_module_id
      FROM coding_practices cp
      JOIN course_modules cm ON cp.module_id = cm.id
      ORDER BY cp.id
    `);
    console.log("All Coding Practices:", cps.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
