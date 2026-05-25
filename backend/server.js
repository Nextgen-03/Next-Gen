import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import pg from 'pg';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { fileURLToPath } from 'url';
import http from 'http';
import { Server } from 'socket.io';

const { Pool } = pg;

// ==========================================
// 1. APP & SERVER INITIALIZATION
// ==========================================
const app = express();
const server = http.createServer(app);

// Configure allowed CORS origins from env file
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(origin => origin.trim())
  : "*";

// Setup Socket.io for real-time notifications/updates
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'nextgen_jwt_secret_key_2026';

// Get __dirname equivalent in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==========================================
// 2. MIDDLEWARE CONFIGURATION
// ==========================================
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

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
const isLocal = process.env.DATABASE_URL && (process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1'));
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

pool.connect()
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

     // Alter course_materials to support module_id
     await pool.query(`
       ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS module_id INTEGER REFERENCES course_modules(id) ON DELETE CASCADE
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
 
     console.log("✅ Database tables migration completed successfully");

    // Run Data Seeding
    await seedInitialData();

  } catch (error) {
    console.error("❌ Database migration/initialization error:", error);
  }
};

// ==========================================
// 5. DATABASE SEEDING
// ==========================================
const seedInitialData = async () => {
  try {
    // 1. Seed Default Admin User
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@nextgen.com").toLowerCase().trim();
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123";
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
    const reviewCheck = await pool.query("SELECT COUNT(*) FROM reviews");
    if (parseInt(reviewCheck.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO reviews (name, role, comment, avatar, rating, status)
        VALUES 
          ('Sarah Johnson', 'Data Scientist at TechCorp', 'This platform transformed my career. The AI courses are exceptionally well-structured and practical.', 'https://randomuser.me/api/portraits/women/44.jpg', 5, 'approved'),
          ('Michael Chen', 'Software Engineer', 'The best machine learning curriculum I have found online. The projects are real-world applicable.', 'https://randomuser.me/api/portraits/men/32.jpg', 5, 'approved'),
          ('Emily Davis', 'AI Researcher', 'Incredible depth in the neural network modules. The visual explanations make complex topics easy to grasp.', 'https://randomuser.me/api/portraits/women/68.jpg', 4, 'approved')
      `);
      console.log("✅ Seeded student reviews");
    }

    // 5. Seed Assessments & Materials linked to modules
    const courseResult = await pool.query("SELECT id FROM courses WHERE title = $1 LIMIT 1", ["Generative AI Fundamentals"]);
    const genAiCourseId = courseResult.rows.length > 0 ? courseResult.rows[0].id : null;
 
    let mod1Id = null;
    let mod2Id = null;
    if (genAiCourseId) {
      const modulesResult = await pool.query("SELECT id FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC", [genAiCourseId]);
      if (modulesResult.rows.length > 0) mod1Id = modulesResult.rows[0].id;
      if (modulesResult.rows.length > 1) mod2Id = modulesResult.rows[1].id;
    }
 
    const assessmentCheck = await pool.query("SELECT COUNT(*) FROM assessments");
    if (parseInt(assessmentCheck.rows[0].count) === 0 && genAiCourseId && mod1Id && mod2Id) {
      await pool.query(`
        INSERT INTO assessments (title, questions, duration, difficulty, icon, color, course_id, module_id)
        VALUES 
          ('Machine Learning Fundamentals', 40, '60 mins', 'Intermediate', 'bi-journal-check', 'primary', $1, $3),
          ('Python for Data Science', 25, '45 mins', 'Beginner', 'bi-file-earmark-code', 'success', $1, $2),
          ('Advanced Neural Networks', 50, '90 mins', 'Advanced', 'bi-diagram-3', 'danger', $1, $3),
          ('NLP Algorithms', 30, '50 mins', 'Intermediate', 'bi-chat-dots', 'warning', $1, $2)
      `, [genAiCourseId, mod1Id, mod2Id]);
      console.log("✅ Seeded assessments");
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
 
      await pool.query(`
        INSERT INTO live_classes (course_id, title, meeting_link, class_date, status, module_id)
        VALUES 
          ($1, 'Generative AI Kickoff Session', 'https://meet.google.com/abc-defg-hij', $2, 'upcoming', $3),
          ($1, 'Advanced RAG Workshop & Q&A', 'https://meet.google.com/xyz-qwert-yui', $4, 'upcoming', $5)
      `, [genAiCourseId, tomorrow, mod1Id, nextWeek, mod2Id]);
      console.log("✅ Seeded default live classes");
    }

    // 7. Seed Assessment Questions
    const questionsCheck = await pool.query("SELECT COUNT(*) FROM assessment_questions");
    if (parseInt(questionsCheck.rows[0].count) === 0) {
      const mlAssResult = await pool.query("SELECT id FROM assessments WHERE title = 'Machine Learning Fundamentals' LIMIT 1");
      if (mlAssResult.rows.length > 0) {
        const assId = mlAssResult.rows[0].id;
        await pool.query(`
          INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
          VALUES 
            ($1, 'What is the primary goal of Supervised Learning?', '["To predict outcomes based on labeled training data", "To find hidden patterns in unlabeled data", "To allow an agent to learn via rewards", "To compress data dimensions"]', 0),
            ($1, 'Which of the following is a classic classification algorithm?', '["Linear Regression", "Logistic Regression", "K-Means Clustering", "Principal Component Analysis"]', 1),
            ($1, 'What does Overfitting mean?', '["Model performs poorly on both training and test data", "Model learns training data noise too well, causing poor generalization on test data", "Model performs exceptionally on test data but poor on training", "Model training is too fast"]', 1),
            ($1, 'What metric is commonly used to evaluate classification performance?', '["Mean Squared Error (MSE)", "Mean Absolute Error (MAE)", "R-squared", "F1 Score / Accuracy"]', 3),
            ($1, 'What is the purpose of a validation dataset?', '["To train model weights", "To tune hyperparameters and prevent overfitting", "To perform final testing before deployment", "To clean up missing values"]', 1)
        `, [assId]);
      }

      const pyAssResult = await pool.query("SELECT id FROM assessments WHERE title = 'Python for Data Science' LIMIT 1");
      if (pyAssResult.rows.length > 0) {
        const assId = pyAssResult.rows[0].id;
        await pool.query(`
          INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
          VALUES 
            ($1, 'Which library is standard for data manipulation and analysis in Python?', '["matplotlib", "pandas", "scipy", "requests"]', 1),
            ($1, 'What is the difference between a list and a tuple in Python?', '["Lists are mutable, tuples are immutable", "Lists are immutable, tuples are mutable", "Lists cannot contain duplicates", "Tuples cannot be indexed"]', 0),
            ($1, 'How do you create a 2D array in NumPy?', '["np.array([[1,2],[3,4]])", "np.matrix(1,2,3,4)", "np.list(1,2,3,4)", "np.dimension(2)"]', 0),
            ($1, 'Which method is used to load a CSV file into a pandas DataFrame?', '["pd.load_csv()", "pd.read_csv()", "pd.open_csv()", "pd.csv_import()"]', 1),
            ($1, 'What does the standard Python function "lambda" define?', '["A compiler flag", "A package manager script", "An anonymous inline function", "A standard output stream"]', 2)
        `, [assId]);
      }

      const nnAssResult = await pool.query("SELECT id FROM assessments WHERE title = 'Advanced Neural Networks' LIMIT 1");
      if (nnAssResult.rows.length > 0) {
        const assId = nnAssResult.rows[0].id;
        await pool.query(`
          INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
          VALUES 
            ($1, 'What activation function is typically used in the hidden layers of modern deep networks?', '["Sigmoid", "Tanh", "ReLU (Rectified Linear Unit)", "Step Function"]', 2),
            ($1, 'What does Backpropagation compute?', '["The learning rate value", "The gradients of the loss function with respect to weights", "The weights of the network directly", "The training dataset size"]', 1),
            ($1, 'What is the role of dropout in a neural network?', '["To speed up calculation by deleting nodes permanently", "To act as a regularization technique by randomly deactivating nodes during training", "To convert output into probability distributions", "To increase training rate"]', 1),
            ($1, 'Which optimizer combines momentum and RMSprop gradient scaling?', '["SGD (Stochastic Gradient Descent)", "Adagrad", "Adam", "Adadelta"]', 2),
            ($1, 'What is a Vanishing Gradient problem?', '["Gradients grow exponentially during backprop", "Gradients shrink to zero in early layers, slowing or halting training", "Weights become zero", "Loss increases to infinity"]', 1)
        `, [assId]);
      }

      const nlpAssResult = await pool.query("SELECT id FROM assessments WHERE title = 'NLP Algorithms' LIMIT 1");
      if (nlpAssResult.rows.length > 0) {
        const assId = nlpAssResult.rows[0].id;
        await pool.query(`
          INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
          VALUES 
            ($1, 'Which model architecture introduced the Self-Attention mechanism?', '["RNN (Recurrent Neural Network)", "LSTM", "Transformer", "CNN"]', 2),
            ($1, 'What does Tokenization do in NLP?', '["Calculates lexical diversity", "Splits text into smaller units like words or subwords", "Assigns tags to nouns and verbs", "Compresses documents to binary bytes"]', 1),
            ($1, 'What is the primary benefit of Word Embeddings like Word2Vec?', '["They compress files by 50%", "They map words to high-dimensional vectors representing semantic similarity", "They spelling-check text input", "They parse syntax trees"]', 1),
            ($1, 'What problem does attention address in sequence-to-sequence models?', '["Memory constraints on GPU", "Information loss when compressing long sequences into single vectors", "HTML style sheets formatting", "Database search indexes speed"]', 1),
            ($1, 'What does BLEU score measure?', '["NLP compiler speed", "The translation quality of machine translation models compared to reference human translations", "Model weight counts", "Text compression ratios"]', 1)
        `, [assId]);
      }
      console.log("✅ Seeded assessment questions");
    }


  } catch (error) {
    console.error("❌ Data seeding error:", error);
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

  if (!token) {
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
      { expiresIn: '7d' }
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

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        rank: user.rank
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
    const userResult = await pool.query("SELECT id, name, email, role, rank FROM users WHERE id = $1", [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(userResult.rows[0]);
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ----------------- COURSE ROUTES -----------------

// Fetch All Courses
app.get('/api/courses', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM courses ORDER BY created_at DESC");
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

    // Fetch basic course info
    const courseResult = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseResult.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    const course = courseResult.rows[0];

    // Fetch modules
    const modulesResult = await pool.query(
      "SELECT * FROM course_modules WHERE course_id = $1 ORDER BY display_order ASC",
      [courseId]
    );

    // For each module, fetch its items, live classes, cheat sheets, and assessments
    const modules = [];
    for (const mod of modulesResult.rows) {
      const itemsResult = await pool.query(
        "SELECT * FROM course_items WHERE module_id = $1 ORDER BY display_order ASC",
        [mod.id]
      );
      
      const liveClassesResult = await pool.query(
        "SELECT * FROM live_classes WHERE module_id = $1 ORDER BY class_date ASC",
        [mod.id]
      );
 
      const materialsResult = await pool.query(
        "SELECT * FROM course_materials WHERE module_id = $1 ORDER BY created_at DESC",
        [mod.id]
      );
 
      const assessmentsResult = await pool.query(
        "SELECT * FROM assessments WHERE module_id = $1 ORDER BY id ASC",
        [mod.id]
      );
 
      modules.push({
        ...mod,
        items: itemsResult.rows,
        live_classes: liveClassesResult.rows,
        materials: materialsResult.rows,
        assessments: assessmentsResult.rows
      });
    }
 
    // Fetch course-level fallback materials
    const materialsResult = await pool.query(
      "SELECT * FROM course_materials WHERE course_id = $1 ORDER BY created_at DESC",
      [courseId]
    );
 
    res.json({
      ...course,
      modules,
      materials: materialsResult.rows
    });

  } catch (error) {
    console.error("Fetch course details error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Course (Admin only)
app.post('/api/courses', verifyToken, verifyAdmin, upload.single('thumbnail'), async (req, res) => {
  try {
    const { title, description, category, difficulty } = req.body;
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
    const { title, display_order } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Module title is required" });
    }

    const courseCheck = await pool.query("SELECT * FROM courses WHERE id = $1", [courseId]);
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ message: "Course not found" });
    }

    const newModule = await pool.query(
      "INSERT INTO course_modules (course_id, title, display_order) VALUES ($1, $2, $3) RETURNING *",
      [courseId, title, display_order || 0]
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
    const { title, type, module_id } = req.body;
    let url = null;
 
    if (req.file) {
      url = `/uploads/materials/${req.file.filename}`;
    } else {
      return res.status(400).json({ message: "File upload is required" });
    }
 
    if (!title || !type) {
      return res.status(400).json({ message: "Title and type (ppt/cheatsheet/code) are required" });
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
      "INSERT INTO course_materials (course_id, title, type, url, module_id) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [courseId, title, type, url, resolvedModuleId]
    );
 
    res.status(201).json({
      message: "Material uploaded successfully",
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
      "SELECT * FROM live_classes WHERE course_id = $1 ORDER BY class_date ASC",
      [courseId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Fetch live classes error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Create Live Class for a Course (Admin only)
app.post('/api/courses/:courseId/live-classes', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, meeting_link, class_date, module_id } = req.body;
 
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
      `INSERT INTO live_classes (course_id, title, meeting_link, class_date, module_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [courseId, title, meeting_link, class_date, resolvedModuleId]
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

// ----------------- ASSESSMENTS ROUTES -----------------

// Fetch All Assessments
app.get('/api/assessments', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM assessments ORDER BY id ASC");
    res.json(result.rows);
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
      "SELECT * FROM assessments WHERE course_id = $1 ORDER BY id ASC",
      [courseId]
    );
    res.json(result.rows);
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

// Fetch Questions for an Assessment
app.get('/api/assessments/:id/questions', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "SELECT * FROM assessment_questions WHERE assessment_id = $1 ORDER BY id ASC",
      [id]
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
    const { question, options, correct_option } = req.body;

    if (!question || !options || correct_option === undefined) {
      return res.status(400).json({ message: "Question, options, and correct_option index are required" });
    }

    const check = await pool.query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: "Assessment not found" });
    }

    // options can be passed as an array, store it as JSON string/JSONB
    const newQ = await pool.query(
      `INSERT INTO assessment_questions (assessment_id, question, options, correct_option)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [id, question, JSON.stringify(options), parseInt(correct_option)]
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
             (SELECT COUNT(DISTINCT user_id) FROM student_progress sp 
              JOIN course_items ci ON sp.item_id = ci.id
              JOIN course_modules cm ON ci.module_id = cm.id
              WHERE cm.course_id = c.id) as students_count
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

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Initialize database tables and seed data, then launch the HTTP/Socket.io server
initDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`🚀 NextGen Backend Server running at http://localhost:${PORT}`);
  });
});
