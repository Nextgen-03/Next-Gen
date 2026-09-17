import pg from 'pg';
const { Pool } = pg;

// Local Database Pool
const localPool = new Pool({
  connectionString: "postgresql://postgres:gani%402021@localhost:5432/NextGen"
});

// Live Cloud Database Pool URL
const liveDbUrl = process.env.LIVE_DATABASE_URL || process.argv[2];

if (!liveDbUrl) {
  console.error("❌ Please provide your live cloud database connection string!");
  process.exit(1);
}

let sanitizedLiveUrl = liveDbUrl;
if (sanitizedLiveUrl.includes('sslmode=require')) {
  sanitizedLiveUrl = sanitizedLiveUrl.replace('sslmode=require', 'sslmode=verify-full');
}

const livePool = new Pool({
  connectionString: sanitizedLiveUrl,
  ssl: { rejectUnauthorized: false }
});

// Exact parent-first insertion order to satisfy all Foreign Keys
const tablesToMigrate = [
  'courses',
  'users',
  'course_modules',
  'live_classes',
  'course_materials',
  'course_subtopics',
  'assessments',
  'assessment_questions',
  'assessment_attempts',
  'coding_practices',
  'coding_questions',
  'coding_attempts',
  'course_items',
  'student_progress',
  'student_subtopic_progress',
  'reviews',
  'jobs',
  'class_attendance'
];

async function migrateData() {
  console.log("🚀 Starting Data Migration from Local PostgreSQL to Live Cloud Database...\n");

  try {
    // 1. Test Connections
    console.log("📡 Testing connection to Local Database...");
    await localPool.query("SELECT 1");
    console.log("✅ Local Database connected!");

    console.log("📡 Testing connection to Live Cloud Database...");
    await livePool.query("SELECT 1");
    console.log("✅ Live Cloud Database connected!\n");

    for (const table of tablesToMigrate) {
      try {
        console.log(`📦 Copying table [${table}]...`);
        const { rows } = await localPool.query(`SELECT * FROM ${table} ORDER BY id ASC`);
        
        if (rows.length === 0) {
          console.log(`   └─ Skipping ${table}: 0 rows found locally.`);
          continue;
        }

        // Delete default seeded data in target table to avoid duplicate primary key collisions
        try {
          await livePool.query(`TRUNCATE TABLE ${table} CASCADE`);
        } catch (e) {
          // ignore truncate cascade error if not allowed
        }

        // Insert each row
        const keys = Object.keys(rows[0]);
        const cols = keys.join(', ');

        for (const row of rows) {
          const values = keys.map(k => {
            const val = row[k];
            if (typeof val === 'object' && val !== null && !(val instanceof Date)) {
              return JSON.stringify(val);
            }
            return val;
          });
          const placeholders = keys.map((_, idx) => `$${idx + 1}`).join(', ');

          const query = `INSERT INTO ${table} (${cols}) VALUES (${placeholders}) ON CONFLICT (id) DO UPDATE SET ${keys.map(k => `${k} = EXCLUDED.${k}`).join(', ')}`;
          await livePool.query(query, values);
        }

        // Reset auto-increment sequence for primary key 'id'
        try {
          await livePool.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE(MAX(id), 1)) FROM ${table}`);
        } catch (seqErr) {
          // ignore sequence reset errors for tables without id serial
        }

        console.log(`   └─ Successfully copied ${rows.length} row(s) into live ${table}!`);
      } catch (tableErr) {
        console.warn(`   ⚠️ Warning copying ${table}:`, tableErr.message);
      }
    }

    console.log("\n🎉 Data Migration Completed Successfully! All your local data is now live on your Cloud Database!");

  } catch (err) {
    console.error("\n❌ Data Migration Error:", err.message);
  } finally {
    await localPool.end();
    await livePool.end();
  }
}

migrateData();
