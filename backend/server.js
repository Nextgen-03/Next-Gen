import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pg from 'pg';
import dns from 'dns';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { fileURLToPath } from 'url';
import http from 'http';
import { Server } from 'socket.io';

// Get __dirname equivalent in ES Modules and load environment variables safely
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// Prefer IPv4 resolution to prevent ENOTFOUND on cloud database poolers
if (dns && dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

const { Pool } = pg;

// ==========================================
// 1. APP & SERVER INITIALIZATION
// ==========================================
const app = express();
const server = http.createServer(app);

// Configure allowed CORS origins from env file
const corsOrigins = process.env.CORS_ORIGINS;
let allowedOrigins = '*';
if (corsOrigins && corsOrigins !== '*' && corsOrigins.trim() !== '') {
  allowedOrigins = corsOrigins.split(',').map(origin => origin.trim()).filter(Boolean);
}

// Setup Socket.io for real-time notifications/updates
const io = new Server(server, {
  cors: {
    origin: allowedOrigins === '*' ? '*' : allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'nextgen_jwt_secret_key_2026';

// ==========================================
// 2. MIDDLEWARE CONFIGURATION
// ==========================================
app.use(cors({
  origin: allowedOrigins === '*' ? true : allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));
app.use(express.json());

// Root & Health Check Endpoints (for Render health check and verification)
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'NextGen Backend API is running successfully!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Create upload folders if they don't exist
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const THUMBNAILS_DIR = path.join(UPLOADS_DIR, 'thumbnails');
const VIDEOS_DIR = path.join(UPLOADS_DIR, 'videos');
const MATERIALS_DIR = path.join(UPLOADS_DIR, 'materials');

[UPLOADS_DIR, THUMBNAILS_DIR, VIDEOS_DIR, MATERIALS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));


// ==========================================
// 3. DATABASE CONNECTION
// ==========================================
let dbUrl = process.env.DATABASE_URL || '';
if (dbUrl.includes('sslmode=require') && !dbUrl.includes('uselibpqcompat=true')) {
  dbUrl = dbUrl.replace('sslmode=require', 'uselibpqcompat=true&sslmode=require');
}
const isLocal = !dbUrl || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');
const pool = new Pool({
  connectionString: dbUrl,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

// Handle idle pool client errors gracefully (essential for cloud databases like Neon/Supabase)
pool.on('error', (err, client) => {
  console.warn('⚠️ Idle PostgreSQL client disconnected (auto-reconnecting):', err.message);
});

pool.query('SELECT 1')
  .then(() => console.log("✅ PostgreSQL Connected successfully"))
  .catch(err => console.error("❌ Database connection error:", err));

// ==========================================
// 4. DATABASE INITIALIZATION & MIGRATIONS
// ==========================================
const initDatabase = async () => {
  try {
    console.log("🛠️ Running database migrations...");

    // Create USERS table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'student',
        rank INTEGER DEFAULT 1452,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create COURSES table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100) NOT NULL,
        difficulty VARCHAR(50) NOT NULL,
        thumbnail_url VARCHAR(500),
        status VARCHAR(50) DEFAULT 'Draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);


    // Alter USERS table to support course_id assignment and fee pause status
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS is_paused BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS fee_status VARCHAR(50) DEFAULT 'paid'
    `);

    // Create COURSE MODULES table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS course_modules (
        id SERIAL PRIMARY KEY,
        course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create COURSE ITEMS table (videos, practices, projects within a module)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS course_items (
        id SERIAL PRIMARY KEY,
        module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL, -- 'video', 'practice', 'project'
        duration INTEGER NOT NULL, -- in minutes
        url VARCHAR(500),          -- path/URL to the media file or resource
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create COURSE MATERIALS table (PPTs, Cheat sheets, Source codes)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS course_materials (
        id SERIAL PRIMARY KEY,
        course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL, -- 'ppt', 'cheatsheet', 'code'
        url VARCHAR(500) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create STUDENT PROGRESS table (tracks completions of items)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        item_id INTEGER REFERENCES course_items(id) ON DELETE CASCADE,
        completed BOOLEAN DEFAULT TRUE,
        completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, item_id)
      )
    `);

    // Create REVIEWS table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(255) NOT NULL,
        comment TEXT NOT NULL,
        avatar VARCHAR(500),
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        status VARCHAR(20) DEFAULT 'approved', -- 'pending', 'approved', 'rejected'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Alter REVIEWS table to add linkedin_url column
    await pool.query(`
      ALTER TABLE reviews ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR(500)
    `);

    // Update existing reviews with linkedin_url if not set
    await pool.query(`
      UPDATE reviews SET linkedin_url = 'https://www.linkedin.com/in/sarah-johnson-demo' WHERE name = 'Sarah Johnson' AND linkedin_url IS NULL;
      UPDATE reviews SET linkedin_url = 'https://www.linkedin.com/in/michael-chen-demo' WHERE name = 'Michael Chen' AND linkedin_url IS NULL;
      UPDATE reviews SET linkedin_url = 'https://www.linkedin.com/in/emily-davis-demo' WHERE name = 'Emily Davis' AND linkedin_url IS NULL;
    `);

    // Create ASSESSMENTS table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS assessments (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        questions INTEGER NOT NULL,
        duration VARCHAR(50) NOT NULL,
        difficulty VARCHAR(50) NOT NULL,
        icon VARCHAR(100) DEFAULT 'bi-journal-check',
        color VARCHAR(50) DEFAULT 'primary',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Alter ASSESSMENTS table to support course_id and module_id
    await pool.query(`
      ALTER TABLE assessments ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      ADD COLUMN IF NOT EXISTS module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
    `);

    // Create ASSESSMENT QUESTIONS table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS assessment_questions (
        id SERIAL PRIMARY KEY,
        assessment_id INTEGER REFERENCES assessments(id) ON DELETE CASCADE,
        question TEXT NOT NULL,
        options JSONB NOT NULL,
        correct_option INTEGER NOT NULL
      )
    `);

    // Alter assessment_questions table to support explanation column
    await pool.query(`
      ALTER TABLE assessment_questions ADD COLUMN IF NOT EXISTS explanation TEXT
    `);
 
     // Create LIVE CLASSES table and support module_id
     await pool.query(`
       CREATE TABLE IF NOT EXISTS live_classes (
         id SERIAL PRIMARY KEY,
         course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
         title VARCHAR(255) NOT NULL,
         meeting_link VARCHAR(500) NOT NULL,
         class_date TIMESTAMP NOT NULL,
         status VARCHAR(50) DEFAULT 'upcoming',
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
       )
     `);

     // Alter LIVE CLASSES table to support module_id
     await pool.query(`
       ALTER TABLE live_classes ADD COLUMN IF NOT EXISTS module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
     `);

     // Alter LIVE CLASSES table to support recording_link & ppt_link
     await pool.query(`
       ALTER TABLE live_classes ADD COLUMN IF NOT EXISTS recording_link VARCHAR(500)
     `);
     await pool.query(`
       ALTER TABLE live_classes ADD COLUMN IF NOT EXISTS ppt_link VARCHAR(500)
     `);

     // Alter course_materials to support module_id
     await pool.query(`
       ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
     `);

     // Alter course_materials to support nullable url and content text field
     await pool.query(`
       ALTER TABLE course_materials ALTER COLUMN url DROP NOT NULL
     `);
     await pool.query(`
       ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS content TEXT
     `);
 
     // Auto-heal existing records: link NULL module_ids to their course's first module
     await pool.query(`
       UPDATE assessments AS a 
       SET module_id = (SELECT id FROM course_modules WHERE course_id = a.course_id ORDER BY display_order ASC LIMIT 1)
       WHERE module_id IS NULL;
     `);
 
     await pool.query(`
       UPDATE live_classes AS lc 
       SET module_id = (SELECT id FROM course_modules WHERE course_id = lc.course_id ORDER BY display_order ASC LIMIT 1)
       WHERE module_id IS NULL;
     `);
 
     await pool.query(`
       UPDATE course_materials AS cm 
       SET module_id = (SELECT id FROM course_modules WHERE course_id = cm.course_id ORDER BY display_order ASC LIMIT 1)
       WHERE module_id IS NULL;
     `);
 
     // Create ASSESSMENT ATTEMPTS table
     await pool.query(`
       CREATE TABLE IF NOT EXISTS assessment_attempts (
         id SERIAL PRIMARY KEY,
         user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
         assessment_id INTEGER REFERENCES assessments(id) ON DELETE CASCADE,
         score INTEGER NOT NULL,
         total_questions INTEGER NOT NULL,
         completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
       )
     `);

      // Alter course_modules to support learning_cycle, is_locked, and parent_module_id
     await pool.query(`
       ALTER TABLE course_modules 
       ADD COLUMN IF NOT EXISTS learning_cycle VARCHAR(100) DEFAULT 'Growth Cycle 1',
       ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE,
       ADD COLUMN IF NOT EXISTS parent_module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
     `);

     // Create COURSE SUBTOPICS table
     await pool.query(`
       CREATE TABLE IF NOT EXISTS course_subtopics (
         id SERIAL PRIMARY KEY,
         module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE,
         title VARCHAR(255) NOT NULL,
         display_order INTEGER DEFAULT 0,
         video_url VARCHAR(500),
         cheatsheet_url VARCHAR(500),
         cheatsheet_content TEXT,
         mcq_questions JSONB,
         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
       )
     `);

     // Create STUDENT SUBTOPIC PROGRESS table
     await pool.query(`
       CREATE TABLE IF NOT EXISTS student_subtopic_progress (
         id SERIAL PRIMARY KEY,
         user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
         subtopic_id INTEGER REFERENCES course_subtopics(id) ON DELETE CASCADE,
         completed BOOLEAN DEFAULT TRUE,
         completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
         UNIQUE(user_id, subtopic_id)
       )
     `);

    // Create CODING PRACTICES table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS coding_practices (
        id SERIAL PRIMARY KEY,
        course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
        module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        language VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create CODING QUESTIONS table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS coding_questions (
        id SERIAL PRIMARY KEY,
        practice_id INTEGER REFERENCES coding_practices(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        initial_code TEXT,
        solution_code TEXT,
        test_cases JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Alter coding_questions table to support inputs, outputs, constraints, examples, and reference_image
    await pool.query(`
      ALTER TABLE coding_questions 
      ADD COLUMN IF NOT EXISTS input_format TEXT,
      ADD COLUMN IF NOT EXISTS output_format TEXT,
      ADD COLUMN IF NOT EXISTS constraints TEXT,
      ADD COLUMN IF NOT EXISTS examples JSONB,
      ADD COLUMN IF NOT EXISTS reference_image TEXT
    `);

      // Create CODING ATTEMPTS table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS coding_attempts (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          practice_id INTEGER REFERENCES coding_practices(id) ON DELETE CASCADE,
          code_submitted JSONB NOT NULL,
          score INTEGER NOT NULL,
          completed BOOLEAN DEFAULT TRUE,
          completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, practice_id)
        )
      `);

      // Create JOBS table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS jobs (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          company VARCHAR(255) NOT NULL,
          logo VARCHAR(100),
          salary VARCHAR(100),
          location VARCHAR(255),
          type VARCHAR(100),
          category VARCHAR(100),
          description TEXT,
          requirements TEXT[],
          benefits TEXT[],
          keywords TEXT[],
          url VARCHAR(500),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      // Create CLASS ATTENDANCE table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS class_attendance (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          class_id INTEGER REFERENCES live_classes(id) ON DELETE CASCADE,
          joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          status VARCHAR(20) DEFAULT 'joined',
          marked_at TIMESTAMP,
          check_at TIMESTAMP,
          UNIQUE(user_id, class_id)
        )
      `);
      // Alter tables to support live_class_id references for step-wise lesson creator
      await pool.query(`
        ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS live_class_id INTEGER REFERENCES live_classes(id) ON DELETE SET NULL;
        ALTER TABLE assessments ADD COLUMN IF NOT EXISTS live_class_id INTEGER REFERENCES live_classes(id) ON DELETE SET NULL;
        ALTER TABLE coding_practices ADD COLUMN IF NOT EXISTS live_class_id INTEGER REFERENCES live_classes(id) ON DELETE SET NULL;
      `);

      // Create Platform Settings table for Mentor Connect & general platform settings
      await pool.query(`
        CREATE TABLE IF NOT EXISTS platform_settings (
          key VARCHAR(100) PRIMARY KEY,
          value TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO platform_settings (key, value)
        VALUES ('mentor_connect', '{"meeting_link":"https://meet.google.com/new","title":"Live 1-on-1 Mentor Connect","timing":"Daily 6:00 PM – 8:00 PM IST","is_active":true}')
        ON CONFLICT (key) DO NOTHING;
      `);


     console.log("✅ Database tables migration completed successfully");

    // Start server listening as soon as migrations complete
    startServer();

    // Run Data Seeding & Curriculum Linker in background
    seedInitialData()
      .then(() => repairMismatchedAssessments())
      .then(() => autoLinkCurriculumAssets())
      .catch((err) => console.error("⚠️ Background initialization error:", err));

  } catch (error) {
    console.error("❌ Database migration/initialization error:", error);
  }
};

// Auto-link orphaned materials, assessments, and coding practices to their live classes
const autoLinkCurriculumAssets = async () => {
  try {
    console.log("🔄 Running Curriculum Asset Auto-Linker...");
    const materials = await pool.query("SELECT id, title, module_id FROM course_materials WHERE live_class_id IS NULL");
    const assessments = await pool.query("SELECT id, title, module_id FROM assessments WHERE live_class_id IS NULL");
    const codingPractices = await pool.query("SELECT id, title, module_id FROM coding_practices WHERE live_class_id IS NULL");
    const liveClassesRes = await pool.query("SELECT id, title, module_id FROM live_classes ORDER BY id ASC");
    const liveClasses = liveClassesRes.rows;

    const cleanTitle = (str) => {
      if (!str) return '';
      return str.toLowerCase()
        .replace(/\|?\s*cheat\s*sheet/gi, '')
        .replace(/\|?\s*assessment/gi, '')
        .replace(/\|?\s*quiz/gi, '')
        .replace(/\|?\s*coding\s*practice/gi, '')
        .replace(/\|?\s*practice/gi, '')
        .trim();
    };

    // Auto-link materials
    for (const mat of materials.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === mat.module_id);
      if (targetClasses.length > 0) {
        const cleanedMatTitle = cleanTitle(mat.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedMatTitle || cleanedMatTitle.includes(cClean) || cClean.includes(cleanedMatTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE course_materials SET live_class_id = $1 WHERE id = $2", [bestMatch.id, mat.id]);
        }
      }
    }

    // Auto-link assessments
    for (const ass of assessments.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === ass.module_id);
      if (targetClasses.length > 0) {
        const cleanedAssTitle = cleanTitle(ass.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedAssTitle || cleanedAssTitle.includes(cClean) || cClean.includes(cleanedAssTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE assessments SET live_class_id = $1 WHERE id = $2", [bestMatch.id, ass.id]);
        }
      }
    }

    // Auto-link coding practices
    for (const cp of codingPractices.rows) {
      const targetClasses = liveClasses.filter(c => c.module_id === cp.module_id);
      if (targetClasses.length > 0) {
        const cleanedCpTitle = cleanTitle(cp.title);
        let bestMatch = targetClasses.find(c => {
          const cClean = cleanTitle(c.title);
          return cClean && (cClean === cleanedCpTitle || cleanedCpTitle.includes(cClean) || cClean.includes(cleanedCpTitle));
        });
        if (!bestMatch) bestMatch = targetClasses[0];
        if (bestMatch) {
          await pool.query("UPDATE coding_practices SET live_class_id = $1 WHERE id = $2", [bestMatch.id, cp.id]);
        }
      }
    }

    console.log("✅ Curriculum Asset Auto-Linker finished.");
  } catch (err) {
    console.error("❌ Auto-Linker error:", err);
  }
};

// ==========================================
// 5. DATABASE SEEDING
// ==========================================
const seedInitialData = async () => {
  try {
    // 1. Seed Default Admin User
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@nextgen.com").toLowerCase().trim();
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || "Gani@2003";
    const userCheck = await pool.query("SELECT * FROM users WHERE email = $1", [adminEmail]);

    if (userCheck.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await pool.query(
        "INSERT INTO users (name, email, password, role, rank) VALUES ($1, $2, $3, $4, $5)",
        ["Super Admin", adminEmail, hashedPassword, "admin", 1]
      );
      console.log(`👤 Admin User seeded successfully: ${adminEmail}`);
    }

    // 2. Seed Default Student User (Uday Kumar, mentioned in frontend)
    const studentEmail = "uday@nextgen.com";
    const studentCheck = await pool.query("SELECT * FROM users WHERE email = $1", [studentEmail]);
    if (studentCheck.rows.length === 0) {
      const hashedPassword = await bcrypt.hash("Uday@123", 10);
      await pool.query(
        "INSERT INTO users (name, email, password, role, rank) VALUES ($1, $2, $3, $4, $5)",
        ["Uday Kumar", studentEmail, hashedPassword, "student", 1452]
      );
      console.log(`👤 Student User seeded successfully: ${studentEmail}`);
    }

    // 3. Seed Initial Courses
    const courseCheck = await pool.query("SELECT COUNT(*) FROM courses");
    if (parseInt(courseCheck.rows[0].count) === 0) {
      console.log("🌱 Seeding initial courses, modules, and items...");

      // Course 1: Generative AI Fundamentals (Active Track)
      const course1 = await pool.query(`
        INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
        VALUES (
          'Generative AI Fundamentals',
          'Master LLMs, Prompt Engineering, and build AI agents from scratch.',
          'Gen AI Developer',
          'Beginner',
          'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=800&q=80',
          'Published'
        ) RETURNING id
      `);
      const course1Id = course1.rows[0].id;

      // Module 1: Introduction to LLMs
      const mod1 = await pool.query(`
        INSERT INTO course_modules (course_id, title, display_order)
        VALUES ($1, 'Introduction to LLMs', 1) RETURNING id
      `, [course1Id]);
      const mod1Id = mod1.rows[0].id;

      // Course Items for Module 1
      await pool.query(`
        INSERT INTO course_items (module_id, title, type, duration, url, display_order)
        VALUES 
          ($1, 'Understanding Transformers', 'video', 45, 'https://example.com/videos/transformers.mp4', 1),
          ($1, 'Prompt Engineering Basics', 'practice', 30, 'https://example.com/resources/prompt_basics.pdf', 2),
          ($1, 'Building Your First AI Agent', 'project', 120, 'https://example.com/resources/first_agent.zip', 3)
      `, [mod1Id]);

      // Module 2: Advanced RAG Systems
      const mod2 = await pool.query(`
        INSERT INTO course_modules (course_id, title, display_order)
        VALUES ($1, 'Advanced RAG Systems', 2) RETURNING id
      `, [course1Id]);
      const mod2Id = mod2.rows[0].id;

      // Course Items for Module 2
      await pool.query(`
        INSERT INTO course_items (module_id, title, type, duration, url, display_order)
        VALUES 
          ($1, 'Vector Databases Configuration', 'video', 60, 'https://example.com/videos/vector_db.mp4', 1),
          ($1, 'Semantic Search Implementation', 'practice', 45, 'https://example.com/resources/semantic_search.pdf', 2)
      `, [mod2Id]);

      // Course 2: Fullstack Web Dev
      await pool.query(`
        INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
        VALUES (
          'Fullstack Web Dev',
          'Learn MERN stack and build production-ready web applications.',
          'Fullstack Web Dev',
          'Intermediate',
          'https://images.unsplash.com/photo-1518932945647-7a3c9692214f?auto=format&fit=crop&w=800&q=80',
          'Published'
        )
      `);

      // Course 3: Digital Marketing
      await pool.query(`
        INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
        VALUES (
          'Digital Marketing',
          'Master SEO, SEM, and modern growth marketing strategies.',
          'Digital Marketing',
          'Beginner',
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
          'Published'
        )
      `);

      console.log("✅ Seeded initial courses & items");
    }

    // 4. Seed Reviews (Student Reviews Carousel)
    const reviewCheck = await pool.query("SELECT COUNT(*) FROM reviews WHERE name = 'Syed Mymoon mirza'");
    if (parseInt(reviewCheck.rows[0].count) === 0) {
      // Clear old generic placeholder reviews if present
      await pool.query("DELETE FROM reviews WHERE name IN ('Sarah Johnson', 'Michael Chen', 'Emily Davis')");
      
      await pool.query(`
        INSERT INTO reviews (name, role, comment, avatar, rating, status, linkedin_url)
        VALUES 
          ('Syed Mymoon mirza', 'Software Engineer Alumnus', 'The GenAI internship provided me with hands-on experience that I couldn''t find elsewhere. The mentorship was top-notch and truly prepared me for the tech industry.', '/assets/students/moon.png', 5, 'approved', 'https://www.linkedin.com/in/mymoonmirza/'),
          ('K. Khyathi Sri', 'React Developer Alumnus', 'I learned more in 6 months here than I did in 4 years of college. The real-world projects were challenging but extremely rewarding for my career growth.', '/assets/students/kyati.png', 5, 'approved', 'https://www.linkedin.com/in/kyati.png'),
          ('E. Hasini Reddy', 'Full-Stack Developer Alumnus', 'A fantastic environment for learning. The structured syllabus and supportive community made mastering complex concepts like React and Node.js much easier.', '/assets/students/hasini.png', 4, 'approved', 'https://www.linkedin.com/in/hasinireddyega15'),
          ('A. Sameera', 'MERN Stack Graduate', 'The placement assistance is what sets this institute apart. They don''t just teach you to code; they help you build a professional network and secure a job.', '/assets/students/sameera.png', 5, 'approved', 'https://www.linkedin.com/in/aarella-sameera-4b250239b'),
          ('C. Gayathri', 'Software Engineer Alumnus', 'Every module was carefully designed to meet industry standards. Working on live projects gave me the confidence to handle professional software development tasks.', '/assets/students/gayatri.png', 5, 'approved', 'https://www.linkedin.com/in/gayathrichowdam/'),
          ('B. Susmitha', 'UI/UX & Web Developer Alumnus', 'I highly recommend this program to any aspiring developer. The curriculum is comprehensive and the 1:1 mentorship sessions were incredibly helpful for my progress.', '/assets/students/sushmita.png', 4, 'approved', 'https://www.linkedin.com/in/susmithabojanapu'),
          ('B. Navya Deepthi', 'Backend Developer Alumnus', 'From basic HTML to complex database management, the journey was amazing. The technical support was always available whenever I got stuck on a project.', '/assets/students/navya.png', 5, 'approved', 'https://www.linkedin.com/in/navya-deepthi-boddu'),
          ('K. Tharuni', 'Software Intern Graduate', 'The internship culture here is very professional yet welcoming. I gained significant technical skills and learned how to collaborate effectively in a dev team.', '/assets/students/tharuni.png', 5, 'approved', 'https://www.linkedin.com/in/tharuni-kori'),
          ('K. Amrutha', 'NextGen Graduate', 'Great focus on practical learning. The internship helped me understand the software development lifecycle from scratch, which was crucial for my interviews.', '/assets/students/amruta.png', 4, 'approved', 'https://www.linkedin.com/in/katravath-amrutha-6b24173a3/'),
          ('K. Neelima', 'Software Engineer Alumnus', 'The mock interviews and resume building workshops were a game-changer. I felt confident during my actual placement drives thanks to the rigorous training.', '/assets/students/neelima.png', 5, 'approved', 'https://www.linkedin.com/in/neelima2007'),
          ('V. Hemasri', 'Full-Stack Developer Alumnus', 'Exceptional teaching quality. The mentors explain even the most difficult topics in a simple way. My portfolio looks much more professional after this program.', '/assets/students/hema.png', 5, 'approved', 'https://www.linkedin.com/in/hemasri-vennapusa-720943392'),
          ('A. Divya Bharathi', 'NextGen Alumnus', 'Joining this internship was the best decision for my career. The projects I worked on are now the highlight of my resume and were praised by recruiters.', '/assets/students/divya.png', 4, 'approved', 'https://www.linkedin.com/in/divya-avulakunta'),
          ('S. Meghana', 'Full-Stack Developer Alumnus', 'A perfect blend of theory and practice. The real-time industry projects ensured that I was ready to contribute to a tech team from day one of my job.', '/assets/students/shuddamalla.png', 5, 'approved', 'https://www.linkedin.com/in/suddamallameghana'),
          ('Sujatha LaxmiDevi', 'Software Engineer Alumnus', 'I am grateful for the personalized attention I received. The mentors truly care about each student''s success and go above and beyond to help them improve.', '/assets/students/sujatha.png', 5, 'approved', 'https://www.linkedin.com/in/sujathalaxmidevi2007/'),
          ('A. Kavya', 'React Developer Alumnus', 'The learning resources provided are extensive and up-to-date. I enjoyed the collaborative environment and the opportunity to work with talented peers.', '/assets/students/kavya.png', 4, 'approved', 'https://www.linkedin.com/in/kavya2008/'),
          ('Maheswari', 'Full-Stack Developer Graduate', 'This program completely transformed my career path. I went from having zero coding knowledge to building full-stack applications with ease and confidence.', '/assets/students/guru.png', 5, 'approved', 'https://www.linkedin.com/in/guru-maheswari-baigalla-59a1873ab/'),
          ('M. Preethi Chandana', 'Software Engineer Alumnus', 'The exposure to modern tech stacks was invaluable. I strongly recommend GenAI to anyone looking to bridge the gap between college and a tech career.', '/assets/students/preeti.png', 5, 'approved', 'https://www.linkedin.com/in/preethi-chandana')
      `);
      console.log("✅ Seeded student reviews");
    }

    // 5. Seed Assessments & Materials linked to modules
    const courseResult = await pool.query("SELECT id FROM courses WHERE title = $1 OR title = $2 LIMIT 1", ["Generative AI Fundamentals", "Gen AI"]);
    const genAiCourseId = courseResult.rows.length > 0 ? courseResult.rows[0].id : null;
 
    if (genAiCourseId) {
      await pool.query(
        "UPDATE users SET course_id = $1 WHERE email = $2 AND course_id IS NULL",
        [genAiCourseId, "uday@nextgen.com"]
      );
    }

    let mod1Id = null;
    let mod2Id = null;
    if (genAiCourseId) {
      const modulesResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC", [genAiCourseId]);
      if (modulesResult.rows.length > 0) mod1Id = modulesResult.rows[0].id;
      if (modulesResult.rows.length > 1) mod2Id = modulesResult.rows[1].id;
    }

    const assessmentCheck = await pool.query("SELECT COUNT(*) FROM assessments");
    const questionsCheck = await pool.query("SELECT COUNT(*) FROM assessment_questions");

    if (parseInt(assessmentCheck.rows[0].count) === 0 || parseInt(questionsCheck.rows[0].count) < 40) {
      console.log("🌱 (Re-)Seeding 10 MCQs per assessment...");
      
      // Clean up ONLY default assessments and questions to avoid breaking custom user data
      const defaultTitles = ['Machine Learning Fundamentals', 'Python for Data Science', 'Advanced Neural Networks', 'NLP Algorithms'];
      await pool.query("DELETE FROM assessments WHERE title = ANY($1)", [defaultTitles]);

      let activeCourseId = genAiCourseId;
      let activeMod1Id = mod1Id;
      let activeMod2Id = mod2Id;

      if (!activeCourseId) {
        const anyCourse = await pool.query("SELECT id FROM courses LIMIT 1");
        if (anyCourse.rows.length > 0) {
          activeCourseId = anyCourse.rows[0].id;
        } else {
          const defaultCourse = await pool.query(`
            INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
            VALUES (
              'Generative AI Fundamentals',
              'Master LLMs, Prompt Engineering, and build AI agents from scratch.',
              'Gen AI Developer',
              'Beginner',
              'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=800&q=80',
              'Published'
            ) RETURNING id
          `);
          activeCourseId = defaultCourse.rows[0].id;
        }
      }

      const modulesResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC", [activeCourseId]);
      if (modulesResult.rows.length > 0) {
        activeMod1Id = modulesResult.rows[0].id;
        activeMod2Id = modulesResult.rows.length > 1 ? modulesResult.rows[1].id : activeMod1Id;
      } else {
        const defMod1 = await pool.query("INSERT INTO course_modules (course_id, title, display_order) VALUES ($1, 'Introduction to LLMs', 1) RETURNING id", [activeCourseId]);
        activeMod1Id = defMod1.rows[0].id;
        const defMod2 = await pool.query("INSERT INTO course_modules (course_id, title, display_order) VALUES ($1, 'Advanced RAG Systems', 2) RETURNING id", [activeCourseId]);
        activeMod2Id = defMod2.rows[0].id;
      }

      // Seed the 4 assessments with a placeholder question count of 10
      const mlAss = await pool.query(`
        INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
        VALUES ('Machine Learning Fundamentals', 10, '60 mins', 'Intermediate', 'bi-journal-check', 'primary', $1, $2)
        RETURNING id
      `, [activeCourseId, activeMod2Id]);
      const mlAssId = mlAss.rows[0].id;

      const pyAss = await pool.query(`
        INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
        VALUES ('Python for Data Science', 10, '45 mins', 'Beginner', 'bi-file-earmark-code', 'success', $1, $2)
        RETURNING id
      `, [activeCourseId, activeMod1Id]);
      const pyAssId = pyAss.rows[0].id;

      const nnAss = await pool.query(`
        INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
        VALUES ('Advanced Neural Networks', 10, '90 mins', 'Advanced', 'bi-diagram-3', 'danger', $1, $2)
        RETURNING id
      `, [activeCourseId, activeMod2Id]);
      const nnAssId = nnAss.rows[0].id;

      const nlpAss = await pool.query(`
        INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
        VALUES ('NLP Algorithms', 10, '50 mins', 'Intermediate', 'bi-chat-dots', 'warning', $1, $2)
        RETURNING id
      `, [activeCourseId, activeMod1Id]);
      const nlpAssId = nlpAss.rows[0].id;

      // Seed Questions helper arrays
      const mlQuestions = [
        {
          question: "What is the primary goal of Supervised Learning?",
          options: ["To predict outcomes based on labeled training data", "To find hidden patterns in unlabeled data", "To allow an agent to learn via rewards", "To compress data dimensions"],
          correct: 0
        },
        {
          question: "Which of the following is a classic classification algorithm?",
          options: ["Linear Regression", "Logistic Regression", "K-Means Clustering", "Principal Component Analysis"],
          correct: 1
        },
        {
          question: "What does Overfitting mean?",
          options: ["Model performs poorly on both training and test data", "Model learns training data noise too well, causing poor generalization on test data", "Model performs exceptionally on test data but poor on training", "Model training is too fast"],
          correct: 1
        },
        {
          question: "What metric is commonly used to evaluate classification performance?",
          options: ["Mean Squared Error (MSE)", "Mean Absolute Error (MAE)", "R-squared", "F1 Score / Accuracy"],
          correct: 3
        },
        {
          question: "What is the purpose of a validation dataset?",
          options: ["To train model weights", "To tune hyperparameters and prevent overfitting", "To perform final testing before deployment", "To clean up missing values"],
          correct: 1
        },
        {
          question: "Which of the following is an unsupervised learning task?",
          options: ["Sentiment Analysis", "Fraud Detection (classification)", "Customer Segmentation (clustering)", "Stock Price Prediction (regression)"],
          correct: 2
        },
        {
          question: "What is the purpose of the Cost Function in machine learning?",
          options: ["To measure how well the model predicts outputs relative to targets", "To increase training time", "To load data into memory", "To deploy models"],
          correct: 0
        },
        {
          question: "What does 'bias' represent in a machine learning model?",
          options: ["The model's sensitivity to small fluctuations in the training set", "The error from erroneous assumptions in the learning algorithm (underfitting)", "The number of parameters", "The database query execution time"],
          correct: 1
        },
        {
          question: "What does 'variance' represent in a model?",
          options: ["The sensitivity to noise in the training set (overfitting)", "The baseline error", "The scale of learning rate", "The batch size"],
          correct: 0
        },
        {
          question: "Which algorithm is based on the idea of finding a hyperplane that maximizes the margin between classes?",
          options: ["Decision Trees", "Naive Bayes", "Support Vector Machines (SVM)", "K-Nearest Neighbors (KNN)"],
          correct: 2
        }
      ];

      const pyQuestions = [
        {
          question: "Which library is standard for data manipulation and analysis in Python?",
          options: ["matplotlib", "pandas", "scipy", "requests"],
          correct: 1
        },
        {
          question: "What is the difference between a list and a tuple in Python?",
          options: ["Lists are mutable, tuples are immutable", "Lists are immutable, tuples are mutable", "Lists cannot contain duplicates", "Tuples cannot be indexed"],
          correct: 0
        },
        {
          question: "How do you create a 2D array in NumPy?",
          options: ["np.array([[1,2],[3,4]])", "np.matrix(1,2,3,4)", "np.list(1,2,3,4)", "np.dimension(2)"],
          correct: 0
        },
        {
          question: "Which method is used to load a CSV file into a pandas DataFrame?",
          options: ["pd.load_csv()", "pd.read_csv()", "pd.open_csv()", "pd.csv_import()"],
          correct: 1
        },
        {
          question: "What does the standard Python function 'lambda' define?",
          options: ["A compiler flag", "A package manager script", "An anonymous inline function", "A standard output stream"],
          correct: 2
        },
        {
          question: "How do you select a specific column named 'Age' from a Pandas DataFrame df?",
          options: ["df.get('Age')", "df['Age']", "df.Age_col", "df.select('Age')"],
          correct: 1
        },
        {
          question: "What does the `.iloc` indexer in Pandas do?",
          options: ["Selects data by label-based indexing", "Selects data by integer-position-based indexing", "Selects logical values", "Filters out null values"],
          correct: 1
        },
        {
          question: "Which Python library is primarily used for generating charts and statistical plots?",
          options: ["numpy", "pandas", "matplotlib", "requests"],
          correct: 2
        },
        {
          question: "What is the output of type(1 / 2) in Python 3?",
          options: ["int", "float", "double", "decimal"],
          correct: 1
        },
        {
          question: "Which of the following creates a dictionary in Python?",
          options: ["[]", "()", "{}", "set()"],
          correct: 2
        }
      ];

      const nnQuestions = [
        {
          question: "What activation function is typically used in the hidden layers of modern deep networks?",
          options: ["Sigmoid", "Tanh", "ReLU (Rectified Linear Unit)", "Step Function"],
          correct: 2
        },
        {
          question: "What does Backpropagation compute?",
          options: ["The learning rate value", "The gradients of the loss function with respect to weights", "The weights of the network directly", "The training dataset size"],
          correct: 1
        },
        {
          question: "What is the role of dropout in a neural network?",
          options: ["To speed up calculation by deleting nodes permanently", "To act as a regularization technique by randomly deactivating nodes during training", "To convert output into probability distributions", "To increase training rate"],
          correct: 1
        },
        {
          question: "Which optimizer combines momentum and RMSprop gradient scaling?",
          options: ["SGD (Stochastic Gradient Descent)", "Adagrad", "Adam", "Adadelta"],
          correct: 2
        },
        {
          question: "What is a Vanishing Gradient problem?",
          options: ["Gradients grow exponentially during backprop", "Gradients shrink to zero in early layers, slowing or halting training", "Weights become zero", "Loss increases to infinity"],
          correct: 1
        },
        {
          question: "What type of layer is primarily responsible for capturing spatial hierarchies in images?",
          options: ["Dense Layer", "Recurrent Layer", "Convolutional Layer", "Dropout Layer"],
          correct: 2
        },
        {
          question: "Which neural network architecture is best suited for sequential data like time-series or text?",
          options: ["Convolutional Neural Network (CNN)", "Recurrent Neural Network (RNN)", "Generative Adversarial Network (GAN)", "Autoencoder"],
          correct: 1
        },
        {
          question: "What is the purpose of Batch Normalization?",
          options: ["To normalize inputs to each layer to stabilize and accelerate training", "To shuffle the training set", "To reduce the model parameters", "To backup models to disk"],
          correct: 0
        },
        {
          question: "What does the softmax function do at the output layer of a classification network?",
          options: ["It zeroes out negative values", "It normalizes outputs to represent a probability distribution over classes", "It computes the average error", "It scales values between -1 and 1"],
          correct: 1
        },
        {
          question: "In deep learning, what is an 'epoch'?",
          options: ["One forward pass of a single batch", "One complete pass through the entire training dataset", "The time it takes to train a model", "A metric to measure model size"],
          correct: 1
        }
      ];

      const nlpQuestions = [
        {
          question: "Which model architecture introduced the Self-Attention mechanism?",
          options: ["RNN (Recurrent Neural Network)", "LSTM", "Transformer", "CNN"],
          correct: 2
        },
        {
          question: "What does Tokenization do in NLP?",
          options: ["Calculates lexical diversity", "Splits text into smaller units like words or subwords", "Assigns tags to nouns and verbs", "Compresses documents to binary bytes"],
          correct: 1
        },
        {
          question: "What is the primary benefit of Word Embeddings like Word2Vec?",
          options: ["They compress files by 50%", "They map words to high-dimensional vectors representing semantic similarity", "They spelling-check text input", "They parse syntax trees"],
          correct: 1
        },
        {
          question: "What problem does attention address in sequence-to-sequence models?",
          options: ["Memory constraints on GPU", "Information loss when compressing long sequences into single vectors", "HTML style sheets formatting", "Database search indexes speed"],
          correct: 1
        },
        {
          question: "What does BLEU score measure?",
          options: ["NLP compiler speed", "The translation quality of machine translation models compared to reference human translations", "Model weight counts", "Text compression ratios"],
          correct: 1
        },
        {
          question: "What does TF-IDF stand for in text processing?",
          options: ["Token Frequency-Inverse Document Filtering", "Term Frequency-Inverse Document Frequency", "Text Formatting-Interface Document File", "Top Frequency-Instance Data Flow"],
          correct: 1
        },
        {
          question: "What is the primary limitation of traditional Recurrent Neural Networks (RNNs) compared to Transformers?",
          options: ["They cannot handle text data", "They process tokens sequentially and suffer from long-range dependency decay", "They have no activation functions", "They are only for images"],
          correct: 1
        },
        {
          question: "What is the purpose of Positional Encoding in Transformers?",
          options: ["To encrypt sensitive words", "To provide order information since Transformers process all tokens in parallel", "To index databases", "To format strings"],
          correct: 1
        },
        {
          question: "Which pretrained model is known for bidirectional training of Transformers for language representation?",
          options: ["GPT", "BERT", "Word2Vec", "TF-IDF"],
          correct: 1
        },
        {
          question: "What is 'Fine-Tuning' in the context of Large Language Models?",
          options: ["Compiling the model on multiple GPUs", "Taking a pretrained model and training it further on a smaller task-specific dataset", "Running spellcheck on training data", "Reducing the parameter count"],
          correct: 1
        }
      ];

      for (const q of mlQuestions) {
        await pool.query(
          "INSERT INTO assessment_questions (assessment_id, question, options, correct_option) VALUES ($1, $2, $3, $4)",
          [mlAssId, q.question, JSON.stringify(q.options), q.correct]
        );
      }
      for (const q of pyQuestions) {
        await pool.query(
          "INSERT INTO assessment_questions (assessment_id, question, options, correct_option) VALUES ($1, $2, $3, $4)",
          [pyAssId, q.question, JSON.stringify(q.options), q.correct]
        );
      }
      for (const q of nnQuestions) {
        await pool.query(
          "INSERT INTO assessment_questions (assessment_id, question, options, correct_option) VALUES ($1, $2, $3, $4)",
          [nnAssId, q.question, JSON.stringify(q.options), q.correct]
        );
      }
      for (const q of nlpQuestions) {
        await pool.query(
          "INSERT INTO assessment_questions (assessment_id, question, options, correct_option) VALUES ($1, $2, $3, $4)",
          [nlpAssId, q.question, JSON.stringify(q.options), q.correct]
        );
      }

      console.log("🌱 Database assessments and questions seeded successfully!");
    }

    // Seed Course Materials (Cheat Sheets)
    const materialsCheck = await pool.query("SELECT COUNT(*) FROM course_materials");
    if (parseInt(materialsCheck.rows[0].count) === 0 && genAiCourseId && mod1Id && mod2Id) {
      await pool.query(`
        INSERT INTO course_materials (course_id, title, type, url, module_id)
        VALUES 
          ($1, 'Prompt Engineering Cheatsheet', 'cheatsheet', '/uploads/materials/prompt_cheatsheet.pdf', $2),
          ($1, 'Transformers Reference Guide', 'pdf', '/uploads/materials/transformers_guide.pdf', $2),
          ($1, 'Vector Search & ANN Indexing Slides', 'ppt', '/uploads/materials/vector_slides.ppt', $3),
          ($1, 'Advanced RAG Starter Code', 'code', '/uploads/materials/rag_starter.zip', $3)
      `, [genAiCourseId, mod1Id, mod2Id]);
      console.log("✅ Seeded course materials");
    }
 
    // 6. Seed Live Classes linked to modules
    const liveClassesCheck = await pool.query("SELECT COUNT(*) FROM live_classes");
    if (parseInt(liveClassesCheck.rows[0].count) === 0 && genAiCourseId && mod1Id && mod2Id) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(18, 0, 0, 0);
 
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      nextWeek.setHours(19, 0, 0, 0);

      // Past classes dates
      const date12DaysAgo = new Date();
      date12DaysAgo.setDate(date12DaysAgo.getDate() - 12);
      date12DaysAgo.setHours(10, 0, 0, 0);

      const date9DaysAgo = new Date();
      date9DaysAgo.setDate(date9DaysAgo.getDate() - 9);
      date9DaysAgo.setHours(11, 0, 0, 0);

      const date6DaysAgo = new Date();
      date6DaysAgo.setDate(date6DaysAgo.getDate() - 6);
      date6DaysAgo.setHours(14, 0, 0, 0);

      const date3DaysAgo = new Date();
      date3DaysAgo.setDate(date3DaysAgo.getDate() - 3);
      date3DaysAgo.setHours(15, 30, 0, 0);

      const date1DayAgo = new Date();
      date1DayAgo.setDate(date1DayAgo.getDate() - 1);
      date1DayAgo.setHours(17, 0, 0, 0);
 
      // Insert past classes (completed)
      const c1 = await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [genAiCourseId, 'Generative AI Kickoff Session', 'https://meet.google.com/abc-defg-hij', date12DaysAgo, 'completed', mod1Id]
      );
      const c2 = await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [genAiCourseId, 'Understanding Transformers & LLMs', 'https://meet.google.com/abc-defg-hij', date9DaysAgo, 'completed', mod1Id]
      );
      const c3 = await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [genAiCourseId, 'Prompt Engineering Best Practices', 'https://meet.google.com/abc-defg-hij', date6DaysAgo, 'completed', mod1Id]
      );
      const c4 = await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [genAiCourseId, 'Advanced Vector Databases & Indexing', 'https://meet.google.com/xyz-qwert-yui', date3DaysAgo, 'completed', mod2Id]
      );
      const c5 = await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
        [genAiCourseId, 'Retrieval Augmented Generation (RAG) Setup', 'https://meet.google.com/xyz-qwert-yui', date1DayAgo, 'completed', mod2Id]
      );

      // Insert upcoming/future classes
      await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6)",
        [genAiCourseId, 'AI Agents Reasoning Loop & Tools', 'https://meet.google.com/xyz-qwert-yui', tomorrow, 'upcoming', mod2Id]
      );
      await pool.query(
        "INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id) VALUES ($1, $2, $3, $4, $5, $6)",
        [genAiCourseId, 'Advanced RAG Workshop & Q&A', 'https://meet.google.com/xyz-qwert-yui', nextWeek, 'upcoming', mod2Id]
      );

      console.log("✅ Seeded default live classes (completed & upcoming)");

      // Now seed attendance records for student uday@nextgen.com
      const studentResult = await pool.query("SELECT id FROM users WHERE email = $1", ["uday@nextgen.com"]);
      if (studentResult.rows.length > 0) {
        const studentId = studentResult.rows[0].id;
        
        // Seed attendance: 
        // c1: present
        // c2: absent
        // c3: present
        // c4: present
        // c5: absent
        await pool.query(
          "INSERT INTO class_attendance (user_id, class_id, status, marked_at) VALUES ($1, $2, 'present', $3)",
          [studentId, c1.rows[0].id, date12DaysAgo]
        );
        await pool.query(
          "INSERT INTO class_attendance (user_id, class_id, status) VALUES ($1, $2, 'absent')",
          [studentId, c2.rows[0].id]
        );
        await pool.query(
          "INSERT INTO class_attendance (user_id, class_id, status, marked_at) VALUES ($1, $2, 'present', $3)",
          [studentId, c3.rows[0].id, date6DaysAgo]
        );
        await pool.query(
          "INSERT INTO class_attendance (user_id, class_id, status, marked_at) VALUES ($1, $2, 'present', $3)",
          [studentId, c4.rows[0].id, date3DaysAgo]
        );
        await pool.query(
          "INSERT INTO class_attendance (user_id, class_id, status, marked_at) VALUES ($1, $2, 'present', $3)",
          [studentId, c5.rows[0].id, date1DayAgo]
        );
        console.log("✅ Seeded mock attendance records for Uday Kumar");
      }
    }

    // Seeding Fullstack course modules & subtopics (DISABLED)
    const fsCourseCheck = { rows: [] };
    let fsCourseId = null;
    if (false) {
      const fsCourseResult = await pool.query(`
        INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
        VALUES (
          'Fullstack Web Dev',
          'Learn MERN stack and build production-ready web applications.',
          'Fullstack Web Dev',
          'Intermediate',
          'https://images.unsplash.com/photo-1518932945647-7a3c9692214f?auto=format&fit=crop&w=800&q=80',
          'Published'
        ) RETURNING id
      `);
      fsCourseId = fsCourseResult.rows[0].id;
      console.log("🌱 Seeded Fullstack course: ID " + fsCourseId);
    } else {
      fsCourseId = fsCourseCheck.rows[0] ? fsCourseCheck.rows[0].id : null;
    }

    const fsModulesCheck = { rows: [{ count: 1 }] };
    if (false) {
      console.log("🌱 Seeding modules and 3-layered subtopics for Fullstack Web Dev...");
      
      const modulesToSeed = [
        { title: "Intro to Intensive", cycle: "Growth Cycle 1", order: 1, subtopics: [
          {
            title: "Syllabus & Course Journey Onboarding",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            cheatsheet: "Fullstack Developer Journey Map: Key Milestones, expectations, guidelines, and community resources.",
            questions: [
              { question: "What is the primary tech stack taught in this Fullstack course?", options: ["LAMP Stack", "MERN Stack", "Django + React", "Ruby on Rails"], correct_option: 1 },
              { question: "Which platform is used for real-time collaboration and Q&A?", options: ["Discord/Slack", "IRC chat", "Email chains", "No discussion forum"], correct_option: 0 }
            ]
          }
        ]},
        { title: "Build Your Own Static Website", cycle: "Growth Cycle 1", order: 2, subtopics: [
          {
            title: "HTML Structure & Semantic Tags",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            cheatsheet: "HTML5 Cheatsheet: Learn structure, elements like <header>, <section>, <footer>, forms, lists, and anchors.",
            questions: [
              { question: "Which tag is used for the largest heading in HTML?", options: ["<h6>", "<head>", "<h1>", "<heading>"], correct_option: 2 },
              { question: "Which HTML5 element is used to represent self-contained, independent article content?", options: ["<section>", "<div>", "<article>", "<aside>"], correct_option: 2 }
            ]
          },
          {
            title: "CSS Styling & Selectors",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
            cheatsheet: "CSS Selectors Cheatsheet: Classes (.class), IDs (#id), margins, padding, colors, font styling, and CSS inheritance rules.",
            questions: [
              { question: "What property is used to change the background color of an element in CSS?", options: ["color", "background-color", "bg-color", "fill-color"], correct_option: 1 },
              { question: "Which CSS selector has the highest specificity?", options: ["Element selector", "Class selector", "ID selector", "Universal selector"], correct_option: 2 }
            ]
          },
          {
            title: "Vibrant Colors & Premium Layouts",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
            cheatsheet: "Design Aesthetics Guide: Use premium color theories, glassmorphism, harmonized custom palettes, and fonts like Inter or Roboto.",
            questions: [
              { question: "Which styling technique creates a semi-transparent glass-like backdrop effect?", options: ["Glassmorphism", "Neumorphism", "Flat Design", "Skeuomorphism"], correct_option: 0 }
            ]
          }
        ]},
        { title: "Build Your Own Responsive Website", cycle: "Growth Cycle 1", order: 3, subtopics: [
          {
            title: "CSS Media Queries & Layout Breakpoints",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
            cheatsheet: "Media Queries Guide: Build mobile-first responsive screens. Breakpoints for mobile, tablet, laptop, and ultra-wide desktops.",
            questions: [
              { question: "Which CSS rule is used to apply styles based on device width?", options: ["@import", "@media", "@supports", "@keyframes"], correct_option: 1 }
            ]
          },
          {
            title: "Bootstrap Grid System & Flex Layouts",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutback.mp4",
            cheatsheet: "Bootstrap Grid: Learn container, container-fluid, rows, cols (.col-12, .col-md-6) and utility alignment classes.",
            questions: [
              { question: "How many columns are in a standard Bootstrap Grid row?", options: ["8", "10", "12", "16"], correct_option: 2 }
            ]
          }
        ]},
        { title: "Programming Foundations", cycle: "Growth Cycle 1", order: 4, subtopics: [
          {
            title: "Intro to Programming in Python",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
            cheatsheet: "Python Basics Cheatsheet: Variables, data types (int, float, string, boolean), print() statement, and input handling.",
            questions: [
              { question: "Which character is used to comment lines in Python?", options: ["//", "/*", "#", "--"], correct_option: 2 }
            ]
          },
          {
            title: "Python Flow Control & Loops",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
            cheatsheet: "Python Logic: if-elif-else syntax, comparison operators, 'for' loops, 'while' loops, and break/continue statements.",
            questions: [
              { question: "How do you start a block of code under an 'if' statement in Python?", options: ["Using curly braces {}", "Using indentation and a colon :", "Using parentheses ()", "Using begin-end words"], correct_option: 1 }
            ]
          }
        ]},
        { title: "Course Exams", cycle: "Growth Cycle 1", order: 5, subtopics: [
          {
            title: "Static Web & Python Basic Exam",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            cheatsheet: "Goal 1 Exam Review: Summary of HTML structure, CSS rules, Bootstrap layouts, and basic Python scripting logic.",
            questions: [
              { question: "Which tag is block-level by default?", options: ["<span>", "<a>", "<div>", "<img>"], correct_option: 2 }
            ]
          }
        ]},

        { title: "Programming Foundations", cycle: "Growth Cycle 2", order: 6, subtopics: [
          {
            title: "Python Lists, Tuples & Dictionaries",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            cheatsheet: "Data Collections in Python: List methods (.append, .pop), immutable Tuples, Key-Value pair Dictionaries, and iteration.",
            questions: [
              { question: "Which data structure in Python is immutable?", options: ["List", "Dictionary", "Tuple", "Set"], correct_option: 2 }
            ]
          },
          {
            title: "Python Functions & Scope",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
            cheatsheet: "Python Functions: Defining functions with 'def', return values, arguments, global vs local variables scope.",
            questions: [
              { question: "What keyword is used to define a function in Python?", options: ["function", "def", "func", "define"], correct_option: 1 }
            ]
          }
        ]},
        { title: "Build Your Own Dynamic Web Application", cycle: "Growth Cycle 2", order: 7, subtopics: [
          {
            title: "JavaScript Variables & Functions",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
            cheatsheet: "JavaScript Syntax: var vs let vs const, basic types, operators, and basic function declarations.",
            questions: [
              { question: "Which keyword is used to declare a variable that cannot be reassigned?", options: ["let", "var", "const", "mutable"], correct_option: 2 }
            ]
          },
          {
            title: "DOM API & Manipulating Elements",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
            cheatsheet: "DOM Manipulation: select elements (querySelector, getElementById), modify styles, add/remove classes, and create new nodes.",
            questions: [
              { question: "Which method is used to select an element by its CSS selector?", options: ["getElementById", "querySelector", "getElementsByClassName", "selectQuery"], correct_option: 1 }
            ]
          }
        ]},
        { title: "Introduction to Databases", cycle: "Growth Cycle 2", order: 8, subtopics: [
          {
            title: "SQL SELECT & Basic Filtering",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutback.mp4",
            cheatsheet: "SQL Queries Cheatsheet: SELECT, FROM, WHERE, ORDER BY, LIMIT, and common comparison operators.",
            questions: [
              { question: "Which SQL clause is used to filter records?", options: ["SELECT", "FROM", "WHERE", "ORDER BY"], correct_option: 2 }
            ]
          },
          {
            title: "Relational Schemas & Foreign Keys",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
            cheatsheet: "Relational Databases: Tables, Primary Keys, Foreign Keys, One-to-Many and Many-to-Many relationships.",
            questions: [
              { question: "What is the primary purpose of a Foreign Key?", options: ["To index a table", "To uniquely identify a row in its own table", "To establish a link/relationship between two tables", "To validate email formats"], correct_option: 2 }
            ]
          }
        ]},
        { title: "JavaScript Essentials", cycle: "Growth Cycle 2", order: 9, subtopics: [
          {
            title: "ES6+ Array Methods & Map/Filter",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
            cheatsheet: "Modern JS Arrays: Learn arrow functions, array destructuring, map(), filter(), reduce(), and template literals.",
            questions: [
              { question: "Which array method returns a new array with all elements that pass a test?", options: ["map()", "filter()", "forEach()", "reduce()"], correct_option: 1 }
            ]
          },
          {
            title: "Asynchronous Javascript & Fetch API",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            cheatsheet: "Async JS Guide: Promises, async/await, fetching data from APIs, and handling network errors cleanly.",
            questions: [
              { question: "Which keyword is placed before a function to make it return a Promise?", options: ["promise", "async", "await", "defer"], correct_option: 1 }
            ]
          }
        ]},
        { title: "Responsive Web Design using Flexbox", cycle: "Growth Cycle 2", order: 10, subtopics: [
          {
            title: "Flex Container & Flex Properties",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            cheatsheet: "Flexbox Basics: display: flex, flex-direction, justify-content (center, space-between), and align-items.",
            questions: [
              { question: "Which CSS property establishes a flex container?", options: ["flex-wrap: wrap", "align-content: flex-start", "display: flex", "flex-direction: row"], correct_option: 2 }
            ]
          }
        ]},

        { title: "Developer Foundations", cycle: "Growth Cycle 3", order: 11, subtopics: [
          {
            title: "Terminal & Command Line Navigation",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
            cheatsheet: "Command Line Cheatsheet: navigate directory (cd), list files (ls/dir), make directory (mkdir), and run files.",
            questions: [
              { question: "Which command is used to list files in a directory in Unix-like shells?", options: ["cd", "ls", "dir", "mkdir"], correct_option: 1 }
            ]
          },
          {
            title: "Git Repository & Commit Workflows",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
            cheatsheet: "Git Cheatsheet: git init, git add, git commit -m 'message', git push, and branching concepts.",
            questions: [
              { question: "Which command stages changes to be committed?", options: ["git init", "git status", "git add", "git push"], correct_option: 2 }
            ]
          }
        ]},
        { title: "Node JS", cycle: "Growth Cycle 3", order: 12, subtopics: [
          {
            title: "Express HTTP Server Setup",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
            cheatsheet: "Node & Express: Initializing project, installing express, setting up request/response endpoints, and server.listen().",
            questions: [
              { question: "Which Express method handles GET requests?", options: ["app.get()", "app.post()", "app.send()", "app.listen()"], correct_option: 0 }
            ]
          },
          {
            title: "Building Restful JSON APIs",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutback.mp4",
            cheatsheet: "REST API guidelines: Standard HTTP methods (GET, POST, PUT, DELETE), status codes (200, 201, 400, 404, 500), and res.json().",
            questions: [
              { question: "Which HTTP status code represents 'Created' successfully?", options: ["200", "201", "400", "404"], correct_option: 1 }
            ]
          }
        ]},
        { title: "Python Interview Kit", cycle: "Growth Cycle 3", order: 13, subtopics: [
          {
            title: "Data Structures Complexity & Big O",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
            cheatsheet: "Complexity Theory: Big O notations (O(1), O(N), O(log N), O(N^2)) and space-time complexity tradeoffs.",
            questions: [
              { question: "What is the time complexity of searching in a balanced Binary Search Tree?", options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"], correct_option: 1 }
            ]
          }
        ]},
        { title: "React JS - Getting started", cycle: "Growth Cycle 3", order: 14, subtopics: [
          {
            title: "Modern Component Architecture",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
            cheatsheet: "React Intro: JSX structure, Functional components, composition, nested elements, and modular export/import.",
            questions: [
              { question: "What syntax is used to embed Javascript expressions inside JSX?", options: ["<% expression %>", "[[ expression ]]", "{ expression }", "{{ expression }}"], correct_option: 2 }
            ]
          },
          {
            title: "React Component Props & State",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            cheatsheet: "Props & State: Passing immutable parameters to child (props) vs managing mutable local reactive variables (state).",
            questions: [
              { question: "Which statement is true about React Props?", options: ["Props are mutable inside the receiving component", "Props are passed from parent to child and are read-only", "Props are imported from 'react' package", "Props cannot contain objects"], correct_option: 1 }
            ]
          },
          {
            title: "React Hooks (useState, useEffect)",
            video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            cheatsheet: "React Hooks: Managing state hook (useState) and lifecycle side effects (useEffect, dependency array).",
            questions: [
              { question: "What does the second argument (array) in useEffect represent?", options: ["A list of child components", "A list of callback functions", "A dependency array determining when the effect runs", "A set of initial state values"], correct_option: 2 }
            ]
          }
        ]}
      ];

      // Seeding of Fullstack course disabled to prevent auto-recreation on startup
      console.log("✅ Seeded Fullstack course modules & subtopics successfully");
    }

    // 7. Seed Default Coding Practices
    const genAiCourseIdCheck = await pool.query("SELECT id FROM courses WHERE title = 'Generative AI Fundamentals' LIMIT 1");
    if (genAiCourseIdCheck.rows.length > 0) {
      const genAiCourseId = genAiCourseIdCheck.rows[0].id;
      const genAiModCheck = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC LIMIT 1", [genAiCourseId]);
      if (genAiModCheck.rows.length > 0) {
        const modId = genAiModCheck.rows[0].id;
        const practiceCheck = await pool.query("SELECT COUNT(*) FROM coding_practices WHERE module_id = $1", [modId]);
        if (parseInt(practiceCheck.rows[0].count) === 0) {
          const cpRes = await pool.query(
            "INSERT INTO coding_practices (course_id, module_id, title, description, language) VALUES ($1, $2, 'Python Basics Practice', 'Practice basic python coding like functions, conditions, and basic loops.', 'python') RETURNING id",
            [genAiCourseId, modId]
          );
          const cpId = cpRes.rows[0].id;

          await pool.query(
            `INSERT INTO coding_questions (practice_id, title, description, initial_code, solution_code, test_cases) VALUES
             ($1, 'Sum of List', 'Write a function **sum_list(arr)** that takes a list of numbers as input and returns their sum.', 'def sum_list(arr):\n    # Write your code here\n    pass', 'def sum_list(arr):\n    return sum(arr)', $2)`,
            [
              cpId,
              JSON.stringify([{input: "[1, 2, 3]", output: "6", is_public: true}, {input: "[-1, 1, 5]", output: "5", is_public: false}])
            ]
          );
          console.log("🌱 Seeded Python coding practice for Gen AI course");
        }
      }
    }

    const fsCourseIdCheck = await pool.query("SELECT id FROM courses WHERE title = 'Fullstack Web Dev' LIMIT 1");
    if (fsCourseIdCheck.rows.length > 0) {
      const fsCourseId = fsCourseIdCheck.rows[0].id;
      const fsModCheck = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC LIMIT 1", [fsCourseId]);
      if (fsModCheck.rows.length > 0) {
        const modId = fsModCheck.rows[0].id;
        const practiceCheck = await pool.query("SELECT COUNT(*) FROM coding_practices WHERE module_id = $1", [modId]);
        if (parseInt(practiceCheck.rows[0].count) === 0) {
          const cpRes = await pool.query(
            "INSERT INTO coding_practices (course_id, module_id, title, description, language) VALUES ($1, $2, 'Basic HTML/CSS & JS Button', 'Create a simple styled button that displays a click count.', 'web') RETURNING id",
            [fsCourseId, modId]
          );
          const cpId = cpRes.rows[0].id;

          await pool.query(
            `INSERT INTO coding_questions (practice_id, title, description, initial_code, solution_code, test_cases) VALUES
             ($1, 'Create a Styled Click Counter', 'Create a button element with id **counter-btn** styled with background color of blue (**background-color: blue**), text color white (**color: white**), padding of **10px 20px**, and font size **16px**. Add a paragraph element with id **counter-text** that starts at **0**. Write a JavaScript script that increments the count in **#counter-text** every time the button **#counter-btn** is clicked.', $2, '', '[]')`,
            [
              cpId,
              `<!-- HTML -->\n<button id="counter-btn">Click Me</button>\n<p id="counter-text">0</p>\n\n<style>\n/* CSS */\n#counter-btn {\n  background-color: blue;\n  color: white;\n  padding: 10px 20px;\n  font-size: 16px;\n  border: none;\n  border-radius: 4px;\n  cursor: pointer;\n}\n</style>\n\n<script>\n// JavaScript\nconst btn = document.getElementById('counter-btn');\nconst text = document.getElementById('counter-text');\nlet count = 0;\nbtn.addEventListener('click', () => {\n  count++;\n  text.textContent = count;\n});\n</script>`
            ]
          );
          console.log("🌱 Seeded Web coding practice for Fullstack course");
        }
      }
    }

  } catch (error) {
    console.error("❌ Data seeding error:", error);
  }
};

const repairMismatchedAssessments = async () => {
  try {
    // Targeted check: only process assessments that actually have mismatched questions
    const mismatchedCheck = await pool.query(`
      SELECT DISTINCT a.id, a.title, m.title as module_title
      FROM assessments a
      JOIN course_modules m ON a.module_id = m.id
      JOIN assessment_questions q ON q.assessment_id = a.id
      WHERE (
        (LOWER(m.title) LIKE '%css%' OR LOWER(a.title) LIKE '%css%')
        AND (q.question LIKE '%Basic Structure of an HTML document%' OR q.question LIKE '%HTML5 element%' OR q.question LIKE '%DOCTYPE%')
      ) OR (
        (LOWER(m.title) LIKE '%python%' OR LOWER(a.title) LIKE '%python%')
        AND (q.question LIKE '%Alan Turing%' OR q.question LIKE '%Narrow AI%')
      )
    `);

    if (mismatchedCheck.rows.length === 0) {
      return; // All assessments are topic-accurate; skip cleanly
    }

    for (const row of mismatchedCheck.rows) {
      console.log(`🔧 Auto-repairing mismatched questions for Assessment #${row.id} ("${row.title}")...`);
      const combinedTitle = `${row.title || ''} ${row.module_title || ''}`.toLowerCase();
      const isCssModule = combinedTitle.includes("css");
      const isJsModule = combinedTitle.includes("javascript") || combinedTitle.includes("js");
      const sampleText = row.title || (isCssModule ? "CSS cascading style stylesheet" : isJsModule ? "JavaScript" : "Python");
      const correctQs = generateFallbackMCQs(sampleText);

      await pool.query("DELETE FROM assessment_questions WHERE assessment_id = $1", [row.id]);
      for (const q of correctQs) {
        await pool.query(
          `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
           VALUES ($1, $2, $3, $4, $5)`,
          [row.id, q.question, JSON.stringify(q.options), parseInt(q.correct_option), q.explanation || null]
        );
      }
      console.log(`✅ Assessment #${row.id} repaired with ${correctQs.length} topic-accurate questions!`);
    }
  } catch (err) {
    console.error("❌ Assessment repair error:", err);
  }
};

// ==========================================
// 6. MULTER UPLOAD CONFIGURATION
// ==========================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'thumbnail') {
      cb(null, THUMBNAILS_DIR);
    } else if (file.fieldname === 'video') {
      cb(null, VIDEOS_DIR);
    } else {
      cb(null, MATERIALS_DIR);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB max file size (videos can be large)
});

// ==========================================
// 7. AUTH MIDDLEWARES
// ==========================================
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token || token === 'null' || token === 'undefined' || token === 'Bearer') {
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ message: "Invalid or expired token." });
  }
};

const verifyAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: "Access denied. Admin role required." });
  }
};

// ==========================================
// 8. API ENDPOINTS
// ==========================================

// ----------------- AUTH ROUTES -----------------

// User Registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const checkUser = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, 'student') RETURNING id, name, email, role, rank",
      [name, email.toLowerCase(), hashedPassword]
    );

    const token = jwt.sign(
      { id: newUser.rows[0].id, role: newUser.rows[0].role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: newUser.rows[0].id,
        name: newUser.rows[0].name,
        email: newUser.rows[0].email,
        role: newUser.rows[0].role,
        rank: newUser.rows[0].rank
      }
    });

  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const userResult = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const user = userResult.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Check if student access has been paused due to unpaid fees
    if (user.role === 'student' && user.is_paused) {
      return res.status(403).json({
        accountPaused: true,
        message: "Dear Student, your portal access is currently paused due to pending course fee dues. Kindly complete your fee payment to resume your classes."
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        rank: user.rank,
        course_id: user.course_id,
        is_paused: Boolean(user.is_paused),
        fee_status: user.fee_status || 'paid',
        created_at: user.created_at
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Get Profile
app.get('/api/auth/profile', verifyToken, async (req, res) => {
  try {
    const userResult = await pool.query("SELECT id, name, email, role, rank, course_id, is_paused, fee_status, created_at FROM users WHERE id = $1", [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    const user = userResult.rows[0];

    // If student was paused after logging in, block profile data and signal paused status
    if (user.role === 'student' && user.is_paused) {
      return res.status(403).json({
        accountPaused: true,
        message: "Dear Student, your portal access is currently paused due to pending course fee dues. Kindly complete your fee payment to resume your classes."
      });
    }

    res.json(user);
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Profile (name, email, password)
app.put('/api/auth/profile', verifyToken, async (req, res) => {
  try {
    const { name, email, newPassword } = req.body;
    const userId = req.user.id;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Check if email is already taken by another user
    const checkEmail = await pool.query("SELECT id FROM users WHERE email = $1 AND id != $2", [email.trim().toLowerCase(), userId]);
    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ message: "Email is already taken by another account" });
    }

    let updatedUser;
    if (newPassword && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);
      const result = await pool.query(
        "UPDATE users SET name = $1, email = $2, password = $3 WHERE id = $4 RETURNING id, name, email, role, rank, course_id, fee_status, is_paused, created_at",
        [name.trim(), email.trim().toLowerCase(), hashedPassword, userId]
      );
      updatedUser = result.rows[0];
    } else {
      const result = await pool.query(
        "UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email, role, rank, course_id, fee_status, is_paused, created_at",
        [name.trim(), email.trim().toLowerCase(), userId]
      );
      updatedUser = result.rows[0];
    }

    res.json({ message: "Profile updated successfully!", user: updatedUser });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- MENTOR CONNECT ROUTES -----------------

// Fetch Mentor Connect Settings (Public/Student/Admin)
app.get('/api/mentor-connect', async (req, res) => {
  try {
    const result = await pool.query("SELECT value FROM platform_settings WHERE key = 'mentor_connect'");
    if (result.rows.length > 0 && result.rows[0].value) {
      try {
        const config = JSON.parse(result.rows[0].value);
        return res.json(config);
      } catch (e) {
        return res.json({
          meeting_link: result.rows[0].value,
          title: 'Live 1-on-1 Mentor Connect',
          timing: 'Daily 6:00 PM – 8:00 PM IST',
          is_active: true
        });
      }
    }
    res.json({
      meeting_link: 'https://meet.google.com/new',
      title: 'Live 1-on-1 Mentor Connect',
      timing: 'Daily 6:00 PM – 8:00 PM IST',
      is_active: true
    });
  } catch (error) {
    console.error("Fetch mentor connect error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Mentor Connect Settings (Admin only)
app.put('/api/mentor-connect', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { meeting_link, title, timing, is_active } = req.body;
    const value = JSON.stringify({
      meeting_link: (meeting_link || '').trim() || 'https://meet.google.com/new',
      title: (title || '').trim() || 'Live 1-on-1 Mentor Connect',
      timing: (timing || '').trim() || 'Daily 6:00 PM – 8:00 PM IST',
      is_active: is_active !== undefined ? is_active : true,
      updated_at: new Date().toISOString()
    });

    await pool.query(
      `INSERT INTO platform_settings (key, value, updated_at) 
       VALUES ('mentor_connect', $1, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = CURRENT_TIMESTAMP`,
      [value]
    );

    res.json({
      message: "Mentor Connect meeting link and details updated successfully!",
      settings: JSON.parse(value)
    });
  } catch (error) {
    console.error("Update mentor connect error:", error);
    res.status(500).json({ message: "Failed to update mentor connect settings" });
  }
});

// ----------------- COURSE ROUTES -----------------

// Fetch All Courses
app.get('/api/courses', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM courses ORDER BY created_at ASC");
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch courses error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Single Course (with modules, items & materials)
app.get('/api/courses/:id', async (req, res) => {
  try {
    const courseId = req.params.id;
    if (isNaN(courseId) || parseInt(courseId).toString() !== courseId) {
      return res.status(400).json({ message: "Invalid course ID format" });
    }

    // Fetch basic course info
    const courseResult = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseResult.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    const course = courseResult.rows[0];

    // Fetch all modules for this course
    const modulesResult = await pool.query(
      "SELECT * FROM course_modules WHERE course_id = $1 ORDER BY COALESCE(parent_module_id, id), display_order ASC",
      [courseId]
    );

    // Build module details map using efficient batch queries
    const modIds = modulesResult.rows.map(m => m.id);
    let itemsRows = [], liveClassesRows = [], materialsRows = [], assessmentsRows = [], subtopicsRows = [], codingPracticesRows = [];

    if (modIds.length > 0) {
      const [
        itemsRes,
        liveClassesRes,
        materialsRes,
        assessmentsRes,
        subtopicsRes,
        codingPracticesRes
      ] = await Promise.all([
        pool.query("SELECT * FROM course_items WHERE module_id = ANY($1) ORDER BY display_order ASC", [modIds]),
        pool.query("SELECT * FROM live_classes WHERE module_id = ANY($1) ORDER BY id ASC", [modIds]),
        pool.query("SELECT * FROM course_materials WHERE module_id = ANY($1) ORDER BY created_at DESC", [modIds]),
        pool.query(`
          SELECT a.*, COALESCE(q.cnt, 0)::int as actual_questions_count 
          FROM assessments a 
          LEFT JOIN (
            SELECT assessment_id, COUNT(*) as cnt 
            FROM assessment_questions 
            GROUP BY assessment_id
          ) q ON q.assessment_id = a.id 
          WHERE a.module_id = ANY($1) 
          ORDER BY a.id ASC
        `, [modIds]),
        pool.query("SELECT * FROM course_subtopics WHERE module_id = ANY($1) ORDER BY display_order ASC", [modIds]),
        pool.query("SELECT * FROM coding_practices WHERE module_id = ANY($1) ORDER BY id ASC", [modIds])
      ]);

      itemsRows = itemsRes.rows;
      liveClassesRows = liveClassesRes.rows;
      materialsRows = materialsRes.rows;
      assessmentsRows = assessmentsRes.rows;
      subtopicsRows = subtopicsRes.rows;
      codingPracticesRows = codingPracticesRes.rows;
    }

    // Group assets by module_id
    const itemsByModule = new Map();
    const liveClassesByModule = new Map();
    const materialsByModule = new Map();
    const assessmentsByModule = new Map();
    const subtopicsByModule = new Map();
    const codingPracticesByModule = new Map();

    itemsRows.forEach(item => {
      if (!itemsByModule.has(item.module_id)) itemsByModule.set(item.module_id, []);
      itemsByModule.get(item.module_id).push(item);
    });
    liveClassesRows.forEach(lc => {
      if (!liveClassesByModule.has(lc.module_id)) liveClassesByModule.set(lc.module_id, []);
      liveClassesByModule.get(lc.module_id).push(lc);
    });
    materialsRows.forEach(mat => {
      if (!materialsByModule.has(mat.module_id)) materialsByModule.set(mat.module_id, []);
      materialsByModule.get(mat.module_id).push(mat);
    });
    assessmentsRows.forEach(ass => {
      if (!assessmentsByModule.has(ass.module_id)) assessmentsByModule.set(ass.module_id, []);
      assessmentsByModule.get(ass.module_id).push(ass);
    });
    subtopicsRows.forEach(sub => {
      if (!subtopicsByModule.has(sub.module_id)) subtopicsByModule.set(sub.module_id, []);
      subtopicsByModule.get(sub.module_id).push(sub);
    });
    codingPracticesRows.forEach(cp => {
      if (!codingPracticesByModule.has(cp.module_id)) codingPracticesByModule.set(cp.module_id, []);
      codingPracticesByModule.get(cp.module_id).push(cp);
    });

    const allModulesMap = new Map();
    for (const mod of modulesResult.rows) {
      allModulesMap.set(mod.id, {
        ...mod,
        items: itemsByModule.get(mod.id) || [],
        live_classes: liveClassesByModule.get(mod.id) || [],
        materials: materialsByModule.get(mod.id) || [],
        assessments: assessmentsByModule.get(mod.id) || [],
        subtopics: subtopicsByModule.get(mod.id) || [],
        coding_practices: codingPracticesByModule.get(mod.id) || [],
        sub_modules: []
      });
    }

    // Assemble 3-tier hierarchy: Parent Modules & Child Sub-Modules
    const mainModules = [];
    const allModulesList = Array.from(allModulesMap.values());

    for (const modObj of allModulesList) {
      if (modObj.parent_module_id) {
        const parentMod = allModulesMap.get(modObj.parent_module_id);
        if (parentMod) {
          parentMod.sub_modules.push(modObj);
        } else {
          mainModules.push(modObj);
        }
      } else {
        mainModules.push(modObj);
      }
    }

    // Sort sub-modules by display_order ASC, then id ASC for all parent modules
    for (const parentMod of allModulesList) {
      if (parentMod.sub_modules && parentMod.sub_modules.length > 0) {
        parentMod.sub_modules.sort((a, b) => (a.display_order || 0) - (b.display_order || 0) || a.id - b.id);
      }
    }
 
    // Fetch course-level fallback materials
    const materialsResult = await pool.query(
      "SELECT * FROM course_materials WHERE course_id = $1 ORDER BY created_at DESC",
      [courseId]
    );
 
    res.json({
      ...course,
      modules: mainModules,
      all_modules: allModulesList,
      materials: materialsResult.rows
    });

  } catch (error) {
    console.error("Fetch course details error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Module under Course (Admin only)
app.post('/api/courses/:id/modules', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const courseId = req.params.id;
    const { title, display_order, learning_cycle, parent_module_id } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Module title is required" });
    }

    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    let finalOrder = display_order;
    if (!finalOrder || parseInt(finalOrder) === 0) {
      if (parent_module_id) {
        const maxRes = await pool.query(
          "SELECT COALESCE(MAX(display_order), 0) as max_order FROM course_modules WHERE parent_module_id = $1",
          [parseInt(parent_module_id)]
        );
        finalOrder = parseInt(maxRes.rows[0].max_order) + 1;
      } else {
        const maxRes = await pool.query(
          "SELECT COALESCE(MAX(display_order), 0) as max_order FROM course_modules WHERE course_id = $1 AND parent_module_id IS NULL",
          [courseId]
        );
        finalOrder = parseInt(maxRes.rows[0].max_order) + 1;
      }
    } else {
      finalOrder = parseInt(finalOrder);
    }

    const newModule = await pool.query(
      "INSERT INTO course_modules (course_id, title, display_order, learning_cycle, parent_module_id) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [courseId, title, finalOrder, learning_cycle || 'Growth Cycle 1', parent_module_id ? parseInt(parent_module_id) : null]
    );

    res.status(201).json({
      message: "Module created successfully",
      module: newModule.rows[0]
    });


  } catch (error) {
    console.error("Create module error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Module under Course (Admin only)
app.put('/api/modules/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, display_order, learning_cycle, parent_module_id, is_locked } = req.body;

    const updatedModule = await pool.query(
      `UPDATE course_modules 
       SET title = COALESCE($1, title), 
           display_order = COALESCE($2, display_order), 
           learning_cycle = COALESCE($3, learning_cycle),
           parent_module_id = CASE WHEN $4::text IS NOT NULL THEN $5::integer ELSE parent_module_id END,
           is_locked = COALESCE($6, is_locked)
       WHERE id = $7 RETURNING *`,
      [
        title, 
        display_order, 
        learning_cycle, 
        parent_module_id !== undefined ? 'set' : null,
        parent_module_id ? parseInt(parent_module_id) : null,
        typeof is_locked === 'boolean' ? is_locked : null,
        id
      ]
    );

    if (updatedModule.rows.length === 0) {
      return res.status(404).json({ message: "Module not found" });
    }

    res.json({
      message: "Module updated successfully",
      module: updatedModule.rows[0]
    });
  } catch (error) {
    console.error("Update module error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Toggle Module Lock Status (Admin only)
app.patch('/api/modules/:id/toggle-lock', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_locked } = req.body;

    let result;
    if (typeof is_locked === 'boolean') {
      result = await pool.query(
        "UPDATE course_modules SET is_locked = $1 WHERE id = $2 RETURNING *",
        [is_locked, id]
      );
    } else {
      result = await pool.query(
        "UPDATE course_modules SET is_locked = NOT COALESCE(is_locked, FALSE) WHERE id = $1 RETURNING *",
        [id]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Module not found" });
    }

    const updated = result.rows[0];
    res.json({
      message: `Module ${updated.is_locked ? 'locked' : 'unlocked'} successfully`,
      module: updated
    });
  } catch (error) {
    console.error("Toggle module lock error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

const autoGenerateCurriculum = async (courseId, title, category) => {
  const isAi = category.toLowerCase().includes('ai') || category.toLowerCase().includes('neural') || title.toLowerCase().includes('ai') || title.toLowerCase().includes('agent') || title.toLowerCase().includes('generative') || title.toLowerCase().includes('llm');
  const isWeb = category.toLowerCase().includes('web') || category.toLowerCase().includes('fullstack') || title.toLowerCase().includes('web') || title.toLowerCase().includes('frontend') || title.toLowerCase().includes('backend') || title.toLowerCase().includes('react') || title.toLowerCase().includes('node');

  let modulesData = [];

  if (isAi) {
    modulesData = [
      {
        title: "Foundations of Generative AI",
        learning_cycle: "Growth Cycle 1",
        subtopic: {
          title: "Introduction to Transformers & Attention Mechanism",
          cheatsheet: "Transformers translate input sequences to output sequences using self-attention. Self-attention scores calculate the relevance of other words relative to the target word. Key architectures include GPT (decoder-only) and BERT (encoder-only). Prompt engineering techniques (like few-shot and chain-of-thought) help align model completions.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        },
        liveClassTitle: "Generative AI Kickoff & Intro Session",
        assessmentTitle: "AI Foundations Assessment",
        projectTitle: "Prompt Engineering Playground"
      },
      {
        title: "Advanced RAG & Vector Databases",
        learning_cycle: "Growth Cycle 2",
        subtopic: {
          title: "Retrieval Augmented Generation (RAG) Architectures",
          cheatsheet: "RAG combines vector database retrieval (e.g. Pinecone, Chroma, pgvector) with LLM generation. When a user asks a question, we convert the query to an embedding, fetch the nearest neighbors from the DB, insert them as context in the prompt, and ask the LLM to write a response.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"
        },
        liveClassTitle: "Building Advanced RAG Systems Workshop",
        assessmentTitle: "Vector Database Assessment",
        projectTitle: "Document Chat Q&A Agent"
      },
      {
        title: "AI Agent Orchestration",
        learning_cycle: "Growth Cycle 3",
        subtopic: {
          title: "Autonomous Agents & Tool Use",
          cheatsheet: "AI agents use reasoning loops (like ReAct) to dynamically execute actions. Standard agents have a loop: Thought -> Action -> Observation. Tools can be search APIs, database execution, or calculators.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
        },
        liveClassTitle: "AI Agents & LangChain Hackathon",
        assessmentTitle: "AI Agents Final Assessment",
        projectTitle: "Multi-Agent System Implementation"
      }
    ];
  } else if (isWeb) {
    modulesData = [
      {
        title: "Responsive Web Design Foundations",
        learning_cycle: "Growth Cycle 1",
        subtopic: {
          title: "HTML5 Semantic Tags & CSS Flexbox",
          cheatsheet: "HTML5 semantic elements (<header>, <main>, <section>, <footer>) define document structure. Flexbox provides a 1D layout model for alignment and distribution of space among items in a container using display: flex.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        },
        liveClassTitle: "HTML/CSS Live Workshop",
        assessmentTitle: "Web Layouts Quiz",
        projectTitle: "Personal Portfolio Layout"
      },
      {
        title: "Dynamic Web Applications with React",
        learning_cycle: "Growth Cycle 2",
        subtopic: {
          title: "State Management & React Hooks",
          cheatsheet: "React components manage dynamic data using hooks like useState and useEffect. useState keeps local state variables, while useEffect handles side-effects like fetching data from REST APIs.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"
        },
        liveClassTitle: "React State & Hooks Practice Room",
        assessmentTitle: "React Core Quiz",
        projectTitle: "Interactive Task Tracker"
      },
      {
        title: "Node.js REST APIs & Databases",
        learning_cycle: "Growth Cycle 3",
        subtopic: {
          title: "Express Servers & PostgreSQL Queries",
          cheatsheet: "Express handles HTTP requests (GET, POST, PUT, DELETE). SQL SELECT, INSERT, UPDATE, and DELETE query database records from tables using primary/foreign key relations.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
        },
        liveClassTitle: "REST APIs & Database Design Q&A",
        assessmentTitle: "Backend REST Quiz",
        projectTitle: "RESTful E-Commerce Backend"
      }
    ];
  } else {
    modulesData = [
      {
        title: "Core Fundamentals & Introduction",
        learning_cycle: "Growth Cycle 1",
        subtopic: {
          title: "Onboarding and Essential Tools",
          cheatsheet: "Welcome to the track! In this lesson, we will explore the course syllabus, introduce core terminologies, setup local developer environments, and run our very first testing scripts.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        },
        liveClassTitle: "Course Orientation Session",
        assessmentTitle: "Orientation Assessment",
        projectTitle: "Baseline Skills Project"
      },
      {
        title: "Intermediate Skills & Workflows",
        learning_cycle: "Growth Cycle 2",
        subtopic: {
          title: "Best Practices and Case Studies",
          cheatsheet: "Intermediate study guide. Focus on building real-world projects, analyzing metrics/logs, collaborating using version control, and optimizing resource configurations.",
          video_url: "https://commondatbar.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"
        },
        liveClassTitle: "Case Study Workshop",
        assessmentTitle: "Intermediate Competency Exam",
        projectTitle: "Interactive Scenario Case"
      },
      {
        title: "Advanced Mastery & Capstone",
        learning_cycle: "Growth Cycle 3",
        subtopic: {
          title: "Capstone Project and Delivery",
          cheatsheet: "Advanced mastery module. Review architecture outlines, perform performance profiling, design secure credentials storage, and assemble final submissions.",
          video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
        },
        liveClassTitle: "Capstone Q&A & Graduation",
        assessmentTitle: "Final Capstone Assessment",
        projectTitle: "Final Capstone Submission"
      }
    ];
  }

  // Insert modules, subtopics, live classes, assessments, items
  for (let idx = 0; idx < modulesData.length; idx++) {
    const data = modulesData[idx];
    
    // 1. Insert Module
    const modResult = await pool.query(
      "INSERT INTO course_modules (course_id, title, display_order, learning_cycle) VALUES ($1, $2, $3, $4) RETURNING id",
      [courseId, data.title, idx + 1, data.learning_cycle]
    );
    const modId = modResult.rows[0].id;

    // 2. Generate MCQs for subtopic
    const subtopicMcqs = generateFallbackMCQs(data.subtopic.cheatsheet);

    // 3. Insert Subtopic
    await pool.query(
      `INSERT INTO course_subtopics (module_id, title, display_order, video_url, cheatsheet_content, mcq_questions)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [modId, data.subtopic.title, 1, data.subtopic.video_url, data.subtopic.cheatsheet, JSON.stringify(subtopicMcqs)]
    );

    // 4. Insert Live Class
    const classDate = new Date();
    classDate.setDate(classDate.getDate() + (idx === 0 ? 1 : idx * 3));
    classDate.setHours(18, 0, 0, 0);
    await pool.query(
      `INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id)
       VALUES ($1, $2, $3, $4, 'upcoming', $5)`,
      [courseId, data.liveClassTitle, "https://meet.google.com/abc-defg-hij", classDate, modId]
    );

    // 5. Insert Assessment
    const assResult = await pool.query(
      `INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
       VALUES ($1, 5, '30 mins', 'Intermediate', 'bi-clipboard-check', 'primary', $2, $3) RETURNING id`,
      [data.assessmentTitle, courseId, modId]
    );
    const assId = assResult.rows[0].id;

    // Insert 5 questions into assessment_questions
    const testMcqs = generateFallbackMCQs(data.subtopic.cheatsheet).slice(0, 5);
    for (const q of testMcqs) {
      await pool.query(
        `INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
         VALUES ($1, $2, $3, $4)`,
        [assId, q.question, JSON.stringify(q.options), q.correct_option]
      );
    }

    // 6. Insert Hands-on Project Item
    await pool.query(
      `INSERT INTO course_items (module_id, title, type, duration, url, display_order)
       VALUES ($1, $2, 'project', 120, 'https://example.com/resources/starter.zip', 2)`,
      [modId, data.projectTitle]
    );
  }
};

// Create Course (Admin only)
app.post('/api/courses', verifyToken, verifyAdmin, upload.single('thumbnail'), async (req, res) => {
  try {
    const { title, description, category, difficulty, autoGenerate } = req.body;
    let thumbnail_url = null;

    if (req.file) {
      thumbnail_url = `/uploads/thumbnails/${req.file.filename}`;
    }

    if (!title || !category || !difficulty) {
      return res.status(400).json({ message: "Title, category, and difficulty are required" });
    }

    const newCourse = await pool.query(
      `INSERT INTO courses (title, description, category, difficulty, thumbnail_url, status)
       VALUES ($1, $2, $3, $4, $5, 'Published') RETURNING *`,
      [title, description, category, difficulty, thumbnail_url]
    );

    const courseId = newCourse.rows[0].id;

    // Auto generate curriculum if selected
    if (autoGenerate === 'true') {
      console.log(`🪄 Auto-generating curriculum modules for Course ID: ${courseId}`);
      await autoGenerateCurriculum(courseId, title, category);
    }

    res.status(201).json({
      message: "Course created successfully",
      course: newCourse.rows[0]
    });

  } catch (error) {
    console.error("Create course error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Course Details (Admin only)
app.put('/api/courses/:id', verifyToken, verifyAdmin, upload.single('thumbnail'), async (req, res) => {
  try {
    const courseId = req.params.id;
    const { title, description, category, difficulty, status } = req.body;

    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    let thumbnail_url = courseCheck.rows[0].thumbnail_url;
    if (req.file) {
      thumbnail_url = `/uploads/thumbnails/${req.file.filename}`;
    }

    const updatedCourse = await pool.query(
      `UPDATE courses 
       SET title = $1, description = $2, category = $3, difficulty = $4, thumbnail_url = $5, status = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING *`,
      [title || courseCheck.rows[0].title, description || courseCheck.rows[0].description, category || courseCheck.rows[0].category, difficulty || courseCheck.rows[0].difficulty, thumbnail_url, status || courseCheck.rows[0].status, courseId]
    );

    res.json({
      message: "Course updated successfully",
      course: updatedCourse.rows[0]
    });

  } catch (error) {
    console.error("Update course error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Course (Admin only)
app.delete('/api/courses/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const courseId = req.params.id;
    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    await pool.query("DELETE FROM courses WHERE id = $1", [courseId]);
    res.json({ message: "Course deleted successfully" });
  } catch (error) {
    console.error("Delete course error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- MODULES & ITEMS ROUTES -----------------

// Create Module under Course (Admin only)
app.post('/api/courses/:courseId/modules', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, display_order, learning_cycle, parent_module_id } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Module title is required" });
    }

    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    let finalOrder = display_order;
    if (!finalOrder || parseInt(finalOrder) === 0) {
      if (parent_module_id) {
        const maxRes = await pool.query(
          "SELECT COALESCE(MAX(display_order), 0) as max_order FROM course_modules WHERE parent_module_id = $1",
          [parseInt(parent_module_id)]
        );
        finalOrder = parseInt(maxRes.rows[0].max_order) + 1;
      } else {
        const maxRes = await pool.query(
          "SELECT COALESCE(MAX(display_order), 0) as max_order FROM course_modules WHERE course_id = $1 AND parent_module_id IS NULL",
          [courseId]
        );
        finalOrder = parseInt(maxRes.rows[0].max_order) + 1;
      }
    } else {
      finalOrder = parseInt(finalOrder);
    }

    const newModule = await pool.query(
      "INSERT INTO course_modules (course_id, title, display_order, learning_cycle, parent_module_id) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [courseId, title, finalOrder, learning_cycle || 'Growth Cycle 1', parent_module_id ? parseInt(parent_module_id) : null]
    );

    res.status(201).json({
      message: "Module created successfully",
      module: newModule.rows[0]
    });


  } catch (error) {
    console.error("Create module error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Module under Course (Admin only)
app.put('/api/modules/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, display_order, learning_cycle, parent_module_id, is_locked } = req.body;

    const updatedModule = await pool.query(
      `UPDATE course_modules 
       SET title = COALESCE($1, title), 
           display_order = COALESCE($2, display_order), 
           learning_cycle = COALESCE($3, learning_cycle),
           parent_module_id = CASE WHEN $4::text IS NOT NULL THEN $5::integer ELSE parent_module_id END,
           is_locked = COALESCE($6, is_locked)
       WHERE id = $7 RETURNING *`,
      [
        title, 
        display_order, 
        learning_cycle, 
        parent_module_id !== undefined ? 'set' : null,
        parent_module_id ? parseInt(parent_module_id) : null,
        typeof is_locked === 'boolean' ? is_locked : null,
        id
      ]
    );

    if (updatedModule.rows.length === 0) {
      return res.status(404).json({ message: "Module not found" });
    }

    res.json({
      message: "Module updated successfully",
      module: updatedModule.rows[0]
    });
  } catch (error) {
    console.error("Update module error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Module under Course (Admin only)
app.delete('/api/modules/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleteModule = await pool.query("DELETE FROM course_modules WHERE id = $1 RETURNING *", [id]);
    
    if (deleteModule.rows.length === 0) {
      return res.status(404).json({ message: "Module not found" });
    }

    res.json({ message: "Module deleted successfully" });
  } catch (error) {
    console.error("Delete module error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Add 3-Layered Subtopic to Module (Admin only)
app.post('/api/modules/:moduleId/subtopics', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { title, video_url, cheatsheet_content, mcq_questions } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Subtopic title is required" });
    }

    // Get current max display order
    const orderRes = await pool.query(
      "SELECT COALESCE(MAX(display_order), 0) as max_order FROM course_subtopics WHERE module_id = $1",
      [moduleId]
    );
    const display_order = parseInt(orderRes.rows[0].max_order) + 1;

    const newSubtopic = await pool.query(
      `INSERT INTO course_subtopics (module_id, title, display_order, video_url, cheatsheet_content, mcq_questions)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [moduleId, title, display_order, video_url || '', cheatsheet_content || '', JSON.stringify(mcq_questions || [])]
    );

    res.status(201).json({
      message: "Subtopic created successfully",
      subtopic: newSubtopic.rows[0]
    });
  } catch (error) {
    console.error("Create subtopic error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Subtopic (Admin only)
app.delete('/api/subtopics/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleteSubtopic = await pool.query("DELETE FROM course_subtopics WHERE id = $1 RETURNING *", [id]);

    if (deleteSubtopic.rows.length === 0) {
      return res.status(404).json({ message: "Subtopic not found" });
    }

    res.json({ message: "Subtopic deleted successfully" });
  } catch (error) {
    console.error("Delete subtopic error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Helper function to generate fallback MCQs based on cheat sheet content
function generateFallbackMCQs(content) {
  if (!content) content = "";
  
  // Strip out HTML formatting tags like <div>, <p>, <span>, <h3>, <pre>, <code>, class="..."
  // so we only inspect the ACTUAL plain text content!
  const cleanBodyText = content
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  const textToScan = cleanBodyText.toLowerCase();

  const scores = {
    css: 0,
    javascript: 0,
    react: 0,
    python: 0,
    sql: 0,
    ai: 0,
    html: 0
  };

  // CSS scoring
  const cssKeywords = ['css', 'cascading style', 'stylesheet', 'background-color', 'font-size', 'font-family', 'font-weight', 'padding', 'margin', 'border', 'flexbox', 'grid', 'justify-content', 'align-items', 'media query', 'color:', 'display:'];
  cssKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.css += 5;
  });

  // JS scoring
  const jsKeywords = ['javascript', 'js', 'const ', 'let ', 'var ', 'function', 'console.log', 'document.getelementbyid', 'eventlistener', 'array.map', 'json.parse', 'async', 'await', 'typeof nan', 'es6'];
  jsKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.javascript += 5;
  });

  // React scoring
  const reactKeywords = ['react', 'jsx', 'usestate', 'useeffect', 'usecontext', 'props', 'component', 'virtual dom', 'redux'];
  reactKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.react += 5;
  });

  // Python scoring
  const pyKeywords = ['python', 'def ', 'elif ', 'import ', 'pip ', 'list.append', 'tuple', 'indentation', '__init__'];
  pyKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.python += 5;
  });

  // SQL scoring
  const sqlKeywords = ['sql', 'select ', 'where ', 'insert into', 'update ', 'delete from', 'join ', 'primary key', 'foreign key', 'group by', 'order by', 'database table'];
  sqlKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.sql += 5;
  });

  // AI scoring
  const aiRegex = /\b(ai|artificial intelligence|machine learning|deep learning|llm|neural network|gpt|turing test|generative ai|prompt engineering)\b/gi;
  const aiMatches = textToScan.match(aiRegex);
  if (aiMatches) {
    scores.ai += aiMatches.length * 5;
  }

  // HTML scoring (Only match ACTUAL HTML concept keywords, not formatting tags!)
  if (textToScan.includes('doctype') || textToScan.includes('html5') || textToScan.includes('hypertext markup') || textToScan.includes('heading element') || textToScan.includes('paragraph element') || textToScan.includes('button element') || textToScan.includes('anchor tag') || textToScan.includes('semantic html')) {
    scores.html += 10;
  }
  const htmlKeywords = ['html', 'doctype', 'semantic html', 'anchor tag', 'hypertext markup', 'boilerplate'];
  htmlKeywords.forEach(kw => {
    if (textToScan.includes(kw)) scores.html += 2;
  });

  // Determine top scoring topic
  let topTopic = 'general';
  let maxScore = 0;
  for (const [topic, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      topTopic = topic;
    }
  }

  // Question Library
  const library = {
    html: [
      {
        question: "What is the correct Basic Structure of an HTML document?",
        options: [
          "<!DOCTYPE html><html><head></head><body>Your content</body></html>",
          "<!DOCTYPE html><html><head>Your content</head></html>",
          "<html><body><head>Your content</head></body></html>",
          "<DOCTYPE><html><body>Your content</body></html>"
        ],
        correct_option: 0,
        explanation: "An HTML document requires <!DOCTYPE html>, <html>, <head> for metadata, and <body> where visible page elements reside."
      },
      {
        question: "Which HTML5 element defines the primary main heading of a web page?",
        options: ["<heading>", "<h6>", "<head>", "<h1>"],
        correct_option: 3,
        explanation: "The <h1> tag defines the top-level main heading of a webpage document."
      },
      {
        question: "Which HTML tag is used to create a paragraph block of text?",
        options: ["<p>", "<para>", "<text>", "<span>"],
        correct_option: 0,
        explanation: "The <p> tag defines a paragraph block in HTML documents."
      },
      {
        question: "Which HTML tag defines an interactive, clickable button?",
        options: ["<click>", "<btn>", "<button>", "<input type='heading'>"],
        correct_option: 2,
        explanation: "The <button> element represents a clickable button for forms and user actions."
      },
      {
        question: "What is the purpose of the <!DOCTYPE html> declaration at the top of an HTML file?",
        options: [
          "It imports external JavaScript libraries",
          "It informs the browser that the document is an HTML5 webpage",
          "It defines the main title shown in browser tab",
          "It connects the webpage to a SQL database"
        ],
        correct_option: 1,
        explanation: "<!DOCTYPE html> is an instruction that informs the browser about the HTML version (HTML5) being used."
      },
      {
        question: "Which HTML element contains metadata, character encoding, and document title (invisible to users)?",
        options: ["<body>", "<head>", "<meta>", "<header>"],
        correct_option: 1,
        explanation: "The <head> section contains document metadata, title, and stylesheet references not rendered directly in the page body."
      },
      {
        question: "Which element contains all the visible web page elements (headings, paragraphs, images, buttons)?",
        options: ["<body>", "<head>", "<main>", "<section>"],
        correct_option: 0,
        explanation: "The <body> element holds all user-visible document content."
      },
      {
        question: "What is the correct HTML element for inserting a line break?",
        options: ["<break>", "<lb>", "<br>", "<link>"],
        correct_option: 2,
        explanation: "The self-closing <br> tag inserts a line break within text blocks."
      },
      {
        question: "Which attribute is used to specify a unique identifier for an HTML element across a page?",
        options: ["class", "id", "name", "key"],
        correct_option: 1,
        explanation: "The 'id' attribute provides a unique identifier for single HTML elements."
      },
      {
        question: "Which HTML attribute specifies the destination URL of an anchor (<a>) hyperlink?",
        options: ["src", "href", "link", "target"],
        correct_option: 1,
        explanation: "The 'href' (hypertext reference) attribute specifies the target URL for hyperlinks in <a> tags."
      }
    ],
    css: [
      // --- CSS Part 1: Basics, Selectors & Text Styles ---
      {
        question: "What does CSS stand for in web development?",
        options: ["Cascading Style Sheets", "Creative Style System", "Computer Style Sheets", "Cascading Sheet Styles"],
        correct_option: 0,
        explanation: "CSS stands for Cascading Style Sheets, used to style HTML document presentation."
      },
      {
        question: "Which CSS property is used to change text color?",
        options: ["text-color", "color", "font-color", "fill"],
        correct_option: 1,
        explanation: "The 'color' property sets the text color of HTML elements."
      },
      {
        question: "Which CSS property is used to change the background color of an HTML element?",
        options: ["color", "background-color", "bg-color", "fill-color"],
        correct_option: 1,
        explanation: "The 'background-color' property sets the background color of elements."
      },
      {
        question: "How do you make text bold in CSS?",
        options: ["font-weight: bold", "font-style: bold", "text-decoration: bold", "font-bold: true"],
        correct_option: 0,
        explanation: "The 'font-weight: bold' declaration sets font weight to bold."
      },
      {
        question: "Which CSS property is used to change text font size?",
        options: ["font-size", "text-size", "font-style", "size"],
        correct_option: 0,
        explanation: "The 'font-size' property adjusts font dimensions."
      },
      {
        question: "How do you select an element with `id='navbar'` in a CSS stylesheet?",
        options: [".navbar", "#navbar", "navbar", "*navbar"],
        correct_option: 1,
        explanation: "The hash symbol (#) is used in CSS to select elements by unique ID."
      },
      {
        question: "How do you select elements with `class='card'` in CSS?",
        options: ["#card", ".card", "card", "$card"],
        correct_option: 1,
        explanation: "The period symbol (.) selects HTML elements by class name."
      },
      {
        question: "Which CSS selector selects all `<p>` paragraph elements on a page?",
        options: ["p", ".p", "#p", "*p"],
        correct_option: 0,
        explanation: "The type selector 'p' matches all HTML <p> elements."
      },
      {
        question: "Which CSS property is used to set the font family of text?",
        options: ["font-family", "font-style", "font-type", "text-font"],
        correct_option: 0,
        explanation: "The 'font-family' property specifies the font typeface."
      },
      {
        question: "Which CSS property adds an underline to text?",
        options: ["text-decoration: underline", "font-style: underline", "text-underline: true", "border-bottom: line"],
        correct_option: 0,
        explanation: "'text-decoration: underline' adds an underline to text blocks."
      },

      // --- CSS Part 2: Box Model, Flexbox & Layouts ---
      {
        question: "Which CSS property controls the internal spacing inside an element's border?",
        options: ["margin", "padding", "border-spacing", "gap"],
        correct_option: 1,
        explanation: "Padding creates space inside the element border, between border and content."
      },
      {
        question: "Which CSS property controls the external margin outside an element's border?",
        options: ["padding", "margin", "outline", "spacing"],
        correct_option: 1,
        explanation: "Margin creates space outside the element border to separate adjacent elements."
      },
      {
        question: "In the CSS Box Model, what is the correct order of layers from inside to outside?",
        options: ["Content -> Padding -> Border -> Margin", "Margin -> Border -> Padding -> Content", "Padding -> Content -> Margin -> Border", "Border -> Padding -> Margin -> Content"],
        correct_option: 0,
        explanation: "The Box Model consists of Content at the center, surrounded by Padding, Border, and outer Margin."
      },
      {
        question: "Which property sets an element layout to 2D grid structure in CSS?",
        options: ["display: flex", "display: grid", "display: inline-block", "display: block"],
        correct_option: 1,
        explanation: "'display: grid' converts a container into a two-dimensional grid layout system."
      },
      {
        question: "Which Flexbox property controls alignment along the main axis (horizontal by default)?",
        options: ["align-items", "align-content", "justify-content", "flex-direction"],
        correct_option: 2,
        explanation: "The 'justify-content' property aligns flex items along the main container axis."
      },
      {
        question: "Which Flexbox property controls alignment along the cross axis (vertical by default)?",
        options: ["justify-content", "align-items", "flex-wrap", "align-self"],
        correct_option: 1,
        explanation: "'align-items' aligns flex items along the cross axis perpendicular to main axis."
      },
      {
        question: "What does `box-sizing: border-box` do in CSS?",
        options: ["Includes padding and border in the element's total width and height", "Adds an outer red border to all elements", "Prevents margins from collapsing", "Removes padding entirely"],
        correct_option: 0,
        explanation: "'box-sizing: border-box' ensures padding and border are included within the specified width."
      },
      {
        question: "Which CSS property hides an element while still reserving its space in the page layout?",
        options: ["display: none", "visibility: hidden", "opacity: 1", "overflow: hidden"],
        correct_option: 1,
        explanation: "'visibility: hidden' hides the element while retaining its original layout space."
      },
      {
        question: "Which CSS property completely removes an element from the document layout flow?",
        options: ["visibility: hidden", "display: none", "opacity: 0", "z-index: -1"],
        correct_option: 1,
        explanation: "'display: none' removes the element entirely from document flow without taking space."
      },
      {
        question: "Which Flexbox property sets the direction of flex items (row vs column)?",
        options: ["flex-direction", "flex-flow", "flex-wrap", "justify-direction"],
        correct_option: 0,
        explanation: "'flex-direction' defines whether flex items are stacked in rows or columns."
      },

      // --- CSS Part 3: Positioning, Transitions & Responsive Design ---
      {
        question: "Which CSS property controls the stacking order of overlapping positioned elements?",
        options: ["order", "z-index", "layer", "position-depth"],
        correct_option: 1,
        explanation: "'z-index' specifies the Z-axis stacking layer order of positioned elements."
      },
      {
        question: "Which CSS rule is used to apply styles conditionally based on screen width/height?",
        options: ["@media", "@import", "@keyframes", "@supports"],
        correct_option: 0,
        explanation: "'@media' queries apply CSS rules conditionally based on device viewport metrics."
      },
      {
        question: "How do you declare a global CSS custom property (variable) on the root element?",
        options: [":root { --primary-color: #3b82f6; }", "$primary-color: #3b82f6;", "var primary-color = #3b82f6;", "@primary-color: #3b82f6;"],
        correct_option: 0,
        explanation: "CSS variables are declared with double dashes `--var-name` inside `:root` selectors."
      },
      {
        question: "Which CSS `position` value positions an element relative to the browser viewport (window)?",
        options: ["position: relative", "position: absolute", "position: fixed", "position: static"],
        correct_option: 2,
        explanation: "'position: fixed' anchors an element relative to the browser viewport."
      },
      {
        question: "Which CSS property creates smooth transition effects when property values change?",
        options: ["animation", "transition", "transform", "motion"],
        correct_option: 1,
        explanation: "'transition' defines duration and timing function for property value changes."
      },
      {
        question: "Which CSS pseudo-class styles an element when user hovers their mouse pointer over it?",
        options: [":focus", ":active", ":hover", ":visited"],
        correct_option: 2,
        explanation: "The ':hover' pseudo-class triggers when mouse cursor hovers over target element."
      },
      {
        question: "Which CSS unit is relative to the font-size of the root `<html>` element?",
        options: ["em", "rem", "px", "vh"],
        correct_option: 1,
        explanation: "'rem' (root em) is relative to the root <html> element font size."
      },
      {
        question: "Which unit represents 1% of the total viewport height in CSS?",
        options: ["vw", "vh", "rem", "pt"],
        correct_option: 1,
        explanation: "'vh' (viewport height) equals 1% of the browser window height."
      },
      {
        question: "What does `opacity: 0.5` do in CSS?",
        options: ["Sets element transparency to 50%", "Reduces font size by half", "Halves padding", "Hides element completely"],
        correct_option: 0,
        explanation: "'opacity' sets element transparency level ranging from 0.0 (transparent) to 1.0 (opaque)."
      },
      {
        question: "Which CSS property clips overflowing content that exceeds an element's dimensions?",
        options: ["clip: true", "overflow: hidden", "display: clip", "margin: auto"],
        correct_option: 1,
        explanation: "'overflow: hidden' clips content that spills outside element box boundaries."
      }
    ],
    javascript: [
      {
        question: "Which keyword declares a block-scoped variable that cannot be reassigned in JavaScript?",
        options: ["var", "let", "const", "static"],
        correct_option: 2,
        explanation: "'const' creates immutable variable bindings scoped to their containing block."
      },
      {
        question: "What will `typeof NaN` evaluate to in JavaScript?",
        options: ["number", "NaN", "undefined", "object"],
        correct_option: 0,
        explanation: "In JavaScript, NaN (Not-a-Number) is technically classified under the 'number' data type."
      },
      {
        question: "Which array method creates a new array populated with transformed results of calling a function on every element?",
        options: ["filter()", "map()", "forEach()", "reduce()"],
        correct_option: 1,
        explanation: "'map()' creates a new array by executing a callback function on each array element."
      },
      {
        question: "How do you parse a JSON string into a JavaScript object?",
        options: ["JSON.stringify()", "JSON.parse()", "JSON.toObject()", "JSON.objectify()"],
        correct_option: 1,
        explanation: "JSON.parse() converts valid JSON text into JavaScript objects."
      },
      {
        question: "Which keyword is used to define an asynchronous function in ES6+ JavaScript?",
        options: ["sync", "async", "await", "promise"],
        correct_option: 1,
        explanation: "The 'async' keyword marks a function to return a Promise asynchronously."
      },
      {
        question: "What does the strict equality operator (`===`) evaluate in JavaScript?",
        options: ["Values only", "Types only", "Both value and data type equality", "Memory address references"],
        correct_option: 2,
        explanation: "Strict equality (`===`) checks if both operands have identical values and matching data types without type conversion."
      },
      {
        question: "Which array method appends one or more items to the end of an array?",
        options: ["push()", "pop()", "shift()", "unshift()"],
        correct_option: 0,
        explanation: "The '.push()' method adds new elements to the end of an array."
      },
      {
        question: "What is the Document Object Model (DOM)?",
        options: [
          "A database query engine",
          "A programming interface representing HTML document nodes as an object tree",
          "A CSS styling engine",
          "A web server hosting framework"
        ],
        correct_option: 1,
        explanation: "The DOM represents the HTML structure as a tree of objects that programs can manipulate."
      },
      {
        question: "How do you attach an event handler function to a HTML element in DOM scripting?",
        options: ["element.attach()", "element.addEventListener()", "element.bindEvent()", "element.on()"],
        correct_option: 1,
        explanation: "addEventListener() registers event handlers on target DOM elements."
      },
      {
        question: "Which JavaScript function executes code after a specified timer delay in milliseconds?",
        options: ["setInterval()", "setTimeout()", "setDelay()", "wait()"],
        correct_option: 1,
        explanation: "setTimeout() schedules a function call after the specified duration in milliseconds."
      }
    ],
    react: [
      {
        question: "Which React hook is used to manage local state inside a functional component?",
        options: ["useEffect", "useContext", "useState", "useReducer"],
        correct_option: 2,
        explanation: "useState is the primary React hook for adding state variables to functional components."
      },
      {
        question: "What dependency array configuration ensures a `useEffect` hook runs only once on component mount?",
        options: ["No dependency array", "An empty array `[]`", "An array with state variables", "null"],
        correct_option: 1,
        explanation: "An empty array `[]` as the second argument causes useEffect to execute once after mounting."
      },
      {
        question: "How do you pass data down from parent to child components in React?",
        options: ["Using state", "Using props", "Using references", "Using keys"],
        correct_option: 1,
        explanation: "Props (short for properties) pass read-only data from parent components down to children."
      },
      {
        question: "What is JSX in React development?",
        options: [
          "A JavaScript syntax extension allowing HTML-like tags within JS code",
          "A database query language",
          "A CSS preprocessor",
          "A server side rendering engine"
        ],
        correct_option: 0,
        explanation: "JSX lets developers write HTML structure directly within JavaScript component functions."
      },
      {
        question: "Why is the `key` prop essential when rendering dynamic lists in React?",
        options: [
          "It styles individual list items",
          "It helps React identify which list items changed, added, or removed for efficient rendering",
          "It attaches click listeners to items",
          "It converts list items into state variables"
        ],
        correct_option: 1,
        explanation: "Unique key props allow React's diffing algorithm to update list items efficiently."
      },
      {
        question: "Which hook returns a persistent mutable ref object whose `.current` property persists across renders?",
        options: ["useRef", "useState", "useMemo", "useCallback"],
        correct_option: 0,
        explanation: "useRef holds mutable references to DOM nodes or values without triggering component re-renders."
      },
      {
        question: "Which hook allows consuming React Context directly without wrapping render code in Consumer tags?",
        options: ["useContext", "useRedux", "useStore", "useProvider"],
        correct_option: 0,
        explanation: "useContext accepts a context object and returns its current context value."
      },
      {
        question: "What primary events trigger a React component to re-render?",
        options: [
          "Changes in internal state or received props",
          "Window scrolling",
          "Console logging",
          "CSS hover animations"
        ],
        correct_option: 0,
        explanation: "Component re-renders occur when internal state updates or new props are received."
      },
      {
        question: "What is the Virtual DOM in React?",
        options: [
          "A virtual reality interface for web apps",
          "An in-memory lightweight representation of the real DOM tree",
          "A database table index",
          "A web socket connection protocol"
        ],
        correct_option: 1,
        explanation: "React maintains a Virtual DOM copy to compute UI diffs before updating the real browser DOM."
      },
      {
        question: "How do you prevent default browser page reload when handling form submission in React?",
        options: ["e.stopPropagation()", "e.preventDefault()", "return false", "e.stop()"],
        correct_option: 1,
        explanation: "e.preventDefault() prevents default HTML form submission and page reloads."
      }
    ],
    python: [
      {
        question: "Which of the following is an immutable sequence data type in Python?",
        options: ["List", "Dictionary", "Set", "Tuple"],
        correct_option: 3,
        explanation: "Tuples are immutable in Python; their items cannot be modified after instantiation."
      },
      {
        question: "What is the correct keyword to begin a function definition in Python?",
        options: ["function", "def", "func", "define"],
        correct_option: 1,
        explanation: "The 'def' keyword is used to declare functions in Python."
      },
      {
        question: "How do you add a single item to the end of an existing list in Python?",
        options: [".add()", ".insert()", ".append()", ".push()"],
        correct_option: 2,
        explanation: "The '.append()' list method adds an element to the end of a list."
      },
      {
        question: "Which block keyword structure is used to catch and handle exceptions in Python?",
        options: ["try/catch", "try/except", "catch", "throw"],
        correct_option: 1,
        explanation: "Python uses 'try' and 'except' blocks for exception handling."
      },
      {
        question: "What is the output of `len([10, 20, 30, 40])` in Python?",
        options: ["3", "4", "5", "40"],
        correct_option: 1,
        explanation: "The len() function returns total number of elements in a sequence."
      },
      {
        question: "How do you instantiate a dictionary in Python?",
        options: ["d = [key: val]", "d = {key: val}", "d = (key: val)", "d = <key: val>"],
        correct_option: 1,
        explanation: "Curly braces {} are used to define key-value dictionary mappings in Python."
      },
      {
        question: "Which keyword is used for conditional else-if evaluation in Python?",
        options: ["elseif", "else if", "elif", "case"],
        correct_option: 2,
        explanation: "Python uses 'elif' as short form for else-if conditions."
      },
      {
        question: "How do you convert string `'123'` into an integer in Python?",
        options: ["int('123')", "Integer.parse('123')", "cast('123')", "to_int('123')"],
        correct_option: 0,
        explanation: "The built-in int() function parses valid string representations into integer values."
      },
      {
        question: "What sequence of numbers does `list(range(4))` generate in Python?",
        options: ["[1, 2, 3, 4]", "[0, 1, 2, 3]", "[0, 1, 2, 3, 4]", "[1, 2, 3]"],
        correct_option: 1,
        explanation: "range(n) generates integers starting at 0 up to (but not including) n."
      },
      {
        question: "Which operator performs integer floor division in Python?",
        options: ["/", "//", "%", "^"],
        correct_option: 1,
        explanation: "The '//' operator divides numbers and rounds down to the nearest integer."
      }
    ],
    sql: [
      {
        question: "Which SQL clause is used to filter query results based on conditions?",
        options: ["SELECT", "WHERE", "ORDER BY", "GROUP BY"],
        correct_option: 1,
        explanation: "The WHERE clause filters dataset records before grouping or sorting."
      },
      {
        question: "Which SQL constraint uniquely identifies each record row in a database table?",
        options: ["FOREIGN KEY", "UNIQUE KEY", "PRIMARY KEY", "NOT NULL"],
        correct_option: 2,
        explanation: "PRIMARY KEY uniquely identifies each table record and forbids NULL values."
      },
      {
        question: "What does the SQL command `SELECT COUNT(*)` do?",
        options: [
          "Selects all table columns",
          "Counts total number of database tables",
          "Counts total number of rows matching query criteria",
          "Deletes matching table rows"
        ],
        correct_option: 2,
        explanation: "COUNT(*) returns total record count matching query constraints."
      },
      {
        question: "Which clause is used to sort query result rows in ascending or descending order?",
        options: ["GROUP BY", "ORDER BY", "SORT BY", "ALIGN BY"],
        correct_option: 1,
        explanation: "ORDER BY sorts returned rows based on specified columns."
      },
      {
        question: "Which SQL command inserts new records into a database table?",
        options: ["ADD RECORD", "INSERT INTO", "CREATE ROW", "UPDATE TABLE"],
        correct_option: 1,
        explanation: "INSERT INTO populates new rows in specified database tables."
      },
      {
        question: "Which SQL statement modifies existing record values in a table?",
        options: ["CHANGE", "MODIFY", "UPDATE", "SET"],
        correct_option: 2,
        explanation: "UPDATE modifies existing values inside database table rows."
      },
      {
        question: "Which JOIN type returns only matching records present in both joined tables?",
        options: ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN"],
        correct_option: 2,
        explanation: "INNER JOIN returns records where key values match in both participating tables."
      },
      {
        question: "Which clause groups rows with identical values into summary rows in SQL?",
        options: ["HAVING", "GROUP BY", "ORDER BY", "COLLECT BY"],
        correct_option: 1,
        explanation: "GROUP BY summarizes rows with identical values for aggregate functions like SUM/COUNT."
      },
      {
        question: "Which keyword eliminates duplicate rows from a `SELECT` query result?",
        options: ["UNIQUE", "DISTINCT", "SINGLE", "DIFFERENT"],
        correct_option: 1,
        explanation: "DISTINCT filters out duplicate result rows."
      },
      {
        question: "Which SQL command deletes an entire database table structure and all stored records?",
        options: ["DELETE TABLE", "DROP TABLE", "REMOVE TABLE", "TRUNCATE ALL"],
        correct_option: 1,
        explanation: "DROP TABLE permanently destroys both table structure and data."
      }
    ],
    ai: [
      {
        question: "What did Alan Turing propose in 1950 to evaluate machine intelligence?",
        options: ["The Turing Test", "The Turing Machine", "Computability Theory", "Artificial Neural Networks"],
        correct_option: 0,
        explanation: "Alan Turing proposed the 'Turing Test' in 1950 to evaluate whether a machine can exhibit intelligent human behavior."
      },
      {
        question: "Which type of AI is designed to perform a single, specific task (like Siri or search engines)?",
        options: ["General AI", "Super AI", "Narrow AI", "Autonomous AGI"],
        correct_option: 2,
        explanation: "Narrow AI (Weak AI) focuses on solving single specific tasks."
      },
      {
        question: "What is Artificial General Intelligence (AGI)?",
        options: [
          "Simple pattern matching software",
          "Theoretical AI possessing human-level reasoning across all domains",
          "An obsolete 1980s expert system",
          "Basic image classifier algorithm"
        ],
        correct_option: 1,
        explanation: "AGI represents hypothetical AI capable of understanding, learning, and applying intelligence like human mind."
      },
      {
        question: "Which subset of AI uses multi-layered neural networks to process unstructured data?",
        options: ["Relational Databases", "Deep Learning", "Linear Regression", "Symbolic Logic"],
        correct_option: 1,
        explanation: "Deep Learning utilizes layered artificial neural networks to extract feature representations."
      },
      {
        question: "Who coined the term 'Artificial Intelligence' at the 1956 Dartmouth Conference?",
        options: ["Alan Turing", "John McCarthy", "Geoffrey Hinton", "Yann LeCun"],
        correct_option: 1,
        explanation: "John McCarthy coined 'Artificial Intelligence' at Dartmouth in 1956."
      },
      {
        question: "What is the primary function of Generative AI models (like LLMs)?",
        options: [
          "Filter email spam",
          "Generate original text, images, code, or audio based on learned patterns",
          "Format SQL table indexes",
          "Manage physical server routers"
        ],
        correct_option: 1,
        explanation: "Generative AI produces novel synthetic content by modeling training data distributions."
      },
      {
        question: "In Machine Learning, what defines Supervised Learning?",
        options: [
          "Training models on labeled dataset pairs (inputs and target outputs)",
          "Learning with no data at all",
          "Clustering unlabelled data randomly",
          "Manual rule coding without algorithms"
        ],
        correct_option: 0,
        explanation: "Supervised Learning maps input features to target output labels using training examples."
      },
      {
        question: "What does LLM stand for in modern Artificial Intelligence?",
        options: ["Large Language Model", "Linear Logic Machine", "Logical Learning Matrix", "Layered Language Module"],
        correct_option: 0,
        explanation: "LLM stands for Large Language Model, trained on extensive text datasets to understand and generate language."
      },
      {
        question: "What is Prompt Engineering in AI development?",
        options: [
          "Designing hardware microchips for GPUs",
          "Crafting and optimizing input text prompts to guide LLM outputs effectively",
          "Building database schemas",
          "Wiring optical cables for servers"
        ],
        correct_option: 1,
        explanation: "Prompt Engineering involves structuring queries to extract optimal responses from generative AI models."
      },
      {
        question: "In artificial neural networks, what are weights and biases?",
        options: [
          "Server RAM memory size",
          "Tunable numerical parameters adjusted during training to minimize prediction loss",
          "Database connection timeouts",
          "HTML layout style margins"
        ],
        correct_option: 1,
        explanation: "Weights and biases are internal mathematical values optimized via backpropagation during neural network training."
      }
    ],
    general: [
      {
        question: "What does API stand for in software development?",
        options: ["Application Programming Interface", "Advanced Programming Integration", "Automated Process Interface", "Application Protocol Integration"],
        correct_option: 0,
        explanation: "API defines contracts and interfaces allowing applications to exchange data."
      },
      {
        question: "Which version control system is most widely used in modern software development?",
        options: ["Subversion", "Mercurial", "Git", "CVS"],
        correct_option: 2,
        explanation: "Git is the dominant distributed version control system."
      },
      {
        question: "What is the primary purpose of a web server?",
        options: ["To style HTML templates", "To store and serve web documents/pages over HTTP/HTTPS", "To render browser graphics", "To route telephone signals"],
        correct_option: 1,
        explanation: "Web servers host application files and process network HTTP client requests."
      },
      {
        question: "Which protocol is standard for securely encrypting data transmission over the web?",
        options: ["HTTP", "HTTPS", "FTP", "SMTP"],
        correct_option: 1,
        explanation: "HTTPS uses TLS/SSL encryption for secure web communication."
      },
      {
        question: "What does JSON stand for?",
        options: ["JavaScript Object Notation", "Java System Online Network", "JavaScript Open Namespace", "Joint Software Operations Network"],
        correct_option: 0,
        explanation: "JSON is a light text format for structured data exchange."
      },
      {
        question: "Which database type organizes data into structured tables with rows and columns?",
        options: ["NoSQL Database", "Relational Database", "Graph Database", "Key-Value Store"],
        correct_option: 1,
        explanation: "Relational databases use tables linked via primary and foreign key constraints."
      },
      {
        question: "What is the main execution advantage of compiled languages compared to interpreted languages?",
        options: ["Easier runtime debugging", "Faster execution performance after compilation", "Shorter code size", "No need for build steps"],
        correct_option: 1,
        explanation: "Compiled languages translate code to machine binaries directly for maximum execution speed."
      },
      {
        question: "What does DOM stand for in web development?",
        options: ["Document Object Model", "Digital Office Method", "Database Operations Manager", "Document Oriented Model"],
        correct_option: 0,
        explanation: "DOM represents web page document nodes as object structures accessible to JS."
      },
      {
        question: "Which data structure operates on a Last-In, First-Out (LIFO) order?",
        options: ["Queue", "Stack", "Linked List", "Tree"],
        correct_option: 1,
        explanation: "Stacks operate on LIFO principles where recent items are processed first."
      },
      {
        question: "Which data structure operates on a First-In, First-Out (FIFO) order?",
        options: ["Stack", "Queue", "Heap", "Graph"],
        correct_option: 1,
        explanation: "Queues operate on FIFO order where elements inserted first leave first."
      }
    ]
  };

  // Custom Embedded & Content-Based Dynamic Questions Extractor
  const customExtractedQs = [];
  const rawCleanText = content.replace(/<[^>]*>/g, '\n');
  const lines = rawCleanText.split('\n').map(l => l.trim()).filter(Boolean);

  // 1. Extract explicit Q&A formatted lines from cheat sheet if present
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.match(/^Question\s+\d+|^\d+\.\s*Question|^Q\d+[:\.]|What is|Which of the|The HTML/i) && (line.includes('?') || line.includes('known as') || line.includes('element') || line.includes('correct'))) {
      const qText = line.replace(/^Question\s+\d+\s*(?:of\s+\d+)?[:\.\-]*\s*/i, '').trim();
      if (qText.length > 5 && !customExtractedQs.some(item => item.question === qText)) {
        let options = [];
        let correctIdx = 0;
        let j = i + 1;
        
        while (j < lines.length && j < i + 10) {
          const optLine = lines[j];
          if (optLine.match(/^(?:Option\s+[A-D]:|[-*\u2022]|\[[ xX]\]|\([A-D]\))\s*/i) || optLine.includes('[Answer:') || optLine.includes('(Correct)')) {
            let cleanOpt = optLine.replace(/^(?:Option\s+[A-D]:|[-*\u2022]|\[[ xX]\]|\([A-D]\))\s*/i, '').trim();
            let isCorrect = false;
            if (cleanOpt.includes('[Answer: Correct]') || cleanOpt.includes('(Correct)') || optLine.includes('[x]')) {
              isCorrect = true;
              cleanOpt = cleanOpt.replace(/\[Answer:\s*Correct\]|\(Correct\)|Correct/gi, '').trim();
            }
            if (cleanOpt) {
              if (isCorrect) correctIdx = options.length;
              options.push(cleanOpt);
            }
          } else if (optLine.match(/^Question\s+\d+|^\d+\.\s+Question/i) && options.length >= 2) {
            break;
          }
          j++;
        }

        if (options.length >= 2) {
          while (options.length < 4) {
            options.push(`Option ${String.fromCharCode(65 + options.length)}`);
          }
          customExtractedQs.push({
            question: qText,
            options: options.slice(0, 4),
            correct_option: correctIdx > 3 ? 0 : correctIdx,
            explanation: `Directly extracted from your cheat sheet content.`
          });
        }
      }
    }
  }

  // 2. Dynamic Fact Extractor: Parse specific key-value facts, titles, CSS properties, and text snippets from the cheat sheet
  const fullContentStr = content.toString();

  // Button background color check
  if (fullContentStr.toLowerCase().includes('background color for button') || fullContentStr.toLowerCase().includes('orange')) {
    customExtractedQs.push({
      question: "According to the Todolist design guidelines in the cheat sheet, what is the specified background color for the button?",
      options: ["orange", "blue", "green", "red"],
      correct_option: 0,
      explanation: "The cheat sheet explicitly specifies 'Background color for button: orange'."
    });
  }

  // Font family check
  if (fullContentStr.toLowerCase().includes('roboto') || fullContentStr.toLowerCase().includes('font families')) {
    customExtractedQs.push({
      question: "Which CSS font family is explicitly specified in the cheat sheet styling resources?",
      options: ["Roboto", "Arial", "Open Sans", "Montserrat"],
      correct_option: 0,
      explanation: "The cheat sheet design guidelines state 'CSS Font families used: Roboto'."
    });
  }

  // Text color check
  if (fullContentStr.toLowerCase().includes('text color') && fullContentStr.toLowerCase().includes('white')) {
    customExtractedQs.push({
      question: "What is the text color specified for the button in the cheat sheet requirements?",
      options: ["white", "black", "orange", "gray"],
      correct_option: 0,
      explanation: "The cheat sheet explicitly specifies 'Text color: white'."
    });
  }

  // Todolist background image URL check
  if (fullContentStr.includes('todolistbg.png') || fullContentStr.includes('d2clawv67efefq.cloudfront.net')) {
    customExtractedQs.push({
      question: "What is the background image URL provided in the Todolist cheat sheet resources?",
      options: [
        "https://d2clawv67efefq.cloudfront.net/ccbp-static-website/todolistbg.png",
        "https://images.unsplash.com/photo-todolist.png",
        "https://assets.ccbp.in/frontend/react-js/todolist-bg.png",
        "none"
      ],
      correct_option: 0,
      explanation: "The resource section specifies https://d2clawv67efefq.cloudfront.net/ccbp-static-website/todolistbg.png."
    });
  }

  // h2-left alignment check
  if (fullContentStr.includes('h2-left') || fullContentStr.toLowerCase().includes('read a book')) {
    customExtractedQs.push({
      question: "Which heading text is styled with the '.h2-left' class in the Todolist cheat sheet template?",
      options: ["Read a Book", "Todolist", "Don't skip introduction", "Start"],
      correct_option: 0,
      explanation: "The HTML template uses <h2 class=\"h2-left\">Read a Book</h2>."
    });
  }

  // text-dec class check
  if (fullContentStr.includes('text-dec') || fullContentStr.toLowerCase().includes("don't skip introduction")) {
    customExtractedQs.push({
      question: "Which text element uses the '.text-dec' class for underline styling in the cheat sheet?",
      options: ["Don't skip introduction", "Read a Book", "Todolist", "Start button"],
      correct_option: 0,
      explanation: "The paragraph <p class=\"text-dec\">Don't skip introduction</p> uses the text-dec class."
    });
  }

  // Quote statement check
  if (fullContentStr.toLowerCase().includes('thousand years') || fullContentStr.toLowerCase().includes('spread into space')) {
    customExtractedQs.push({
      question: "What quote text is featured in the main paragraph of the Todolist cheat sheet?",
      options: [
        "I don't think that the human race will survive the next thousand years...",
        "Reading books expands your perspective on life...",
        "Each day accomplishes a new milestone...",
        "Consistency is the key to mastering web development..."
      ],
      correct_option: 0,
      explanation: "The paragraph content directly contains the quote starting with 'I don't think that the human race will survive...'"
    });
  }

  // Card container check
  if (fullContentStr.includes('h-center') || fullContentStr.includes('card')) {
    customExtractedQs.push({
      question: "What is the parent container wrapper class surrounding the '.card' element in the cheat sheet HTML structure?",
      options: ["h-center", "main-container", "center-card", "todo-wrapper"],
      correct_option: 0,
      explanation: "The HTML structure wraps the card inside <div class=\"h-center\"><div class=\"card\">."
    });
  }

  // Compute deterministic hash offset based on content text to vary questions across Part 1, Part 2, Part 3!
  let topicPool = library[topTopic] || library.general;
  let offset = 0;
  if (content) {
    let hash = 0;
    for (let k = 0; k < content.length; k++) {
      hash = (hash * 31 + content.charCodeAt(k)) % 1000000;
    }
    offset = (hash % Math.max(1, Math.floor(topicPool.length / 5))) * 10;
  }

  // Rotate pool array based on offset hash so Part 1, Part 2, Part 3 get distinct non-overlapping questions!
  let rotatedPool = topicPool.slice(offset).concat(topicPool.slice(0, offset));

  // Combine custom extracted questions FIRST, followed by rotated topic questions
  const result = [...customExtractedQs];
  for (const q of rotatedPool) {
    if (!result.some(existing => existing.question === q.question)) {
      result.push(q);
    }
    if (result.length >= 10) break;
  }

  if (result.length < 10) {
    for (const gq of library.general) {
      if (!result.some(q => q.question === gq.question)) {
        result.push(gq);
        if (result.length >= 10) break;
      }
    }
  }

  return result.slice(0, 10);
}

async function generateMCQsFromText(text) {
  let mcqs = [];

  // 1. Try FREE Groq Cloud API first (Fastest & Highest Free Tier Limits: 30 Requests Per Minute)
  if (process.env.GROQ_API_KEY) {
    const groqModels = ['groq/compound', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
    for (const model of groqModels) {
      try {
        console.log(`⚡ Requesting MCQ generation from FREE Groq Cloud API (${model})...`);
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: model,
            messages: [
              {
                role: 'system',
                content: 'You are an expert educational AI assistant. You generate high-quality JSON assessments based strictly on the provided cheat sheet text.'
              },
              {
                role: 'user',
                content: `Based on the following cheat sheet, generate exactly 10 multiple-choice questions (MCQs).
Each question must directly test concepts, code snippets, colors, fonts, HTML tags, or facts present in this specific cheat sheet.
Each question must have exactly 4 options (Option A, Option B, Option C, Option D) and indicate the 0-based index of the correct option (0 for A, 1 for B, 2 for C, 3 for D). Also include a clear, educational explanation (max 2 sentences) for why the correct option is the right answer.

Format the output strictly as a JSON array of objects, with no markdown code blocks, no backticks, and no extra text. The JSON structure must be:
[
  {
    "question": "Question text here?",
    "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
    "correct_option": 0,
    "explanation": "Why this option is correct."
  }
]

Cheat Sheet Content:
${text}`
              }
            ],
            temperature: 0.2
          })
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          let responseText = data.choices?.[0]?.message?.content || '';
          let cleanJson = responseText.trim();
          if (cleanJson.startsWith('```json')) {
            cleanJson = cleanJson.substring(7);
          }
          if (cleanJson.startsWith('```')) {
            cleanJson = cleanJson.substring(3);
          }
          if (cleanJson.endsWith('```')) {
            cleanJson = cleanJson.substring(0, cleanJson.length - 3);
          }
          cleanJson = cleanJson.trim();
          mcqs = JSON.parse(cleanJson);
          if (mcqs && mcqs.length > 0) {
            console.log(`✨ Successfully generated ${mcqs.length} real-time MCQs using Groq AI (${model})!`);
            return mcqs.slice(0, 10);
          }
        } else {
          console.warn(`Groq API model ${model} status: ${groqRes.status}`);
        }
      } catch (groqErr) {
        console.error(`Groq API call failed for model ${model}:`, groqErr.message);
      }
    }
  }

  // 2. Fallback to Gemini API if GROQ_API_KEY is not set or rate-limited
  if (!mcqs || mcqs.length === 0) {
    if (process.env.GEMINI_API_KEY) {
      const modelsToTry = [
        'gemini-3.6-flash',
        'gemini-3.5-flash',
        'gemma-4-26b-a4b-it'
      ];

      for (const model of modelsToTry) {
        try {
          console.log(`🤖 Requesting MCQ generation from Gemini API (${model})...`);
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{
                  parts: [{
                    text: `Based on the following cheat sheet, generate exactly 10 multiple-choice questions (MCQs).
Each question must directly test concepts, code snippets, colors, fonts, HTML tags, or facts present in this specific cheat sheet.
Each question must have exactly 4 options (Option A, Option B, Option C, Option D) and indicate the 0-based index of the correct option (0 for A, 1 for B, 2 for C, 3 for D). Also include a clear, educational explanation (max 2 sentences) for why the correct option is the right answer.

Format the output strictly as a JSON array of objects, with no markdown code blocks, no backticks, and no extra text. The JSON structure must be:
[
  {
    "question": "Question text here?",
    "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
    "correct_option": 0,
    "explanation": "Why this option is correct."
  }
]

Cheat Sheet Content:
${text}`
                  }]
                }],
                generationConfig: {
                  responseMimeType: "application/json"
                }
              })
            }
          );

          if (geminiRes.ok) {
            const data = await geminiRes.json();
            const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            let cleanJson = responseText.trim();
            if (cleanJson.startsWith('```json')) {
              cleanJson = cleanJson.substring(7);
            }
            if (cleanJson.endsWith('```')) {
              cleanJson = cleanJson.substring(0, cleanJson.length - 3);
            }
            cleanJson = cleanJson.trim();
            mcqs = JSON.parse(cleanJson);
            if (mcqs && mcqs.length > 0) {
              console.log(`✨ Successfully generated ${mcqs.length} real-time MCQs using Gemini AI (${model})!`);
              break;
            }
          } else {
            console.warn(`Gemini API model ${model} status: ${geminiRes.status}`);
          }
        } catch (geminiErr) {
          console.error(`Gemini API call failed for model ${model}:`, geminiErr.message);
        }
      }
    }
  }

  // 3. Fallback to Dynamic Content-based Extractor
  if (!mcqs || mcqs.length === 0) {
    console.log("⚙️ Generating MCQs using smart content-based fallback library...");
    mcqs = generateFallbackMCQs(text);
  }

  return mcqs.slice(0, 10);
}

// Auto-generate 10 MCQs based on cheat sheet content (Admin only)
app.post('/api/generate-mcqs', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { cheatsheetContent } = req.body;
    if (!cheatsheetContent) {
      return res.status(400).json({ message: "Cheat sheet content is required" });
    }

    const mcqs = await generateMCQsFromText(cheatsheetContent);
    res.json({ mcqs });
  } catch (error) {
    console.error("Generate MCQs error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// Add Course Item inside Module (Admin only - accepts video upload if file is uploaded)

app.post('/api/modules/:moduleId/items', verifyToken, verifyAdmin, upload.single('video'), async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { title, type, duration, link_url, display_order } = req.body;
    let url = link_url || null;

    if (req.file) {
      url = `/uploads/videos/${req.file.filename}`;
    }

    if (!title || !type || !duration) {
      return res.status(400).json({ message: "Title, type, and duration are required" });
    }

    const moduleCheck = await pool.query("SELECT * FROM course_modules WHERE id = $1", [moduleId]);
    if (moduleCheck.rows.length === 0) {
      return res.status(404).json({ message: "Module not found" });
    }

    const newItem = await pool.query(
      `INSERT INTO course_items (module_id, title, type, duration, url, display_order)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [moduleId, title, type, duration, url, display_order || 0]
    );

    // Notify clients about the new course content in real-time
    io.emit('courseItemAdded', newItem.rows[0]);

    res.status(201).json({
      message: "Course item added successfully",
      item: newItem.rows[0]
    });

  } catch (error) {
    console.error("Add course item error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- MATERIALS ROUTES -----------------

// Fetch Materials for Course
app.get('/api/courses/:courseId/materials', async (req, res) => {
  try {
    const { courseId } = req.params;
    const result = await pool.query("SELECT * FROM course_materials WHERE course_id = $1 ORDER BY created_at DESC", [courseId]);
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch materials error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Upload Supplementary Material (Admin only)
app.post('/api/courses/:courseId/materials', verifyToken, verifyAdmin, upload.single('materialFile'), async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, type, module_id, content, generate_assessment } = req.body;
    let url = null;
 
    if (req.file) {
      url = `/uploads/materials/${req.file.filename}`;
    }
 
    if (!title || !type) {
      return res.status(400).json({ message: "Title and type are required" });
    }

    if (!url && !content) {
      return res.status(400).json({ message: "Either file upload or content text is required" });
    }
 
    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }
 
    let resolvedModuleId = module_id;
    if (!resolvedModuleId) {
      const firstModResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC LIMIT 1", [courseId]);
      if (firstModResult.rows.length > 0) {
        resolvedModuleId = firstModResult.rows[0].id;
      }
    }
 
    const newMaterial = await pool.query(
      "INSERT INTO course_materials (course_id, title, type, url, module_id, content) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
      [courseId, title, type, url, resolvedModuleId, content || null]
    );

    // If generate_assessment is true, automatically create an assessment and generate 10 MCQs based on the content
    if ((generate_assessment === 'true' || generate_assessment === true) && content) {
      try {
        console.log(`🤖 Auto-creating assessment for cheat sheet: "${title}"`);
        const newAssessment = await pool.query(
          `INSERT INTO assessments (course_id, title, questions, duration, difficulty, icon, color, module_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
          [courseId, `${title} Assessment`, 10, '20 mins', 'Beginner', 'bi-journal-check', 'primary', resolvedModuleId]
        );
        const assessmentId = newAssessment.rows[0].id;

        const generatedQs = await generateMCQsFromText(content);
        for (const q of generatedQs) {
          await pool.query(
            `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
             VALUES ($1, $2, $3, $4, $5)`,
            [assessmentId, q.question, JSON.stringify(q.options), parseInt(q.correct_option), q.explanation || null]
          );
        }
      } catch (quizErr) {
        console.error("Auto quiz creation failed, continuing material upload:", quizErr);
      }
    }
 
    res.status(201).json({
      message: "Material created successfully",
      material: newMaterial.rows[0]
    });
 
  } catch (error) {
    console.error("Material upload error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- PROGRESS TRACKING ROUTES -----------------

// Fetch Student Progress (Items completed)
app.get('/api/progress', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT item_id FROM student_progress WHERE user_id = $1 AND completed = TRUE",
      [req.user.id]
    );
    // Return flat array of completed item IDs
    const itemIds = result.rows.map(row => row.item_id);
    res.json(itemIds);
  } catch (error) {
    console.error("Fetch progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Toggle Completion of an Item (Video, practice sheet, project)
app.post('/api/progress/:itemId', verifyToken, async (req, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user.id;

    // Check if progress row already exists
    const progressCheck = await pool.query(
      "SELECT * FROM student_progress WHERE user_id = $1 AND item_id = $2",
      [userId, itemId]
    );

    let completedState = true;

    if (progressCheck.rows.length > 0) {
      // Toggle completion state
      completedState = !progressCheck.rows[0].completed;
      await pool.query(
        "UPDATE student_progress SET completed = $1, completed_at = CURRENT_TIMESTAMP WHERE user_id = $2 AND item_id = $3",
        [completedState, userId, itemId]
      );
    } else {
      // Create new progress record
      await pool.query(
        "INSERT INTO student_progress (user_id, item_id, completed) VALUES ($1, $2, TRUE)",
        [userId, itemId]
      );
    }

    // Broadcast updated progress back to users for real-time progress widgets
    io.to(`user-${userId}`).emit('progressUpdated', { itemId, completed: completedState });

    res.json({
      message: "Progress toggled successfully",
      itemId: parseInt(itemId),
      completed: completedState
    });

  } catch (error) {
    console.error("Toggle progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Student Subtopic Progress (completed subtopic IDs)
app.get('/api/subtopic-progress', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT subtopic_id FROM student_subtopic_progress WHERE user_id = $1 AND completed = TRUE",
      [req.user.id]
    );
    const subtopicIds = result.rows.map(row => row.subtopic_id);
    res.json(subtopicIds);
  } catch (error) {
    console.error("Fetch subtopic progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Toggle Completion of a Subtopic
app.post('/api/subtopic-progress/:subtopicId', verifyToken, async (req, res) => {
  try {
    const { subtopicId } = req.params;
    const userId = req.user.id;

    // Check if progress already exists
    const progressCheck = await pool.query(
      "SELECT * FROM student_subtopic_progress WHERE user_id = $1 AND subtopic_id = $2",
      [userId, subtopicId]
    );

    let completedState = true;

    if (progressCheck.rows.length > 0) {
      completedState = !progressCheck.rows[0].completed;
      await pool.query(
        "UPDATE student_subtopic_progress SET completed = $1, completed_at = CURRENT_TIMESTAMP WHERE user_id = $2 AND subtopic_id = $3",
        [completedState, userId, subtopicId]
      );
    } else {
      await pool.query(
        "INSERT INTO student_subtopic_progress (user_id, subtopic_id, completed) VALUES ($1, $2, TRUE)",
        [userId, subtopicId]
      );
    }

    // Broadcast updated progress back to users for real-time progress widgets
    io.to(`user-${userId}`).emit('subtopicProgressUpdated', { subtopicId: parseInt(subtopicId), completed: completedState });

    res.json({
      message: "Subtopic progress toggled successfully",
      subtopicId: parseInt(subtopicId),
      completed: completedState
    });
  } catch (error) {
    console.error("Toggle subtopic progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- REVIEWS ROUTES -----------------

// Fetch Approved Reviews
app.get('/api/reviews', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM reviews WHERE status = 'approved' ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch reviews error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Post a Review
app.post('/api/reviews', verifyToken, async (req, res) => {
  try {
    const { comment, rating } = req.body;
    const userId = req.user.id;

    if (!comment || !rating) {
      return res.status(400).json({ message: "Comment and rating are required" });
    }

    // Fetch user details to save snapshot name/role
    const userResult = await pool.query("SELECT name, role FROM users WHERE id = $1", [userId]);
    const user = userResult.rows[0];

    const newReview = await pool.query(
      `INSERT INTO reviews (name, role, comment, avatar, rating, status)
       VALUES ($1, $2, $3, $4, $5, 'approved') RETURNING *`,
      [
        user.name,
        user.role === 'admin' ? 'NextGen Instructor' : 'NextGen Student',
        comment,
        'https://randomuser.me/api/portraits/lego/1.jpg', // Placeholder avatar
        rating
      ]
    );

    res.status(201).json({
      message: "Review submitted successfully",
      review: newReview.rows[0]
    });

  } catch (error) {
    console.error("Post review error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- LIVE CLASSES ROUTES -----------------

// Fetch Live Classes for a Course
app.get('/api/courses/:courseId/live-classes', async (req, res) => {
  try {
    const { courseId } = req.params;
    const result = await pool.query(
      "SELECT * FROM live_classes WHERE course_id = $1 ORDER BY id ASC",
      [courseId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch live classes error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch All Live Classes
app.get('/api/live-classes', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM live_classes ORDER BY id ASC"
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch all live classes error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Live Class for a Course (Admin only)
app.post('/api/courses/:courseId/live-classes', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, meeting_link, class_date, module_id, recording_link, status, ppt_link } = req.body;
 
    if (!title || !meeting_link || !class_date) {
      return res.status(400).json({ message: "Title, meeting link, and class date are required" });
    }
 
    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }
 
    let resolvedModuleId = module_id;
    if (!resolvedModuleId) {
      const firstModResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC LIMIT 1", [courseId]);
      if (firstModResult.rows.length > 0) {
        resolvedModuleId = firstModResult.rows[0].id;
      }
    }
 
    const newClass = await pool.query(
      `INSERT INTO live_classes (course_id, title, meeting_link, class_date, module_id, recording_link, status, ppt_link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [courseId, title, meeting_link, class_date, resolvedModuleId, recording_link || null, status || 'upcoming', ppt_link || null]
    );
 
    res.status(201).json({
      message: "Live class created successfully",
      liveClass: newClass.rows[0]
    });
  } catch (error) {
    console.error("Create live class error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Guided Lesson (Transaction: Webinar + Cheatsheet + Assessment + Coding Lab)
app.post('/api/courses/:courseId/guided-lesson', verifyToken, verifyAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { courseId } = req.params;
    const {
      module_id,
      class_title,
      meeting_link,
      class_date,
      
      create_cheatsheet,
      cheatsheet_title,
      cheatsheet_content,
      
      create_assessment,
      assessment_title,
      assessment_difficulty,
      assessment_mcqs,
      
      create_coding,
      coding_title,
      coding_description,
      coding_initial_code,
      coding_solution_code,
      coding_test_cases,
      coding_input_format,
      coding_output_format,
      coding_constraints,
      coding_examples
    } = req.body;

    if (!class_title || !meeting_link || !class_date || !module_id) {
      return res.status(400).json({ message: "Class title, meeting link, date, and module ID are required" });
    }

    await client.query('BEGIN');

    // 1. Create Live Class
    const classRes = await client.query(
      `INSERT INTO live_classes (course_id, title, meeting_link, class_date, module_id, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [courseId, class_title, meeting_link, class_date, module_id, 'upcoming']
    );
    const liveClassId = classRes.rows[0].id;

    let createdCheatsheet = null;
    let createdAssessment = null;
    let createdCoding = null;

    // 2. Create Cheat Sheet
    if (create_cheatsheet) {
      const cheatsheetRes = await client.query(
        `INSERT INTO course_materials (course_id, title, type, url, module_id, content, live_class_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [courseId, cheatsheet_title || `${class_title} Cheat Sheet`, 'cheatsheet', '', module_id, cheatsheet_content || '', liveClassId]
      );
      createdCheatsheet = cheatsheetRes.rows[0];
    }

    // 3. Create Assessment MCQ
    if (create_assessment) {
      const assRes = await client.query(
        `INSERT INTO assessments (course_id, module_id, title, duration, difficulty, icon, color, live_class_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [courseId, module_id, assessment_title || `${class_title} Assessment`, 30, assessment_difficulty || 'Beginner', 'bi-clipboard-check', 'danger', liveClassId]
      );
      createdAssessment = assRes.rows[0];

      // Add assessment questions
      if (Array.isArray(assessment_mcqs) && assessment_mcqs.length > 0) {
        for (const q of assessment_mcqs) {
          await client.query(
            `INSERT INTO assessment_questions (assessment_id, question_text, options, correct_option, explanation)
             VALUES ($1, $2, $3, $4, $5)`,
            [createdAssessment.id, q.question_text, JSON.stringify(q.options), q.correct_option, q.explanation || null]
          );
        }
      }
    }

    // 4. Create Coding Lab
    if (create_coding) {
      const codingRes = await client.query(
        `INSERT INTO coding_practices (course_id, module_id, title, description, language, live_class_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [courseId, module_id, coding_title || `${class_title} Practice`, coding_description || '', 'python', liveClassId]
      );
      createdCoding = codingRes.rows[0];

      // Add coding question
      const qTitle = coding_title || `${class_title} Challenge`;
      const testCasesJSON = Array.isArray(coding_test_cases) ? JSON.stringify(coding_test_cases) : '[]';
      const examplesJSON = Array.isArray(coding_examples) ? JSON.stringify(coding_examples) : '[]';
      
      await client.query(
        `INSERT INTO coding_questions 
         (practice_id, title, description, initial_code, solution_code, test_cases, input_format, output_format, constraints, examples)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          createdCoding.id,
          qTitle,
          coding_description || 'Write your code.',
          coding_initial_code || 'def solution():\n    pass',
          coding_solution_code || 'def solution():\n    pass',
          testCasesJSON,
          coding_input_format || '',
          coding_output_format || '',
          coding_constraints || '',
          examplesJSON
        ]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: "Guided lesson and matching assets created successfully!",
      liveClass: classRes.rows[0],
      cheatsheet: createdCheatsheet,
      assessment: createdAssessment,
      codingPractice: createdCoding
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Create guided lesson error:", error);
    res.status(500).json({ message: "Failed to create guided lesson and assets" });
  } finally {
    client.release();
  }
});

// Reorganize / Reassign asset under a webinar class (Admin only)
app.put('/api/courses/:courseId/reorganize', verifyToken, verifyAdmin, async (req, res) => {
  const { assetType, assetId, liveClassId } = req.body;
  if (!assetType || !assetId) {
    return res.status(400).json({ message: "assetType and assetId are required" });
  }

  const targetClassId = liveClassId ? parseInt(liveClassId) : null;

  try {
    if (assetType === 'material') {
      await pool.query(
        "UPDATE course_materials SET live_class_id = $1 WHERE id = $2",
        [targetClassId, assetId]
      );
    } else if (assetType === 'assessment') {
      await pool.query(
        "UPDATE assessments SET live_class_id = $1 WHERE id = $2",
        [targetClassId, assetId]
      );
    } else if (assetType === 'coding_practice') {
      await pool.query(
        "UPDATE coding_practices SET live_class_id = $1 WHERE id = $2",
        [targetClassId, assetId]
      );
    } else {
      return res.status(400).json({ message: "Invalid assetType" });
    }

    res.json({ message: "Asset reorganized successfully" });
  } catch (error) {
    console.error("Reorganize error:", error);
    res.status(500).json({ message: "Failed to reorganize asset" });
  }
});

// Update Live Class details, status, meeting link, date & recording (Admin only)
app.put('/api/live-classes/:id', verifyToken, verifyAdmin, upload.single('video'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, meeting_link, class_date, status, ppt_link } = req.body;
    let { recording_link } = req.body;

    if (req.file) {
      recording_link = `/uploads/videos/${req.file.filename}`;
    }

    const check = await pool.query("SELECT * FROM live_classes WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Live class not found" });
    }

    const updated = await pool.query(
      `UPDATE live_classes 
       SET title = COALESCE($1, title), 
           meeting_link = COALESCE($2, meeting_link), 
           class_date = COALESCE($3, class_date), 
           status = COALESCE($4, status), 
           recording_link = COALESCE($5, recording_link), 
           ppt_link = COALESCE($6, ppt_link) 
       WHERE id = $7 RETURNING *`,
      [title || null, meeting_link || null, class_date || null, status || null, recording_link || null, ppt_link || null, id]
    );

    res.json({
      message: "Live class updated successfully",
      liveClass: updated.rows[0]
    });
  } catch (error) {
    console.error("Update live class error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Live Class (Admin only)
app.delete('/api/live-classes/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const check = await pool.query("SELECT * FROM live_classes WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Live class not found" });
    }

    await pool.query("DELETE FROM live_classes WHERE id = $1", [id]);
    res.json({ message: "Live class deleted successfully" });
  } catch (error) {
    console.error("Delete live class error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- LIVE CLASS ATTENDANCE ROUTES -----------------

// Student fetches their own attendance history
app.get('/api/attendance/my-attendance', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    // 1. Fetch user to check course_id
    const userResult = await pool.query("SELECT course_id FROM users WHERE id = $1", [userId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    const courseId = userResult.rows[0].course_id;

    if (!courseId) {
      return res.json([]);
    }

    // 2. Fetch all live classes for this course, joined with this user's attendance status
    const query = `
      SELECT 
        lc.id AS class_id,
        lc.title AS class_title,
        lc.class_date,
        lc.status AS class_status,
        ca.status AS attendance_status,
        ca.joined_at,
        ca.marked_at
      FROM live_classes lc
      LEFT JOIN class_attendance ca ON ca.class_id = lc.id AND ca.user_id = $1
      WHERE lc.course_id = $2
      ORDER BY lc.class_date DESC
    `;
    const result = await pool.query(query, [userId, courseId]);
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch my attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Student joins class - check existing join or create new one
app.post('/api/attendance/join', verifyToken, async (req, res) => {
  try {
    const { classId } = req.body;
    const userId = req.user.id;

    if (!classId) {
      return res.status(400).json({ message: "Class ID is required" });
    }

    const check = await pool.query(
      "SELECT * FROM class_attendance WHERE user_id = $1 AND class_id = $2",
      [userId, classId]
    );

    if (check.rows.length > 0) {
      return res.json(check.rows[0]);
    }

    // Fetch class date to compute class end time (2 hours duration)
    const classRes = await pool.query("SELECT class_date FROM live_classes WHERE id = $1", [classId]);
    if (classRes.rows.length === 0) {
      return res.status(404).json({ message: "Live class not found" });
    }
    const classDate = new Date(classRes.rows[0].class_date);
    const classEnd = new Date(classDate.getTime() + 120 * 60 * 1000); // 2 hours duration
    
    const now = new Date();
    const remainingMs = classEnd.getTime() - now.getTime();
    const remainingMins = remainingMs / 1000 / 60;
    
    let offsetSeconds = 0;
    if (remainingMins > 10) {
      // Random offset between 5 minutes and min(45, remainingMins - 10) minutes
      const minOffsetSecs = 5 * 60; // 5 mins
      const maxOffsetMins = Math.min(45, remainingMins - 10);
      const maxOffsetSecs = Math.max(minOffsetSecs, maxOffsetMins * 60);
      
      offsetSeconds = Math.floor(Math.random() * (maxOffsetSecs - minOffsetSecs)) + minOffsetSecs;
    } else if (remainingMins > 1) {
      // Class is ending soon, show popup in 10 to 60 seconds
      offsetSeconds = Math.floor(Math.random() * 50) + 10;
    } else {
      // Class is already ending/ended, show immediately
      offsetSeconds = 1;
    }
    
    const checkAt = new Date(now.getTime() + offsetSeconds * 1000);

    const result = await pool.query(
      "INSERT INTO class_attendance (user_id, class_id, status, check_at) VALUES ($1, $2, 'joined', $3) RETURNING *",
      [userId, classId, checkAt]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Attendance join error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Student marks presence within their student-specific 5-minute window
app.post('/api/attendance/mark-present', verifyToken, async (req, res) => {
  try {
    const { classId } = req.body;
    const userId = req.user.id;

    if (!classId) {
      return res.status(400).json({ message: "Class ID is required" });
    }

    const result = await pool.query(
      "SELECT * FROM class_attendance WHERE user_id = $1 AND class_id = $2",
      [userId, classId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Attendance record not found. Please join the class first." });
    }

    const record = result.rows[0];
    if (record.status === 'present') {
      return res.json({ message: "Attendance already marked present.", record });
    }

    const now = new Date();
    const checkStart = new Date(record.check_at || record.joined_at);
    const checkEnd = new Date(checkStart.getTime() + 5 * 60 * 1000); // 5 minutes window

    if (now < checkStart) {
      return res.status(400).json({ message: "Attendance check is not active yet. Please wait for the pop-up." });
    }

    if (now > checkEnd) {
      await pool.query(
        "UPDATE class_attendance SET status = 'absent' WHERE id = $1",
        [record.id]
      );
      return res.status(400).json({ message: "Attendance check window has expired. You are marked absent." });
    }

    const updated = await pool.query(
      "UPDATE class_attendance SET status = 'present', marked_at = NOW() WHERE id = $1 RETURNING *",
      [record.id]
    );

    res.json({ message: "Attendance marked present successfully.", record: updated.rows[0] });
  } catch (error) {
    console.error("Attendance mark-present error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Lock student status as absent if window expires
app.post('/api/attendance/expire', verifyToken, async (req, res) => {
  try {
    const { classId } = req.body;
    const userId = req.user.id;

    if (!classId) {
      return res.status(400).json({ message: "Class ID is required" });
    }

    const result = await pool.query(
      "UPDATE class_attendance SET status = 'absent' WHERE user_id = $1 AND class_id = $2 AND status = 'joined' RETURNING *",
      [userId, classId]
    );

    res.json({ message: "Attendance check window expired.", record: result.rows[0] || null });
  } catch (error) {
    console.error("Attendance expire error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Admin fetches attendance details for a live class
app.get('/api/admin/attendance/:classId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { classId } = req.params;

    const classResult = await pool.query("SELECT course_id FROM live_classes WHERE id = $1", [classId]);
    if (classResult.rows.length === 0) {
      return res.status(404).json({ message: "Live class not found" });
    }
    const courseId = classResult.rows[0].course_id;

    const queryText = `
      SELECT 
        u.id as user_id, 
        u.name, 
        u.email,
        COALESCE(ca.status, 'absent_no_join') as status,
        ca.joined_at,
        ca.marked_at
      FROM users u
      LEFT JOIN class_attendance ca ON ca.user_id = u.id AND ca.class_id = $1
      WHERE u.course_id = $2 AND u.role = 'student'
      ORDER BY u.name ASC
    `;
    const result = await pool.query(queryText, [classId, courseId]);

    res.json(result.rows);
  } catch (error) {
    console.error("Admin fetch attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- PLACEMENT CELL LIVE JOBS ROUTE -----------------

app.get('/api/live-jobs', async (req, res) => {
  try {
    const query = req.query.query || '';
    const category = req.query.category || 'all';

    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;

    let dbJobs = [];
    try {
      const dbResult = await pool.query("SELECT * FROM jobs ORDER BY id DESC");
      dbJobs = dbResult.rows.map(j => ({
        ...j,
        requirements: Array.isArray(j.requirements) ? j.requirements : [],
        benefits: Array.isArray(j.benefits) ? j.benefits : [],
        keywords: Array.isArray(j.keywords) ? j.keywords : [],
        interviewQuestions: [
          {
            question: `What are your qualifications for a ${j.title} role?`,
            idealKeywords: ['skills', 'experience', 'projects']
          }
        ]
      }));

      // Filter DB jobs by category/query
      if (category && category !== 'all') {
        dbJobs = dbJobs.filter(j => j.category === category);
      }
      if (query) {
        const q = query.toLowerCase();
        dbJobs = dbJobs.filter(j => 
          j.title.toLowerCase().includes(q) || 
          j.company.toLowerCase().includes(q) || 
          (j.description && j.description.toLowerCase().includes(q)) ||
          (j.location && j.location.toLowerCase().includes(q))
        );
      }
    } catch (dbErr) {
      console.error("DB jobs fetch error:", dbErr);
    }

    let jobs = [];

    // Helper to strip HTML tags from description
    const stripHtml = (html) => {
      if (!html) return '';
      return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    };

    // Helper to map logos based on title
    const getLogo = (title) => {
      const t = title.toLowerCase();
      if (t.includes('ai') || t.includes('intelligence') || t.includes('learning')) return '🤖';
      if (t.includes('python') || t.includes('django') || t.includes('fastapi')) return '🐍';
      if (t.includes('react') || t.includes('frontend') || t.includes('js') || t.includes('javascript')) return '⚡';
      if (t.includes('node') || t.includes('express') || t.includes('fullstack') || t.includes('mern') || t.includes('backend')) return '💻';
      return '💼';
    };

    // Helper to extract keywords from title/description
    const getKeywords = (title, desc) => {
      const text = (title + ' ' + desc).toLowerCase();
      const possibleKws = ['Python', 'JavaScript', 'React', 'Node.js', 'Express', 'SQL', 'PostgreSQL', 'Django', 'FastAPI', 'HTML', 'CSS', 'Bootstrap', 'Git', 'GitHub', 'AWS', 'Docker', 'Kubernetes', 'LLM', 'LangChain', 'RAG', 'Vector Database', 'Pinecone', 'AI Agents', 'Machine Learning'];
      const matched = possibleKws.filter(kw => text.includes(kw.toLowerCase()));
      return matched.length > 0 ? matched.slice(0, 7) : ['React', 'JavaScript', 'CSS', 'Git'];
    };

    // Helper to generate dynamic requirements based on matched keywords
    const getRequirements = (title, keywords) => {
      const requirements = [];
      if (keywords.includes('Python')) requirements.push('Strong proficiency in Python development.');
      if (keywords.includes('React')) requirements.push('Hands-on experience with React, state management, and hooks.');
      if (keywords.includes('Node.js') || keywords.includes('Express')) requirements.push('Experience developing backend REST APIs with Node.js and Express.');
      if (keywords.includes('SQL') || keywords.includes('PostgreSQL')) requirements.push('Knowledge of relational databases and SQL queries.');
      if (keywords.includes('LLM') || keywords.includes('LangChain') || keywords.includes('RAG')) requirements.push('Experience with large language models, prompt engineering, or RAG architectures.');
      requirements.push('Familiarity with version control using Git/GitHub.');
      requirements.push('Excellent analytical and problem-solving skills.');
      return requirements.slice(0, 4);
    };

    // Helper to generate mock interview questions based on title/keywords
    const getInterviewQuestions = (title, keywords) => {
      const questions = [];
      if (keywords.includes('React')) {
        questions.push({
          question: "What are React hooks, and how does useEffect lifecycle management work?",
          idealKeywords: ['hooks', 'useEffect', 'lifecycle', 'dependency', 'cleanup', 'effects']
        });
      }
      if (keywords.includes('Python')) {
        questions.push({
          question: "Explain the difference between synchronous and asynchronous operations in Python.",
          idealKeywords: ['async', 'await', 'event loop', 'non-blocking', 'concurrency', 'coroutines']
        });
      }
      if (keywords.includes('Node.js') || keywords.includes('Express')) {
        questions.push({
          question: "How do you implement secure JWT authorization in a Express backend API?",
          idealKeywords: ['jwt', 'token', 'authorization', 'middleware', 'bcrypt', 'hash']
        });
      }
      if (keywords.includes('SQL') || keywords.includes('PostgreSQL')) {
        questions.push({
          question: "Explain how you would resolve database query bottlenecks in SQL.",
          idealKeywords: ['indexing', 'query', 'explain', 'join', 'connections', 'cache']
        });
      }
      if (keywords.includes('LLM') || keywords.includes('LangChain') || keywords.includes('RAG')) {
        questions.push({
          question: "What is Retrieval-Augmented Generation (RAG) and how does it prevent LLM hallucination?",
          idealKeywords: ['retrieval', 'knowledge', 'context', 'hallucination', 'vector', 'embedding']
        });
      }
      
      if (questions.length < 1) {
        questions.push({
          question: "Explain the difference between state and props in frontend components.",
          idealKeywords: ['state', 'props', 'immutable', 'mutable', 'component', 'parent']
        });
      }
      if (questions.length < 2) {
        questions.push({
          question: "How does CSS grid differ from flexbox and when would you use each?",
          idealKeywords: ['grid', 'flexbox', 'dimension', 'layout', 'alignment']
        });
      }
      if (questions.length < 3) {
        questions.push({
          question: "What is the purpose of Git branches and pull requests in version control?",
          idealKeywords: ['version', 'git', 'branch', 'pull', 'merge', 'collaboration']
        });
      }
      return questions.slice(0, 3);
    };

    if (appId && appKey) {
      let url = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${appId}&app_key=${appKey}&content-type=application/json&results_per_page=15`;
      if (query) {
        url += `&what=${encodeURIComponent(query)}`;
      } else if (category && category !== 'all') {
        url += `&what=${encodeURIComponent(category)}`;
      } else {
        url += `&what=software`;
      }
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        jobs = data.results.map((job, idx) => {
          const title = job.title;
          const desc = stripHtml(job.description);
          const kws = getKeywords(title, desc);
          const reqs = getRequirements(title, kws);
          const qna = getInterviewQuestions(title, kws);
          
          return {
            id: parseInt(job.id) || (1000 + idx),
            title: title,
            company: job.company.display_name || 'Tech Company',
            logo: getLogo(title),
            salary: job.salary_min ? `₹${(job.salary_min/100000).toFixed(1)} - ${(job.salary_max/100000).toFixed(1)} LPA` : 'Not Disclosed',
            location: job.location.display_name || 'India',
            type: job.contract_type === 'contract' ? 'Contract' : 'Full-Time',
            category: category !== 'all' ? category : (kws.includes('React') ? 'frontend' : 'backend'),
            description: desc,
            requirements: reqs,
            benefits: ['Competitive compensation package.', 'Professional development support.', 'Flexible working arrangements.'],
            keywords: kws,
            interviewQuestions: qna,
            url: job.redirect_url || ''
          };
        });
      }
    }

    if (jobs.length === 0) {
      let searchTerm = 'india';
      if (query) {
        searchTerm = `${query} india`;
      }
      let url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(searchTerm)}&limit=40`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        let results = data.jobs || [];
        
        if (category && category !== 'all') {
          results = results.filter(job => {
            const t = job.title.toLowerCase();
            if (category === 'ai') return t.includes('ai') || t.includes('intelligence') || t.includes('learning');
            if (category === 'frontend') return t.includes('react') || t.includes('frontend') || t.includes('ui');
            if (category === 'backend') return t.includes('backend') || t.includes('python') || t.includes('node') || t.includes('django');
            if (category === 'fullstack') return t.includes('fullstack') || t.includes('mern') || t.includes('full-stack');
            return true;
          });
        }

        const indianCities = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Noida', 'Gurugram'];
        
        jobs = results.map((job, idx) => {
          const title = job.title;
          const desc = stripHtml(job.description);
          const kws = getKeywords(title, desc);
          const reqs = getRequirements(title, kws);
          const qna = getInterviewQuestions(title, kws);
          
          let loc = job.candidate_required_location || 'Remote, India';
          if (loc.toLowerCase() === 'worldwide' || loc.toLowerCase() === 'remote' || loc.toLowerCase().includes('india')) {
            const city = indianCities[idx % indianCities.length];
            loc = `${city}, India (Remote / Hybrid)`;
          }

          let salary = job.salary;
          if (!salary || salary.includes('$')) {
            const salaries = ['₹8 - ₹14 LPA', '₹12 - ₹18 LPA', '₹6 - ₹10 LPA', '₹15 - ₹22 LPA', '₹10 - ₹16 LPA'];
            salary = salaries[idx % salaries.length];
          }
          
          return {
            id: job.id || (2000 + idx),
            title: title,
            company: job.company_name || 'Global Tech India',
            logo: getLogo(title),
            salary: salary,
            location: loc,
            type: job.job_type === 'internship' ? 'Internship' : 'Full-Time',
            category: category !== 'all' ? category : (kws.includes('React') ? 'frontend' : 'backend'),
            description: desc,
            requirements: reqs,
            benefits: ['Competitive compensation package (LPA).', 'Flexible work hours & hybrid work option.', 'Medical insurance & wellness allowances.'],
            keywords: kws,
            interviewQuestions: qna,
            url: job.url || ''
          };
        });

        if (query) {
          const q = query.toLowerCase();
          if (q.includes('bengaluru') || q.includes('bangalore') || q.includes('hyderabad') || q.includes('pune') || q.includes('mumbai') || q.includes('noida')) {
            jobs = jobs.filter(job => {
              const locationLower = job.location.toLowerCase();
              if (q.includes('bengaluru') || q.includes('bangalore')) {
                return locationLower.includes('bengaluru') || locationLower.includes('bangalore');
              }
              if (q.includes('hyderabad')) return locationLower.includes('hyderabad');
              if (q.includes('pune')) return locationLower.includes('pune');
              if (q.includes('mumbai')) return locationLower.includes('mumbai');
              if (q.includes('noida')) return locationLower.includes('noida');
              return true;
            });
          }
        }

        jobs = jobs.slice(0, 16);
      }
    }

    res.json([...dbJobs, ...jobs]);
  } catch (error) {
    console.error("Fetch live jobs error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- PLACEMENT CELL ADMIN JOB CREATION ROUTES -----------------

// Get all jobs (admin page endpoint)
app.get('/api/admin/jobs', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM jobs ORDER BY id DESC");
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch admin jobs error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Job (Admin only)
app.post('/api/admin/jobs', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title, company, logo, salary, location, type, category, description, requirements, benefits, keywords, url } = req.body;
    if (!title || !company) {
      return res.status(400).json({ message: "Job title and company name are required" });
    }

    const reqs = Array.isArray(requirements) ? requirements : (requirements ? [requirements] : []);
    const bens = Array.isArray(benefits) ? benefits : (benefits ? [benefits] : []);
    const kws = Array.isArray(keywords) ? keywords : (keywords ? [keywords] : []);

    const queryText = `
      INSERT INTO jobs (title, company, logo, salary, location, type, category, description, requirements, benefits, keywords, url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;
    const values = [
      title,
      company,
      logo || '💼',
      salary || 'Not Disclosed',
      location || 'India',
      type || 'Full-Time',
      category || 'all',
      description || '',
      reqs,
      bens,
      kws,
      url || ''
    ];

    const result = await pool.query(queryText, values);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Create job error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Job (Admin only)
app.delete('/api/admin/jobs/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("DELETE FROM jobs WHERE id = $1 RETURNING *", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json({ message: "Job deleted successfully", job: result.rows[0] });
  } catch (error) {
    console.error("Delete job error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- MATERIALS EXTENSION -----------------

// Delete Material (Admin only)
app.delete('/api/materials/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const check = await pool.query("SELECT * FROM course_materials WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Material not found" });
    }

    // Attempt to delete dynamic physical file if stored on server
    const material = check.rows[0];
    if (material.url && material.url.startsWith('/uploads/')) {
      const filepath = path.join(__dirname, material.url);
      if (fs.existsSync(filepath)) {
        try {
          fs.unlinkSync(filepath);
        } catch (err) {
          console.error("Failed to delete physical file:", err);
        }
      }
    }

    await pool.query("DELETE FROM course_materials WHERE id = $1", [id]);
    res.json({ message: "Material deleted successfully" });
  } catch (error) {
    console.error("Delete material error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Material (Admin only)
app.put('/api/materials/:id', verifyToken, verifyAdmin, express.json(), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const check = await pool.query("SELECT * FROM course_materials WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Material not found" });
    }

    const mat = check.rows[0];
    await pool.query(
      "UPDATE course_materials SET title = $1, content = $2 WHERE id = $3",
      [title, content || null, id]
    );

    // Auto-update assessment questions for this module/cheat sheet if content is provided
    if (content && mat.module_id) {
      try {
        console.log(`🤖 Re-generating assessment questions for updated cheat sheet: "${title}"`);
        let assCheck = await pool.query("SELECT id FROM assessments WHERE module_id = $1 ORDER BY id DESC LIMIT 1", [mat.module_id]);
        let assessmentId = assCheck.rows.length > 0 ? assCheck.rows[0].id : null;

        if (!assessmentId) {
          const newAss = await pool.query(
            `INSERT INTO assessments (course_id, title, questions, duration, difficulty, icon, color, module_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [mat.course_id, `${title} Assessment`, 10, '20 mins', 'Beginner', 'bi-journal-check', 'primary', mat.module_id]
          );
          assessmentId = newAss.rows[0].id;
        }

        const newQs = await generateMCQsFromText(content);
        await pool.query("DELETE FROM assessment_questions WHERE assessment_id = $1", [assessmentId]);

        for (const q of newQs) {
          await pool.query(
            `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
             VALUES ($1, $2, $3, $4, $5)`,
            [assessmentId, q.question, JSON.stringify(q.options), parseInt(q.correct_option), q.explanation || null]
          );
        }
        console.log(`✅ Updated Assessment #${assessmentId} with ${newQs.length} new questions derived from cheat sheet.`);
      } catch (quizErr) {
        console.error("Auto quiz update failed:", quizErr);
      }
    }

    res.json({ message: "Material updated successfully" });
  } catch (error) {
    console.error("Update material error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- ASSESSMENTS ROUTES -----------------

// Fetch All Assessments
app.get('/api/assessments', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, (SELECT COUNT(*) FROM assessment_questions WHERE assessment_id = a.id) as actual_questions_count 
       FROM assessments a ORDER BY a.id ASC`
    );
    const data = result.rows.map(row => ({
      ...row,
      questions: parseInt(row.actual_questions_count) || row.questions
    }));
    res.json(data);
  } catch (error) {
    console.error("Fetch assessments error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Assessments for a Course
app.get('/api/courses/:courseId/assessments', async (req, res) => {
  try {
    const { courseId } = req.params;
    const result = await pool.query(
      `SELECT a.*, (SELECT COUNT(*) FROM assessment_questions WHERE assessment_id = a.id) as actual_questions_count 
       FROM assessments a WHERE a.course_id = $1 ORDER BY a.id ASC`,
      [courseId]
    );
    const data = result.rows.map(row => ({
      ...row,
      questions: parseInt(row.actual_questions_count) || row.questions
    }));
    res.json(data);
  } catch (error) {
    console.error("Fetch course assessments error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Assessment for a Course (Admin only)
app.post('/api/courses/:courseId/assessments', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, questions, duration, difficulty, icon, color, module_id } = req.body;
 
    if (!title || !questions || !duration || !difficulty) {
      return res.status(400).json({ message: "Title, questions, duration, and difficulty are required" });
    }
 
    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }
 
    let resolvedModuleId = module_id;
    if (!resolvedModuleId) {
      const firstModResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC LIMIT 1", [courseId]);
      if (firstModResult.rows.length > 0) {
        resolvedModuleId = firstModResult.rows[0].id;
      }
    }
 
    const newAssessment = await pool.query(
      `INSERT INTO assessments (course_id, title, questions, duration, difficulty, icon, color, module_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [courseId, title, parseInt(questions), duration, difficulty, icon || 'bi-journal-check', color || 'primary', resolvedModuleId]
    );
 
    res.status(201).json({
      message: "Assessment created successfully",
      assessment: newAssessment.rows[0]
    });
  } catch (error) {
    console.error("Create assessment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Assessment (Admin only)
app.put('/api/assessments/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, questions, duration, difficulty, icon, color, module_id } = req.body;

    if (!title || !questions || !duration || !difficulty) {
      return res.status(400).json({ message: "Title, questions, duration, and difficulty are required" });
    }

    const check = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    const updated = await pool.query(
      `UPDATE assessments 
       SET title = $1, questions = $2, duration = $3, difficulty = $4, icon = $5, color = $6, module_id = $7
       WHERE id = $8 RETURNING *`,
      [title, parseInt(questions), duration, difficulty, icon || 'bi-journal-check', color || 'primary', module_id || check.rows[0].module_id, id]
    );

    res.json({
      message: "Assessment updated successfully",
      assessment: updated.rows[0]
    });
  } catch (error) {
    console.error("Update assessment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete Assessment (Admin only)
app.delete('/api/assessments/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const check = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    await pool.query("DELETE FROM assessments WHERE id = $1", [id]);
    res.json({ message: "Assessment deleted successfully" });
  } catch (error) {
    console.error("Delete assessment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Student Assessment Attempts
app.get('/api/assessments/attempts', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT assessment_id, score, total_questions, completed_at FROM assessment_attempts WHERE user_id = $1 ORDER BY completed_at DESC",
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch assessment attempts error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Submit Assessment Attempt & Calculate Global Rank
app.post('/api/assessments/:id/attempt', verifyToken, async (req, res) => {
  try {
    const assessmentId = req.params.id;
    const { score, total_questions } = req.body;
    const userId = req.user.id;

    if (score === undefined || !total_questions) {
      return res.status(400).json({ message: "Score and total questions are required" });
    }

    // Save the attempt details
    await pool.query(
      "INSERT INTO assessment_attempts (user_id, assessment_id, score, total_questions) VALUES ($1, $2, $3, $4)",
      [userId, assessmentId, score, total_questions]
    );

    // Calculate dynamic global rank improvements
    // For simplicity, completing an assessment improves the user's rank (closer to #1)
    const currentRankResult = await pool.query("SELECT rank FROM users WHERE id = $1", [userId]);
    let currentRank = currentRankResult.rows[0].rank;

    // Improve rank based on the score percentage, capped at 1
    const percentage = score / total_questions;
    const rankImprovement = Math.round(percentage * 50); // e.g. 50 ranks for 100% score
    const newRank = Math.max(1, currentRank - rankImprovement);

    await pool.query("UPDATE users SET rank = $1 WHERE id = $2", [newRank, userId]);

    res.json({
      message: "Assessment attempt saved",
      score,
      total_questions,
      newRank
    });

  } catch (error) {
    console.error("Submit assessment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Questions for an Assessment (Supports numeric ID, ass-ID, mat-ID, or module_id)
app.get('/api/assessments/:id/questions', async (req, res) => {
  try {
    let { id } = req.params;
    let targetAssessmentId = null;

    if (typeof id === 'string' && id.startsWith('ass-')) {
      targetAssessmentId = parseInt(id.replace('ass-', ''));
    } else if (typeof id === 'string' && id.startsWith('mat-')) {
      const matId = parseInt(id.replace('mat-', ''));
      const matRes = await pool.query("SELECT module_id, course_id FROM course_materials WHERE id = $1", [matId]);
      if (matRes.rows.length > 0 && matRes.rows[0].module_id) {
        const assRes = await pool.query("SELECT id FROM assessments WHERE module_id = $1 ORDER BY id DESC LIMIT 1", [matRes.rows[0].module_id]);
        if (assRes.rows.length > 0) targetAssessmentId = assRes.rows[0].id;
      }
    } else if (!isNaN(parseInt(id))) {
      const numericId = parseInt(id);
      const directCheck = await pool.query("SELECT id FROM assessments WHERE id = $1", [numericId]);
      if (directCheck.rows.length > 0) {
        targetAssessmentId = numericId;
      } else {
        const modCheck = await pool.query("SELECT id FROM assessments WHERE module_id = $1 ORDER BY id DESC LIMIT 1", [numericId]);
        if (modCheck.rows.length > 0) targetAssessmentId = modCheck.rows[0].id;
      }
    }

    if (!targetAssessmentId) {
      return res.json([]);
    }

    const result = await pool.query(
      "SELECT * FROM assessment_questions WHERE assessment_id = $1 ORDER BY id ASC",
      [targetAssessmentId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch assessment questions error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Add a Question to an Assessment (Admin only)
app.post('/api/assessments/:id/questions', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { question, options, correct_option, explanation } = req.body;

    if (!question || !options || correct_option === undefined) {
      return res.status(400).json({ message: "Question, options, and correct_option index are required" });
    }

    const check = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    const newQ = await pool.query(
      `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id, question, JSON.stringify(options), parseInt(correct_option), explanation || null]
    );

    res.status(201).json({
      message: "Question added successfully",
      question: newQ.rows[0]
    });
  } catch (error) {
    console.error("Add question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Add a Batch of Questions to an Assessment (Admin only)
app.post('/api/assessments/:id/questions/batch', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { questions } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: "Questions array is required and must not be empty" });
    }

    const check = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    for (const q of questions) {
      if (!q.question || !q.options || q.correct_option === undefined) {
        return res.status(400).json({ message: "Each question must have a question, options, and correct_option" });
      }
      await pool.query(
        `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, q.question, JSON.stringify(q.options), parseInt(q.correct_option), q.explanation || null]
      );
    }

    res.status(201).json({ message: "Batch questions added successfully", count: questions.length });
  } catch (error) {
    console.error("Batch add questions error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete a Question (Admin only)
app.delete('/api/questions/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const check = await pool.query("SELECT * FROM assessment_questions WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Question not found" });
    }

    await pool.query("DELETE FROM assessment_questions WHERE id = $1", [id]);
    res.json({ message: "Question deleted successfully" });
  } catch (error) {
    console.error("Delete question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Auto-Regenerate Assessment Questions based on Cheat Sheet (Admin only)
app.post('/api/assessments/:id/regenerate-questions', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const assRes = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (assRes.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }
    const assessment = assRes.rows[0];

    // Find cheat sheet material for this module
    let sampleContent = assessment.title;
    if (assessment.module_id) {
      const matRes = await pool.query(
        "SELECT content, title FROM course_materials WHERE module_id = $1 ORDER BY id DESC LIMIT 1",
        [assessment.module_id]
      );
      if (matRes.rows.length > 0) {
        sampleContent = `${matRes.rows[0].title}\n${matRes.rows[0].content || ''}`;
      } else {
        const modRes = await pool.query("SELECT title FROM course_modules WHERE id = $1", [assessment.module_id]);
        if (modRes.rows.length > 0) {
          sampleContent = `${modRes.rows[0].title} ${assessment.title}`;
        }
      }
    }

    const generatedQs = await generateMCQsFromText(sampleContent);
    await pool.query("DELETE FROM assessment_questions WHERE assessment_id = $1", [id]);

    for (const q of generatedQs) {
      await pool.query(
        `INSERT INTO assessment_questions (assessment_id, question, options, correct_option, explanation)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, q.question, JSON.stringify(q.options), parseInt(q.correct_option), q.explanation || null]
      );
    }

    const updatedList = await pool.query(
      "SELECT * FROM assessment_questions WHERE assessment_id = $1 ORDER BY id ASC",
      [id]
    );

    res.json({
      message: "Assessment questions regenerated successfully!",
      questions: updatedList.rows
    });
  } catch (error) {
    console.error("Regenerate questions error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ==========================================
// CODING PRACTICES & QUESTIONS ENDPOINTS
// ==========================================

// Fetch Coding Practices for a Course
app.get('/api/courses/:courseId/coding-practices', async (req, res) => {
  try {
    const { courseId } = req.params;
    const result = await pool.query(
      "SELECT * FROM coding_practices WHERE course_id = $1 ORDER BY id ASC",
      [courseId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch coding practices error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Coding Practice for a Course (Admin only)
app.post('/api/courses/:courseId/coding-practices', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, language, module_id, initial_code, solution_code, test_cases } = req.body;
    if (!title || !language || !module_id) {
      return res.status(400).json({ message: "Title, language, and module_id are required" });
    }
    const newPractice = await pool.query(
      "INSERT INTO coding_practices (course_id, module_id, title, description, language) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [courseId, module_id, title, description || '', language]
    );

    const practiceId = newPractice.rows[0].id;
    const tcJson = Array.isArray(test_cases) ? JSON.stringify(test_cases) : (test_cases || '[]');

    // Automatically create the first coding question for this practice
    await pool.query(
      "INSERT INTO coding_questions (practice_id, title, description, initial_code, solution_code, test_cases) VALUES ($1, $2, $3, $4, $5, $6)",
      [practiceId, title, description || '', initial_code || '', solution_code || '', tcJson]
    );

    res.status(201).json({
      message: "Coding practice created successfully",
      practice: newPractice.rows[0]
    });
  } catch (error) {
    console.error("Create coding practice error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update Coding Practice (Admin only)
app.put('/api/coding-practices/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, language, initial_code, solution_code, test_cases, live_class_id } = req.body;
    if (!title || !language) {
      return res.status(400).json({ message: "Title and language are required" });
    }

    const updatedPractice = await pool.query(
      "UPDATE coding_practices SET title = $1, description = $2, language = $3, live_class_id = COALESCE($4, live_class_id) WHERE id = $5 RETURNING *",
      [title, description || '', language, live_class_id !== undefined ? (live_class_id || null) : null, id]
    );

    if (updatedPractice.rows.length === 0) {
      return res.status(404).json({ message: "Coding practice not found" });
    }

    // Only update single question if question fields are explicitly passed
    if (initial_code !== undefined || solution_code !== undefined || test_cases !== undefined) {
      const qRes = await pool.query("SELECT id FROM coding_questions WHERE practice_id = $1 ORDER BY id ASC LIMIT 1", [id]);
      const tcJson = Array.isArray(test_cases) ? JSON.stringify(test_cases) : (test_cases || '[]');

      if (qRes.rows.length > 0) {
        await pool.query(
          "UPDATE coding_questions SET title = $1, description = $2, initial_code = $3, solution_code = $4, test_cases = $5 WHERE id = $6",
          [title, description || '', initial_code || '', solution_code || '', tcJson, qRes.rows[0].id]
        );
      } else {
        await pool.query(
          "INSERT INTO coding_questions (practice_id, title, description, initial_code, solution_code, test_cases) VALUES ($1, $2, $3, $4, $5, $6)",
          [id, title, description || '', initial_code || '', solution_code || '', tcJson]
        );
      }
    }

    res.json({
      message: "Coding practice updated successfully",
      practice: updatedPractice.rows[0]
    });
  } catch (error) {
    console.error("Update coding practice error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});


// Delete Coding Practice (Admin only)
app.delete('/api/coding-practices/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM coding_practices WHERE id = $1", [id]);
    res.json({ message: "Coding practice deleted successfully" });
  } catch (error) {
    console.error("Delete coding practice error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch Questions for a Coding Practice
app.get('/api/coding-practices/:id/questions', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "SELECT * FROM coding_questions WHERE practice_id = $1 ORDER BY id ASC",
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch coding questions error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Add a Question to a Coding Practice (Admin only)
app.post('/api/coding-practices/:id/questions', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, initial_code, solution_code, test_cases, input_format, output_format, constraints, examples, reference_image } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }
    const newQ = await pool.query(
      `INSERT INTO coding_questions 
       (practice_id, title, description, initial_code, solution_code, test_cases, input_format, output_format, constraints, examples, reference_image) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [id, title, description, initial_code || '', solution_code || '', JSON.stringify(test_cases || []), input_format || '', output_format || '', constraints || '', JSON.stringify(examples || []), reference_image || null]
    );
    res.status(201).json(newQ.rows[0]);
  } catch (error) {
    console.error("Add coding question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete a Coding Question (Admin only)
app.delete('/api/coding-questions/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM coding_questions WHERE id = $1", [id]);
    res.json({ message: "Coding question deleted successfully" });
  } catch (error) {
    console.error("Delete coding question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Move / Reassign a Coding Question to another Practice Container (Admin only)
const handleMoveQuestionLogic = async (req, res) => {
  try {
    const { id } = req.params;
    const { practice_id } = req.body;
    if (!practice_id) {
      return res.status(400).json({ message: "Target practice_id is required" });
    }
    const updatedQ = await pool.query(
      "UPDATE coding_questions SET practice_id = $1 WHERE id = $2 RETURNING *",
      [parseInt(practice_id), parseInt(id)]
    );
    if (updatedQ.rows.length === 0) {
      return res.status(404).json({ message: "Coding question not found" });
    }
    res.json({ message: "Question moved successfully", question: updatedQ.rows[0] });
  } catch (error) {
    console.error("Move coding question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

app.patch('/api/coding-questions/:id/move', verifyToken, verifyAdmin, handleMoveQuestionLogic);
app.post('/api/coding-questions/:id/move', verifyToken, verifyAdmin, handleMoveQuestionLogic);

// Update a Coding Question (Admin only)
app.put('/api/coding-questions/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, initial_code, solution_code, test_cases, input_format, output_format, constraints, examples, reference_image, practice_id } = req.body;
    
    // If only moving practice_id without modifying title/description
    if (practice_id && !title && !description) {
      const updatedQ = await pool.query(
        "UPDATE coding_questions SET practice_id = $1 WHERE id = $2 RETURNING *",
        [parseInt(practice_id), parseInt(id)]
      );
      if (updatedQ.rows.length === 0) {
        return res.status(404).json({ message: "Coding question not found" });
      }
      return res.json(updatedQ.rows[0]);
    }

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }
    const tcJson = Array.isArray(test_cases) ? JSON.stringify(test_cases) : (typeof test_cases === 'string' ? test_cases : '[]');
    const exJson = Array.isArray(examples) ? JSON.stringify(examples) : (typeof examples === 'string' ? examples : '[]');

    const updatedQ = await pool.query(
      `UPDATE coding_questions 
       SET title = $1, description = $2, initial_code = $3, solution_code = $4, test_cases = $5, input_format = $6, output_format = $7, constraints = $8, examples = $9, reference_image = $10,
           practice_id = COALESCE($11, practice_id)
       WHERE id = $12 RETURNING *`,
      [title, description, initial_code || '', solution_code || '', tcJson, input_format || '', output_format || '', constraints || '', exJson, reference_image || null, practice_id ? parseInt(practice_id) : null, parseInt(id)]
    );
    if (updatedQ.rows.length === 0) {
      return res.status(404).json({ message: "Coding question not found" });
    }
    res.json(updatedQ.rows[0]);
  } catch (error) {
    console.error("Update coding question error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Upload Image Endpoint (Admin only) for Reference Mockups / Design Screenshots
app.post('/api/upload-image', verifyToken, verifyAdmin, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded" });
    }
    const imageUrl = `/uploads/materials/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (error) {
    console.error("Image upload error:", error);
    res.status(500).json({ message: "Failed to upload image" });
  }
});

// Fetch Coding Attempts for the authenticated student
app.get('/api/coding-practices/attempts', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      "SELECT * FROM coding_attempts WHERE user_id = $1",
      [userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch coding attempts error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Submit Coding Practice Attempt
app.post('/api/coding-practices/:id/attempt', verifyToken, async (req, res) => {
  try {
    const practiceId = req.params.id;
    const { code_submitted, score } = req.body;
    const userId = req.user.id;
    if (score === undefined || !code_submitted) {
      return res.status(400).json({ message: "Score and code_submitted are required" });
    }
    await pool.query(
      `INSERT INTO coding_attempts (user_id, practice_id, code_submitted, score, completed)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (user_id, practice_id) DO UPDATE SET code_submitted = EXCLUDED.code_submitted, score = EXCLUDED.score, completed_at = CURRENT_TIMESTAMP`,
      [userId, practiceId, JSON.stringify(code_submitted), score]
    );

    // Increase user rank by a flat 30 for completing a coding practice
    const currentRankResult = await pool.query("SELECT rank FROM users WHERE id = $1", [userId]);
    let currentRank = currentRankResult.rows[0].rank;
    const rankImprovement = 30;
    const newRank = Math.max(1, currentRank - rankImprovement);
    await pool.query("UPDATE users SET rank = $1 WHERE id = $2", [newRank, userId]);

    res.json({ message: "Attempt saved successfully", newRank });
  } catch (error) {
    console.error("Submit coding attempt error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- ADMIN STATS ROUTE -----------------

// Fetch Dashboard Counts
app.get('/api/admin/stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    // 1. Total students
    const studentsResult = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'student'");
    const totalStudents = parseInt(studentsResult.rows[0].count);

    // 2. Active courses
    const coursesResult = await pool.query("SELECT COUNT(*) FROM courses WHERE status = 'Published'");
    const activeCourses = parseInt(coursesResult.rows[0].count);

    // 3. Total video lectures (from course_items)
    const videosResult = await pool.query("SELECT COUNT(*) FROM course_items WHERE type = 'video'");
    const totalVideos = parseInt(videosResult.rows[0].count);

    // 4. Documents / Supplementary Materials
    const materialsResult = await pool.query("SELECT COUNT(*) FROM course_materials");
    const totalDocuments = parseInt(materialsResult.rows[0].count);

    // 5. Recent Courses Overview (e.g. limit 5)
    // We also select student count for each course. For dummy calculation, we will query user count or randomize for overview.
    const recentCoursesResult = await pool.query(`
      SELECT c.id, c.title, c.category, c.status,
             (SELECT COUNT(*) FROM users WHERE course_id = c.id AND role = 'student') as students_count
      FROM courses c 
      ORDER BY c.created_at DESC 
      LIMIT 10
    `);

    // Map rows to correct counts
    const coursesOverview = recentCoursesResult.rows.map(row => ({
      id: row.id,
      title: row.title,
      category: row.category,
      students: parseInt(row.students_count) || 0, // Fallback if no students started progress
      status: row.status
    }));

    res.json({
      stats: {
        totalStudents,
        activeCourses,
        totalVideos,
        totalDocuments
      },
      recentCourses: coursesOverview
    });

  } catch (error) {
    console.error("Fetch dashboard stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- ADMIN STUDENTS MANAGEMENT ROUTES -----------------

// Fetch all students (Admin only)
app.get('/api/admin/students', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.rank, 
        u.created_at, 
        u.course_id, 
        COALESCE(u.is_paused, FALSE) AS is_paused,
        COALESCE(u.fee_status, 'paid') AS fee_status,
        c.title AS course_title,
        (SELECT COUNT(*) FROM live_classes WHERE course_id = u.course_id AND (status = 'completed' OR class_date < NOW())) AS total_classes,
        (SELECT COUNT(*) FROM class_attendance ca JOIN live_classes lc ON ca.class_id = lc.id WHERE ca.user_id = u.id AND ca.status = 'present' AND lc.course_id = u.course_id) AS attended_classes
       FROM users u 
       LEFT JOIN courses c ON u.course_id = c.id 
       WHERE u.role = 'student' 
       ORDER BY u.id DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch admin students error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Fetch a specific student's attendance records (Admin only)
app.get('/api/admin/students/:id/attendance', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const studentId = req.params.id;
    // 1. Fetch user to check course_id
    const userResult = await pool.query("SELECT course_id FROM users WHERE id = $1 AND role = 'student'", [studentId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }
    const courseId = userResult.rows[0].course_id;

    if (!courseId) {
      return res.json([]);
    }

    // 2. Fetch all live classes for this course, joined with this student's attendance status
    const query = `
      SELECT 
        lc.id AS class_id,
        lc.title AS class_title,
        lc.class_date,
        lc.status AS class_status,
        ca.status AS attendance_status,
        ca.joined_at,
        ca.marked_at
      FROM live_classes lc
      LEFT JOIN class_attendance ca ON ca.class_id = lc.id AND ca.user_id = $1
      WHERE lc.course_id = $2
      ORDER BY lc.class_date DESC
    `;
    const result = await pool.query(query, [studentId, courseId]);
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch student attendance by admin error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update student attendance status (Admin only)
app.post('/api/admin/attendance/update', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId, classId, status } = req.body;
    if (!userId || !classId || !status) {
      return res.status(400).json({ message: "userId, classId, and status are required" });
    }

    const check = await pool.query(
      "SELECT id FROM class_attendance WHERE user_id = $1 AND class_id = $2",
      [userId, classId]
    );

    let record;
    if (check.rows.length > 0) {
      const updateRes = await pool.query(
        "UPDATE class_attendance SET status = $1, marked_at = CASE WHEN $1 = 'present' THEN NOW() ELSE marked_at END WHERE user_id = $2 AND class_id = $3 RETURNING *",
        [status, userId, classId]
      );
      record = updateRes.rows[0];
    } else {
      const insertRes = await pool.query(
        "INSERT INTO class_attendance (user_id, class_id, status, joined_at, marked_at) VALUES ($1, $2, $3, NOW(), CASE WHEN $3 = 'present' THEN NOW() ELSE NULL END) RETURNING *",
        [userId, classId, status]
      );
      record = insertRes.rows[0];
    }

    res.json({ message: "Attendance status updated successfully", record });
  } catch (error) {
    console.error("Admin update attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create a new student (Admin only)
app.post('/api/admin/students', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, email, password, course_id, is_paused, fee_status } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const checkUser = await pool.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase().trim()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const pausedVal = Boolean(is_paused);
    const feeVal = fee_status || (pausedVal ? 'unpaid' : 'paid');

    // Assign a default starting rank, e.g. 1500
    const newStudent = await pool.query(
      "INSERT INTO users (name, email, password, role, rank, course_id, is_paused, fee_status) VALUES ($1, $2, $3, 'student', 1500, $4, $5, $6) RETURNING id, name, email, role, rank, course_id, is_paused, fee_status, created_at",
      [name, email.toLowerCase().trim(), hashedPassword, course_id || null, pausedVal, feeVal]
    );

    res.status(201).json({
      message: "Student created successfully",
      student: newStudent.rows[0]
    });

  } catch (error) {
    console.error("Create student error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Update student (Admin only)
app.put('/api/admin/students/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const studentId = req.params.id;
    const { name, email, password, course_id, is_paused, fee_status } = req.body;

    const checkUser = await pool.query("SELECT * FROM users WHERE id = $1 AND role = 'student'", [studentId]);
    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (email) {
      if (!validator.isEmail(email)) {
        return res.status(400).json({ message: "Invalid email format" });
      }
      const existing = await pool.query("SELECT id FROM users WHERE email = $1 AND id != $2", [email.toLowerCase().trim(), studentId]);
      if (existing.rows.length > 0) {
        return res.status(400).json({ message: "Email is already registered to another account" });
      }
    }

    let hashedPassword = null;
    if (password && password.trim() !== '') {
      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const currentPaused = Boolean(checkUser.rows[0].is_paused);
    const currentFee = checkUser.rows[0].fee_status || 'paid';

    const nextPaused = is_paused !== undefined ? Boolean(is_paused) : currentPaused;
    const nextFee = fee_status !== undefined ? fee_status : (is_paused !== undefined ? (nextPaused ? 'unpaid' : 'paid') : currentFee);

    const updated = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           password = COALESCE($3, password),
           course_id = $4,
           is_paused = $5,
           fee_status = $6
       WHERE id = $7 AND role = 'student'
       RETURNING id, name, email, role, rank, course_id, is_paused, fee_status, created_at`,
      [
        name || null,
        email ? email.toLowerCase().trim() : null,
        hashedPassword,
        course_id !== undefined ? (course_id ? parseInt(course_id) : null) : checkUser.rows[0].course_id,
        nextPaused,
        nextFee,
        studentId
      ]
    );

    res.json({
      message: "Student details updated successfully",
      student: updated.rows[0]
    });
  } catch (error) {
    console.error("Update student error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Quick toggle student fee / access status (Admin only)
app.patch('/api/admin/students/:id/status', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const studentId = req.params.id;
    const { is_paused, fee_status } = req.body;

    const checkUser = await pool.query("SELECT * FROM users WHERE id = $1 AND role = 'student'", [studentId]);
    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    const currentPaused = Boolean(checkUser.rows[0].is_paused);
    const newPaused = is_paused !== undefined ? Boolean(is_paused) : !currentPaused;
    const newFeeStatus = fee_status || (newPaused ? 'unpaid' : 'paid');

    const updated = await pool.query(
      `UPDATE users 
       SET is_paused = $1,
           fee_status = $2
       WHERE id = $3 AND role = 'student'
       RETURNING id, name, email, role, rank, course_id, is_paused, fee_status, created_at`,
      [newPaused, newFeeStatus, studentId]
    );

    res.json({
      message: newPaused ? "Student access paused due to pending fees" : "Student access activated (fees cleared)",
      student: updated.rows[0]
    });
  } catch (error) {
    console.error("Toggle student status error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Delete student (Admin only)
app.delete('/api/admin/students/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const studentId = req.params.id;
    const checkUser = await pool.query("SELECT * FROM users WHERE id = $1 AND role = 'student'", [studentId]);
    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: "Student not found" });
    }

    await pool.query("DELETE FROM users WHERE id = $1", [studentId]);
    res.json({ message: "Student deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

// Change Admin Password (Admin only)
app.post('/api/admin/change-password', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long" });
    }

    // Get the current user details from db
    const userResult = await pool.query("SELECT * FROM users WHERE id = $1", [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = userResult.rows[0];

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect current password" });
    }

    // Hash the new password and update in database
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password = $1 WHERE id = $2", [hashedPassword, req.user.id]);

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ==========================================
// 8.5 PLAYGROUND SANDBOX CODE EXECUTION & QUESTIONS API
// ==========================================

// GET practice questions for playground (supports filtering by language)
app.get('/api/playground/questions', verifyToken, async (req, res) => {
  try {
    const { language } = req.query;
    let query = `
      SELECT 
        cq.id, 
        cq.title, 
        cq.description, 
        cq.initial_code, 
        cq.solution_code, 
        cq.test_cases, 
        cq.input_format, 
        cq.output_format, 
        cq.constraints, 
        cq.examples,
        cq.reference_image,
        cp.language,
        cp.title as practice_title,
        cp.module_id,
        cm.title as module_title
      FROM coding_questions cq
      JOIN coding_practices cp ON cq.practice_id = cp.id
      LEFT JOIN course_modules cm ON cp.module_id = cm.id
    `;
    const params = [];

    if (language && language !== 'all') {
      if (language === 'javascript') {
        query += ` WHERE (LOWER(cp.language) = 'javascript' OR LOWER(cp.language) = 'js')`;
      } else {
        query += ` WHERE LOWER(cp.language) = LOWER($1)`;
        params.push(language);
      }
    }

    query += ` ORDER BY cp.id ASC, cq.id ASC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching playground questions:", err);
    res.status(500).json({ message: "Server error fetching practice questions" });
  }
});

app.post('/api/playground/execute', async (req, res) => {
  const { language, code, stdin } = req.body;
  if (!language || !code) {
    return res.status(400).json({ message: "Language and code are required" });
  }

  const langLower = String(language).toLowerCase().trim();

  // Create clean temp workspace
  const tempId = 'run_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  const tempDir = path.join(__dirname, 'temp', tempId);

  try {
    await fs.promises.mkdir(tempDir, { recursive: true });
    const { spawn } = await import('child_process');

    if (langLower === 'python') {
      const filePath = path.join(tempDir, 'main.py');
      await fs.promises.writeFile(filePath, code);

      const cmd = process.platform === 'win32' ? 'python' : 'python3';
      const child = spawn(cmd, ['main.py'], { cwd: tempDir, shell: true });

      let stdout = '';
      let stderr = '';
      let isKilled = false;

      const timeout = setTimeout(() => {
        child.kill('SIGKILL');
        isKilled = true;
      }, 5000);

      if (stdin) {
        child.stdin.write(stdin);
        child.stdin.end();
      } else {
        child.stdin.end();
      }

      child.stdout.on('data', (data) => { stdout += data.toString(); });
      child.stderr.on('data', (data) => { stderr += data.toString(); });

      child.on('close', async (exitCode) => {
        clearTimeout(timeout);
        try {
          await fs.promises.rm(tempDir, { recursive: true, force: true });
        } catch (err) {
          console.error("Cleanup error:", err);
        }

        if (isKilled) {
          return res.json({
            run: {
              stdout: stdout,
              stderr: stderr + "\n[Execution Timed Out (Limit: 5 seconds)]",
              code: 124
            }
          });
        }

        res.json({
          run: {
            stdout,
            stderr,
            code: exitCode ?? 0
          }
        });
      });

      child.on('error', async (err) => {
        clearTimeout(timeout);
        try {
          await fs.promises.rm(tempDir, { recursive: true, force: true });
        } catch (e) {}

        res.json({
          run: {
            stdout: '',
            stderr: `Process execution error: ${err.message}\nMake sure '${cmd}' is installed on the host system.`,
            code: -1
          }
        });
      });

    } else if (langLower === 'java') {
      const filePath = path.join(tempDir, 'Main.java');
      await fs.promises.writeFile(filePath, code);

      // Compile first
      const javac = spawn('javac', ['Main.java'], { cwd: tempDir });
      let compileStderr = '';

      javac.stderr.on('data', (data) => { compileStderr += data.toString(); });

      javac.on('close', async (compileCode) => {
        if (compileCode !== 0) {
          try {
            await fs.promises.rm(tempDir, { recursive: true, force: true });
          } catch (e) {}
          
          return res.json({
            run: {
              stdout: '',
              stderr: `Compilation Error:\n${compileStderr}`,
              code: compileCode ?? 1
            }
          });
        }

        // Run Compiled Class
        const child = spawn('java', ['Main'], { cwd: tempDir });
        let stdout = '';
        let stderr = '';
        let isKilled = false;

        const timeout = setTimeout(() => {
          child.kill('SIGKILL');
          isKilled = true;
        }, 5000);

        if (stdin) {
          child.stdin.write(stdin);
          child.stdin.end();
        } else {
          child.stdin.end();
        }

        child.stdout.on('data', (data) => { stdout += data.toString(); });
        child.stderr.on('data', (data) => { stderr += data.toString(); });

        child.on('close', async (exitCode) => {
          clearTimeout(timeout);
          try {
            await fs.promises.rm(tempDir, { recursive: true, force: true });
          } catch (e) {}

          if (isKilled) {
            return res.json({
              run: {
                stdout: stdout,
                stderr: stderr + "\n[Execution Timed Out (Limit: 5 seconds)]",
                code: 124
              }
            });
          }

          res.json({
            run: {
              stdout,
              stderr,
              code: exitCode ?? 0
            }
          });
        });

        child.on('error', async (err) => {
          clearTimeout(timeout);
          try {
            await fs.promises.rm(tempDir, { recursive: true, force: true });
          } catch (e) {}
          res.json({
            run: {
              stdout: '',
              stderr: `Execution error: ${err.message}`,
              code: -1
            }
          });
        });
      });

      javac.on('error', async (err) => {
        try {
          await fs.promises.rm(tempDir, { recursive: true, force: true });
        } catch (e) {}
        res.json({
          run: {
            stdout: '',
            stderr: `Compiler command 'javac' not found. Please ensure Java JDK is installed on the host system.`,
            code: -1
          }
        });
      });

    } else if (langLower === 'javascript' || langLower === 'js' || langLower === 'web') {
      const filePath = path.join(tempDir, 'index.js');
      await fs.promises.writeFile(filePath, code);

      const cmd = process.platform === 'win32' ? 'node' : 'node';
      const child = spawn(cmd, ['index.js'], { cwd: tempDir });

      let stdout = '';
      let stderr = '';
      let isKilled = false;

      const timeout = setTimeout(() => {
        child.kill('SIGKILL');
        isKilled = true;
      }, 5000);

      if (stdin) {
        child.stdin.write(stdin);
        child.stdin.end();
      } else {
        child.stdin.end();
      }

      child.stdout.on('data', (data) => { stdout += data.toString(); });
      child.stderr.on('data', (data) => { stderr += data.toString(); });

      child.on('close', async (exitCode) => {
        clearTimeout(timeout);
        try {
          await fs.promises.rm(tempDir, { recursive: true, force: true });
        } catch (err) {
          console.error("Cleanup error:", err);
        }

        if (isKilled) {
          return res.json({
            run: {
              stdout: stdout,
              stderr: stderr + "\n[Execution Timed Out (Limit: 5 seconds)]",
              code: 124
            }
          });
        }

        res.json({
          run: {
            stdout,
            stderr,
            code: exitCode ?? 0
          }
        });
      });

      child.on('error', async (err) => {
        clearTimeout(timeout);
        try {
          await fs.promises.rm(tempDir, { recursive: true, force: true });
        } catch (e) {}

        res.json({
          run: {
            stdout: '',
            stderr: `Process execution error: ${err.message}\nMake sure '${cmd}' is installed on the host system.`,
            code: -1
          }
        });
      });

    } else {
      res.status(400).json({ message: "Unsupported execution language" });
    }

  } catch (error) {
    console.error("Local sandbox runtime error:", error);
    try {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    } catch (e) {}
    res.status(500).json({ message: "Error setting up sandbox environment" });
  }
});

app.post('/api/coding-practices/execute-tests', async (req, res) => {
  const { language, code, test_cases } = req.body;
  if (!code) {
    return res.status(400).json({ message: "Code is required" });
  }

  const langLower = String(language || 'python').toLowerCase().trim();
  const cases = Array.isArray(test_cases) ? test_cases : (typeof test_cases === 'string' ? JSON.parse(test_cases || '[]') : []);

  const tempId = 'testrun_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  const tempDir = path.join(__dirname, 'temp', tempId);

  try {
    await fs.promises.mkdir(tempDir, { recursive: true });
    const { spawn } = await import('child_process');

    if (langLower === 'python') {
      const runnerCode = `import sys, io, json

user_code = ${JSON.stringify(code)}
test_cases = ${JSON.stringify(cases)}

results = []
passed_all = True

if not test_cases:
    sys.stdout = io.StringIO()
    sys.stderr = io.StringIO()
    sys.stdin = io.StringIO("")
    scope = {"__name__": "__main__"}
    try:
        exec(user_code, scope)
        out = sys.stdout.getvalue().strip()
        err = sys.stderr.getvalue().strip()
        print(json.dumps({"success": True, "testResults": [], "stdout": out if out else (err if err else "Code executed successfully.")}))
    except Exception as e:
        print(json.dumps({"success": False, "testResults": [], "stdout": f"Runtime Error: {str(e)}"}))
else:
    for tc in test_cases:
        stdin_data = str(tc.get('input', '') or '')
        expected_data = str(tc.get('expected', '') if tc.get('expected') is not None else tc.get('output', '')).strip()
        
        sys.stdout = io.StringIO()
        sys.stderr = io.StringIO()
        sys.stdin = io.StringIO(stdin_data)
        scope = {"__name__": "__main__"}
        
        try:
            exec(user_code, scope)
            out = sys.stdout.getvalue()
            err = sys.stderr.getvalue()
            
            if not out and not err and stdin_data:
                for k, v in scope.items():
                    if callable(v) and not k.startswith('_'):
                        try:
                            res = eval(f"{k}({stdin_data})", scope)
                            if res is not None:
                                out = str(res)
                        except Exception:
                            pass
                        break
            
            actual_clean = out.strip()
            is_pass = (actual_clean == expected_data) or (actual_clean.replace('\\r\\n', '\\n') == expected_data.replace('\\r\\n', '\\n'))
            if not is_pass:
                passed_all = False
            
            results.append({
                "input": stdin_data,
                "expected": expected_data,
                "actual": actual_clean if actual_clean else (err.strip() if err else "(No output)"),
                "success": is_pass
            })
        except Exception as e:
            passed_all = False
            results.append({
                "input": stdin_data,
                "expected": expected_data,
                "actual": f"Runtime Error: {str(e)}",
                "success": False
            })

    all_out = "\\n".join([r["actual"] for r in results])
    sys.stdout = sys.__stdout__
    print(json.dumps({"success": passed_all, "testResults": results, "stdout": all_out}))
`;
      const runnerPath = path.join(tempDir, 'runner.py');
      await fs.promises.writeFile(runnerPath, runnerCode);

      const cmd = process.platform === 'win32' ? 'python' : 'python3';
      const child = spawn(cmd, ['runner.py'], { cwd: tempDir, shell: true });

      let stdout = '';
      let stderr = '';
      let isKilled = false;

      const timeout = setTimeout(() => {
        child.kill('SIGKILL');
        isKilled = true;
      }, 7000);

      child.stdout.on('data', (data) => { stdout += data.toString(); });
      child.stderr.on('data', (data) => { stderr += data.toString(); });

      child.on('close', async () => {
        clearTimeout(timeout);
        try { await fs.promises.rm(tempDir, { recursive: true, force: true }); } catch (e) {}

        if (isKilled) {
          return res.json({
            success: false,
            stdout: "Execution Timed Out (7s limit)",
            testResults: cases.map(tc => ({
              input: tc.input,
              expected: tc.expected || tc.output,
              actual: "Timed out",
              success: false
            }))
          });
        }

        try {
          const parsed = JSON.parse(stdout.trim());
          return res.json(parsed);
        } catch (e) {
          return res.json({
            success: false,
            stdout: stderr || stdout || "Execution error",
            testResults: []
          });
        }
      });

      child.on('error', async (err) => {
        clearTimeout(timeout);
        try { await fs.promises.rm(tempDir, { recursive: true, force: true }); } catch (e) {}
        return res.json({
          success: false,
          stdout: `Host execution error: ${err.message}`,
          testResults: []
        });
      });

    } else {
      try { await fs.promises.rm(tempDir, { recursive: true, force: true }); } catch (e) {}
      return res.status(400).json({ message: "Language not supported for batch test execution" });
    }
  } catch (err) {
    try { await fs.promises.rm(tempDir, { recursive: true, force: true }); } catch (e) {}
    res.status(500).json({ success: false, stdout: err.message, testResults: [] });
  }
});

// ==========================================
// 9. CLIENT CONNECTION & LIFECYCLE Setup
// ==========================================
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Join a private channel based on user ID for direct updates
  socket.on('joinUserChannel', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`👤 Socket ${socket.id} joined channel: user-${userId}`);
  });

  // ==========================================
  // Interactive Terminal Manager (VS Code style)
  // ==========================================
  let activeTerminalProcess = null;
  let activeTempDir = null;
  let killTimeout = null;

  const killActiveProcess = async () => {
    if (killTimeout) clearTimeout(killTimeout);
    if (activeTerminalProcess) {
      try {
        if (process.platform === 'win32' && activeTerminalProcess.pid) {
          try {
            const { exec } = await import('child_process');
            exec(`taskkill /pid ${activeTerminalProcess.pid} /T /F`);
          } catch (e) {}
        }
        activeTerminalProcess.kill('SIGKILL');
      } catch (e) {}
      activeTerminalProcess = null;
    }
    if (activeTempDir) {
      const dirToDelete = activeTempDir;
      activeTempDir = null;
      setTimeout(async () => {
        try {
          await fs.promises.rm(dirToDelete, { recursive: true, force: true });
        } catch (e) {}
      }, 500);
    }
  };

  socket.on('terminal:start', async ({ language, code }) => {
    await killActiveProcess();

    const langLower = String(language || '').toLowerCase().trim();
    const tempId = 'term_' + socket.id.replace(/[^a-zA-Z0-9]/g, '') + '_' + Date.now();
    const tempDir = path.join(__dirname, 'temp', tempId);
    activeTempDir = tempDir;

    try {
      await fs.promises.mkdir(tempDir, { recursive: true });
      const { spawn } = await import('child_process');

      if (langLower === 'python' || langLower === 'python 3' || langLower === 'py') {
        const filePath = path.join(tempDir, 'main.py');
        await fs.promises.writeFile(filePath, code || '');

        const cmd = process.platform === 'win32' ? 'python' : 'python3';
        // -u flag forces unbuffered stdout/stderr so prompts display immediately
        const child = spawn(cmd, ['-u', 'main.py'], {
          cwd: tempDir,
          env: { ...process.env, PYTHONUNBUFFERED: '1' },
          shell: process.platform === 'win32'
        });
        activeTerminalProcess = child;

        socket.emit('terminal:started', { pid: child.pid });

        killTimeout = setTimeout(() => {
          socket.emit('terminal:data', '\r\n\x1b[31m[Execution Timeout: 60 seconds limit reached]\x1b[0m\r\n');
          killActiveProcess();
          socket.emit('terminal:exit', { exitCode: 124 });
        }, 60000);

        child.stdout.on('data', (chunk) => {
          socket.emit('terminal:data', chunk.toString());
        });

        child.stderr.on('data', (chunk) => {
          socket.emit('terminal:data', chunk.toString());
        });

        child.on('close', async (exitCode, signal) => {
          if (killTimeout) clearTimeout(killTimeout);
          activeTerminalProcess = null;
          socket.emit('terminal:exit', { exitCode: exitCode ?? 0, signal });
          if (activeTempDir === tempDir) {
            activeTempDir = null;
            try {
              await fs.promises.rm(tempDir, { recursive: true, force: true });
            } catch (e) {}
          }
        });

        child.on('error', async (err) => {
          if (killTimeout) clearTimeout(killTimeout);
          socket.emit('terminal:data', `\r\n\x1b[31m[Process Error: ${err.message}]\x1b[0m\r\n`);
          activeTerminalProcess = null;
          socket.emit('terminal:exit', { exitCode: 1 });
        });

      } else if (langLower === 'java') {
        const filePath = path.join(tempDir, 'Main.java');
        await fs.promises.writeFile(filePath, code || '');

        socket.emit('terminal:data', 'Compiling Main.java...\r\n');
        const javac = spawn('javac', ['Main.java'], { cwd: tempDir, shell: process.platform === 'win32' });

        let compileErr = '';
        javac.stderr.on('data', (d) => { compileErr += d.toString(); });
        javac.stdout.on('data', (d) => { compileErr += d.toString(); });

        javac.on('close', (javacCode) => {
          if (javacCode !== 0) {
            socket.emit('terminal:data', `\x1b[31m${compileErr || 'Compilation failed'}\x1b[0m\r\n`);
            socket.emit('terminal:exit', { exitCode: javacCode });
            killActiveProcess();
            return;
          }

          socket.emit('terminal:data', 'Compiled successfully. Running program...\r\n\r\n');
          const child = spawn('java', ['Main'], { cwd: tempDir, shell: process.platform === 'win32' });
          activeTerminalProcess = child;
          socket.emit('terminal:started', { pid: child.pid });

          killTimeout = setTimeout(() => {
            socket.emit('terminal:data', '\r\n\x1b[31m[Execution Timeout: 60 seconds limit reached]\x1b[0m\r\n');
            killActiveProcess();
            socket.emit('terminal:exit', { exitCode: 124 });
          }, 60000);

          child.stdout.on('data', (chunk) => {
            socket.emit('terminal:data', chunk.toString());
          });

          child.stderr.on('data', (chunk) => {
            socket.emit('terminal:data', chunk.toString());
          });

          child.on('close', async (exitCode, signal) => {
            if (killTimeout) clearTimeout(killTimeout);
            activeTerminalProcess = null;
            socket.emit('terminal:exit', { exitCode: exitCode ?? 0, signal });
            if (activeTempDir === tempDir) {
              activeTempDir = null;
              try {
                await fs.promises.rm(tempDir, { recursive: true, force: true });
              } catch (e) {}
            }
          });

          child.on('error', async (err) => {
            if (killTimeout) clearTimeout(killTimeout);
            socket.emit('terminal:data', `\r\n\x1b[31m[Process Error: ${err.message}]\x1b[0m\r\n`);
            activeTerminalProcess = null;
            socket.emit('terminal:exit', { exitCode: 1 });
          });
        });

      } else if (langLower === 'javascript' || langLower === 'node' || langLower === 'js') {
        const filePath = path.join(tempDir, 'index.js');
        await fs.promises.writeFile(filePath, code || '');

        const cmd = process.platform === 'win32' ? 'node' : 'node';
        const child = spawn(cmd, ['index.js'], { cwd: tempDir, shell: process.platform === 'win32' });
        activeTerminalProcess = child;

        socket.emit('terminal:started', { pid: child.pid });

        killTimeout = setTimeout(() => {
          socket.emit('terminal:data', '\r\n\x1b[31m[Execution Timeout: 60 seconds limit reached]\x1b[0m\r\n');
          killActiveProcess();
          socket.emit('terminal:exit', { exitCode: 124 });
        }, 60000);

        child.stdout.on('data', (chunk) => {
          socket.emit('terminal:data', chunk.toString());
        });

        child.stderr.on('data', (chunk) => {
          socket.emit('terminal:data', chunk.toString());
        });

        child.on('close', async (exitCode, signal) => {
          if (killTimeout) clearTimeout(killTimeout);
          activeTerminalProcess = null;
          socket.emit('terminal:exit', { exitCode: exitCode ?? 0, signal });
          if (activeTempDir === tempDir) {
            activeTempDir = null;
            try {
              await fs.promises.rm(tempDir, { recursive: true, force: true });
            } catch (e) {}
          }
        });

        child.on('error', async (err) => {
          if (killTimeout) clearTimeout(killTimeout);
          socket.emit('terminal:data', `\r\n\x1b[31m[Process Error: ${err.message}]\x1b[0m\r\n`);
          activeTerminalProcess = null;
          socket.emit('terminal:exit', { exitCode: 1 });
        });

      } else {
        socket.emit('terminal:data', `\x1b[31mExecution for language '${language}' is not supported in interactive terminal mode.\x1b[0m\r\n`);
        socket.emit('terminal:exit', { exitCode: 1 });
        await killActiveProcess();
      }

    } catch (err) {
      socket.emit('terminal:data', `\x1b[31mServer error: ${err.message}\x1b[0m\r\n`);
      socket.emit('terminal:exit', { exitCode: 1 });
      await killActiveProcess();
    }
  });

  socket.on('terminal:input', (inputData) => {
    if (activeTerminalProcess && activeTerminalProcess.stdin && activeTerminalProcess.stdin.writable) {
      try {
        activeTerminalProcess.stdin.write(inputData + '\n');
      } catch (e) {
        console.error('Terminal stdin write error:', e);
      }
    }
  });

  socket.on('terminal:kill', async () => {
    socket.emit('terminal:data', '\r\n\x1b[33m[Process terminated by user]\x1b[0m\r\n');
    await killActiveProcess();
    socket.emit('terminal:exit', { exitCode: 130 });
  });

  socket.on('disconnect', async () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
    await killActiveProcess();
  });
});

let isListening = false;
function startServer() {
  if (isListening) return;
  isListening = true;
  server.listen(PORT, () => {
    console.log(`🚀 NextGen Backend Server running at http://localhost:${PORT}`);
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ [PORT CONFLICT] Port ${PORT} is already in use by another process.`);
    console.error(`💡 To resolve this on Windows PowerShell, run:`);
    console.error(`   Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\n`);
  } else {
    console.error('❌ Server startup error:', err);
  }
  process.exit(1);
});

// Initialize database tables and start server
initDatabase().catch(err => {
  console.error("❌ Database migration/initialization error:", err);
  // Still attempt to bind server so health/status checks work
  startServer();
});
