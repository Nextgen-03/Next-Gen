import pg from 'pg';
const { Pool } = pg;

const dbUrl = process.env.DATABASE_URL || "postgresql://postgres:gani%402021@localhost:5432/NextGen";

let sanitizedLiveUrl = dbUrl;
if (sanitizedLiveUrl.includes('sslmode=require')) {
  sanitizedLiveUrl = sanitizedLiveUrl.replace('sslmode=require', 'sslmode=verify-full');
}

const pool = new Pool({
  connectionString: sanitizedLiveUrl,
  ssl: dbUrl.includes('localhost') ? false : { rejectUnauthorized: false }
});

const cheatsheetContent = `# 🌐 HTML Basics Cheat Sheet: Building Web Structure

---

### 1. Basic Structure of an HTML Document
Every HTML webpage requires a standard boilerplate container that includes \`<!DOCTYPE html>\`, \`<html>\`, \`<head>\`, and \`<body>\` tags.

\`\`\`html
<!DOCTYPE html>
<html>
  <head>
    <title>My First Webpage</title>
  </head>
  <body>
    Your content goes here
  </body>
</html>
\`\`\`

* **\`<!DOCTYPE html>\`**: Tells the browser that this is an HTML5 document.
* **\`<html>\`**: The root container for all HTML elements.
* **\`<head>\`**: Contains metadata, title, and stylesheets (invisible to users).
* **\`<body>\`**: Contains visible elements like headings, paragraphs, and buttons.

---

### 2. Heading Elements (\`<h1>\` to \`<h6>\`)
HTML headings are defined with \`<h1>\` to \`<h6>\` tags. \`<h1>\` defines the most important main heading, while \`<h6>\` defines the smallest sub-heading.

\`\`\`html
<h1>Tourism</h1>
<h2>Explore Destinations</h2>
<h3>Popular Places</h3>
\`\`\`

---

### 3. Paragraph Element (\`<p>\`)
The \`<p>\` element defines a paragraph block of text. Browsers automatically add whitespace before and after paragraphs.

\`\`\`html
<p>Plan your trip wherever you want to go.</p>
\`\`\`

---

### 4. Button Element (\`<button>\`)
The \`<button>\` element creates a clickable button used to trigger user actions or forms.

\`\`\`html
<button>Get Started</button>
\`\`\`

---

## 💻 Full Web Page Example

Below is a complete, runnable HTML page combining structural tags, headings, paragraphs, and buttons:

\`\`\`html
<!DOCTYPE html>
<html>
  <head>
    <title>Tourism Landing Page</title>
  </head>
  <body>
    <h1>Tourism</h1>
    <p>Plan your trip wherever you want to go</p>
    <button>Get Started</button>
  </body>
</html>
\`\`\`
`;

const mcqQuestions = [
  {
    id: 1,
    question: "What is the correct Basic Structure of an HTML document?",
    options: [
      "<!DOCTYPE html><html><head></head><body>Your code goes here</body></html>",
      "<!DOCTYPE html><html><head>Your code goes here</head></html>"
    ],
    correct_option: 0,
    explanation: "An HTML document requires a <head> for metadata and a <body> tag where page content resides."
  },
  {
    id: 2,
    question: "The HTML h1 element is known as the ______ element.",
    options: [
      "paragraph",
      "button",
      "main heading"
    ],
    correct_option: 2,
    explanation: "<h1> defines the primary or main heading of a web page."
  },
  {
    id: 3,
    question: "Which of the following is the start tag of an HTML paragraph element?",
    options: [
      "<p>",
      "<h1>",
      "<button>"
    ],
    correct_option: 0,
    explanation: "<p> is the opening start tag for paragraphs."
  },
  {
    id: 4,
    question: "Which of the following is the start tag of an HTML button element?",
    options: [
      "<button>",
      "<p>",
      "<html>"
    ],
    correct_option: 0,
    explanation: "<button> is the start tag for clickable HTML button elements."
  }
];

async function seedHTMLCheatSheet() {
  try {
    console.log("🌱 Inserting HTML Basics Cheat Sheet into database...");
    
    // Find valid module_id
    const modRes = await pool.query("SELECT id FROM course_modules ORDER BY id ASC LIMIT 1");
    if (modRes.rows.length === 0) {
      console.log("⚠️ No course modules found in database.");
      return;
    }
    const moduleId = modRes.rows[0].id;

    await pool.query(
      `INSERT INTO course_subtopics (module_id, title, display_order, video_url, cheatsheet_content, mcq_questions)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        moduleId,
        'HTML Basics: Structure, Headings, Paragraphs & Buttons',
        1,
        'https://www.youtube.com/embed/mJgBOIoGihA',
        cheatsheetContent,
        JSON.stringify(mcqQuestions)
      ]
    );

    console.log("✅ HTML Basics Cheat Sheet & MCQ questions added successfully!");
  } catch (err) {
    console.error("❌ Error seeding HTML cheat sheet:", err.message);
  } finally {
    await pool.end();
  }
}

seedHTMLCheatSheet();
