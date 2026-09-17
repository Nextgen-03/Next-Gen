import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ 
  connectionString: 'postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require' 
});

async function fixSubModuleOrders() {
  try {
    console.log("Fixing submodule display orders...");
    
    // Fix Module 62 ('Developing Layouts') under Parent Module 57 specifically first
    await pool.query(
      `UPDATE course_modules SET display_order = 3 WHERE id = 62 AND parent_module_id = 57`
    );
    console.log("Updated Module 62 (Developing Layouts) -> display_order = 3");

    // Re-index all modules and submodules sequentially
    const parentMods = await pool.query("SELECT id FROM course_modules WHERE parent_module_id IS NULL ORDER BY display_order ASC, id ASC");
    
    for (let pIdx = 0; pIdx < parentMods.rows.length; pIdx++) {
      const pId = parentMods.rows[pIdx].id;
      await pool.query("UPDATE course_modules SET display_order = $1 WHERE id = $2", [pIdx + 1, pId]);
      
      const subMods = await pool.query("SELECT id, title, display_order FROM course_modules WHERE parent_module_id = $1 ORDER BY display_order ASC, id ASC", [pId]);
      for (let sIdx = 0; sIdx < subMods.rows.length; sIdx++) {
        await pool.query("UPDATE course_modules SET display_order = $1 WHERE id = $2", [sIdx + 1, subMods.rows[sIdx].id]);
        console.log(`Parent ${pId} -> SubModule '${subMods.rows[sIdx].title}' (ID ${subMods.rows[sIdx].id}) set to display_order = ${sIdx + 1}`);
      }
    }

    console.log("✅ All module & submodule display orders normalized successfully!");
  } catch (err) {
    console.error("Error fixing submodule orders:", err);
  } finally {
    await pool.end();
  }
}

fixSubModuleOrders();
