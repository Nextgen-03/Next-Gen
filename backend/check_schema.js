import pg from 'pg';
import dns from 'dns';
import dotenv from 'dotenv';
if (dns && dns.setDefaultResultOrder) dns.setDefaultResultOrder('ipv4first');
dotenv.config();
let dbUrl = process.env.DATABASE_URL || '';
if (dbUrl.includes('sslmode=require') && !dbUrl.includes('uselibpqcompat=true')) {
  dbUrl = dbUrl.replace('sslmode=require', 'uselibpqcompat=true&sslmode=require');
}
const pool = new pg.Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const res = await pool.query("SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_name = 'course_modules'");
  console.log('Columns in course_modules:', res.rows);
  await pool.end();
}
check().catch(console.error);
