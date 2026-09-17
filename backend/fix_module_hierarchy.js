import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function run() {
  try {
    // 1. Fix module 61 (CSS Building Blocks) to be under parent_module_id = 57 with display_order = 2
    await pool.query(
      `UPDATE course_modules 
       SET parent_module_id = 57, display_order = 2, learning_cycle = 'Growth Cycle 1' 
       WHERE id = 61`
    );
    console.log("✅ Updated Module 61 (CSS Building Blocks) -> parent_module_id = 57, display_order = 2");

    // 2. Fix module 59 (Responsive Web Design & Bootstrap Grid System) display_order = 1
    await pool.query(
      `UPDATE course_modules 
       SET parent_module_id = 57, display_order = 1, learning_cycle = 'Growth Cycle 1' 
       WHERE id = 59`
    );
    console.log("✅ Updated Module 59 (Responsive Web Design & Bootstrap Grid System) -> parent_module_id = 57, display_order = 1");

    // 3. Verify module list under parent 57
    const respMods = await pool.query(
      `SELECT id, title, parent_module_id, display_order, learning_cycle 
       FROM course_modules 
       WHERE parent_module_id = 57 
       ORDER BY display_order ASC`
    );
    console.log("Sub-modules under Build Your Own Responsive Website (Module 57):", respMods.rows);

    // 4. Verify coding practices under parent 57 submodules
    const respCps = await pool.query(
      `SELECT cp.id as practice_id, cp.title as practice_title, cm.id as module_id, cm.title as module_title 
       FROM coding_practices cp
       JOIN course_modules cm ON cp.module_id = cm.id
       WHERE cm.parent_module_id = 57
       ORDER BY cm.display_order ASC, cp.id ASC`
    );
    console.log("Coding Practices under Responsive Sub-Modules:", respCps.rows);

  } catch (err) {
    console.error("Error updating module hierarchy:", err);
  } finally {
    await pool.end();
  }
}

run();
