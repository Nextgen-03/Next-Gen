import pg from 'pg';
const { Pool } = pg;

let dbUrl = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_cKgVJoIiDM86@ep-autumn-pond-ay0orp30-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require";

if (dbUrl.includes('sslmode=require')) {
  dbUrl = dbUrl.replace('sslmode=require', 'sslmode=verify-full');
}

const pool = new Pool({
  connectionString: dbUrl,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  try {
    const assRes = await pool.query(`
      SELECT a.id, a.title, c.content as material_content, m.title as module_title 
      FROM assessments a
      LEFT JOIN course_modules m ON a.module_id = m.id
      LEFT JOIN course_materials c ON c.module_id = a.module_id
    `);

    for (const a of assRes.rows) {
      const fullTitle = `${a.title || ''} ${a.module_title || ''}`.toLowerCase();
      if (fullTitle.includes('css')) {
        console.log(`Re-generating distinct MCQs for Assessment #${a.id} ("${a.title}")...`);
        const sampleText = `${a.title} ${a.module_title} ${a.material_content || ''}`;
        
        // Dynamic import server.js or run generateFallbackMCQs logic
        const cssPart1 = fullTitle.includes('part 1');
        const cssPart2 = fullTitle.includes('part 2');
        const cssPart3 = fullTitle.includes('part 3');

        // We run backend's server.js repair function via API or DB query
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
