import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: "postgresql://postgres:gani%402021@localhost:5432/NextGen"
});

async function run() {
  try {
    const res = await pool.query(
      "SELECT id, course_id, module_id, title, type FROM course_materials ORDER BY course_id, module_id, id ASC"
    );
    console.log("=== Materials ===");
    console.log(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
