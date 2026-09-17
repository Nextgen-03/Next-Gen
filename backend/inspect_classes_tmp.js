import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: "postgresql://postgres:gani%402021@localhost:5432/NextGen"
});

async function run() {
  try {
    const res = await pool.query(
      "SELECT id, module_id, title, class_date FROM live_classes ORDER BY module_id, id ASC"
    );
    console.log("=== Live Classes ===");
    console.log(res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
