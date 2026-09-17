import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function run() {
  try {
    const courseId = 16;
    
    // Check all sub-modules under Python course
    const modsRes = await pool.query(
      `SELECT id, title, parent_module_id FROM course_modules WHERE course_id = $1 ORDER BY id ASC`, [courseId]
    );
    console.log("=== ALL MODULES FOR COURSE 16 ===");
    console.table(modsRes.rows);

    // Check python specific modules (ID 75, 76, 77, 78)
    const pyModsRes = await pool.query(
      `SELECT cm.id as module_id, cm.title as module_title, cp.id as practice_id, cp.title as practice_title
       FROM course_modules cm
       LEFT JOIN coding_practices cp ON cp.module_id = cm.id
       WHERE cm.id IN (75, 76, 77, 78) OR cm.title ILIKE '%python%' OR cm.title ILIKE '%i/o%' OR cm.title ILIKE '%string%'
       ORDER BY cm.id ASC, cp.id ASC`
    );
    console.log("=== PYTHON MODULES & PRACTICES ===");
    console.table(pyModsRes.rows);

  } catch (err) {
    console.error("Error:", err);
  } finally {
    await pool.end();
  }
}

run();
