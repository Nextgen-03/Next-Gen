import psycopg2
import json

# PostgreSQL connection string
DB_URL = "postgresql://postgres:gani%402021@localhost:5432/NextGen"

cheat_sheet_html = """
<div class="container py-3 px-1">

  <!-- Header Banner -->
  <div class="p-4 mb-4 rounded-4 text-white shadow-sm" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-left: 5px solid #0284c7;">
    <div class="d-flex align-items-center gap-2 mb-1">
      <span className="badge bg-info text-dark font-monospace text-uppercase px-2.5 py-1 fw-bold" style="font-size: 0.72rem; letter-spacing: 0.8px;">BOOTSTRAP GRID SYSTEM</span>
      <span className="badge bg-success-subtle text-success fw-bold px-2.5 py-1 rounded-pill" style="font-size: 0.72rem;">INTERACTIVE CHEAT SHEET</span>
    </div>
    <h3 className="fw-bold mb-1 text-white">Introduction to Responsive Web Design | Cheat Sheet</h3>
    <p className="text-secondary small mb-0">Master the Bootstrap 12-Column Grid System, Containers, Rows, and Multi-Column Responsive Layouts.</p>
  </div>

  <!-- 1. Bootstrap Grid System Overview -->
  <div className="card mb-4 border-0 shadow-sm rounded-4 overflow-hidden">
    <div className="card-header bg-dark text-white p-3 d-flex align-items-center justify-content-between">
      <h5 className="fw-bold mb-0 text-white fs-6 d-flex align-items-center gap-2">
        <span className="badge bg-primary rounded-circle">1</span> 1. Bootstrap Grid System
      </h5>
      <span className="badge bg-primary-subtle text-primary font-monospace" style="font-size: 0.75rem;">12-COLUMN SYSTEM</span>
    </div>
    <div className="card-body p-4 bg-white">
      <p className="text-dark fs-6 mb-3">
        The <strong>Bootstrap Grid System</strong> is a collection of reusable code snippets used to create responsive web layouts across screens of all sizes. It is built using <strong>containers</strong>, <strong>rows</strong>, and <strong>columns</strong>.
      </p>

      <div className="p-3 mb-4 rounded-3 border-start border-4 border-info" style="background-color: #f8fafc;">
        <h6 className="fw-bold text-dark mb-1"><i className="bi bi-info-circle-fill text-info me-2"></i>12 Column Grid Rule</h6>
        <p className="small text-secondary mb-0">
          Bootstrap layouting divides the available horizontal screen width into <strong>12 equal columns</strong>. You can configure elements to span anywhere from 1 to 12 columns.
        </p>
      </div>

      <div className="row g-3 mb-4">
        <!-- 1.1 Container -->
        <div className="col-md-4">
          <div className="h-100 p-3 rounded-3 border bg-light">
            <h6 className="fw-bold text-primary mb-2"><i className="bi bi-box me-1"></i> 1.1 Container</h6>
            <p className="small text-secondary mb-2">The main wrapper that holds rows and columns on the page.</p>
            <div className="bg-dark text-light p-2 rounded font-monospace small">
              &lt;div class="container"&gt;&lt;/div&gt;
            </div>
          </div>
        </div>

        <!-- 1.2 Row -->
        <div className="col-md-4">
          <div className="h-100 p-3 rounded-3 border bg-light">
            <h6 className="fw-bold text-success mb-2"><i className="bi bi-layout-three-columns me-1"></i> 1.2 Row</h6>
            <p className="small text-secondary mb-2">A flex container that wraps and aligns all column elements horizontally.</p>
            <div className="bg-dark text-light p-2 rounded font-monospace small">
              &lt;div class="row"&gt;&lt;/div&gt;
            </div>
          </div>
        </div>

        <!-- 1.3 Column -->
        <div className="col-md-4">
          <div className="h-100 p-3 rounded-3 border bg-light">
            <h6 className="fw-bold text-warning mb-2"><i className="bi bi-grid-3x3-gap me-1"></i> 1.3 Column</h6>
            <p className="small text-secondary mb-2">Direct children of rows containing actual website content.</p>
            <div className="bg-dark text-light p-2 rounded font-monospace small">
              &lt;div class="col-12"&gt;&lt;/div&gt;
            </div>
          </div>
        </div>
      </div>

      <!-- Note Callout -->
      <div className="alert alert-warning border-start border-4 border-warning shadow-2xs rounded-3 p-3">
        <div className="fw-bold text-dark mb-1"><i className="bi bi-exclamation-triangle-fill text-warning me-2"></i> Important Note on <code>col-*</code> Spans</div>
        <ul className="small mb-0 ps-3 text-secondary">
          <li>If a Bootstrap column has class name <code>col-12</code>, it occupies <strong>100% of the width</strong> available inside the row.</li>
          <li>The Bootstrap class name format <code>col-*</code> indicates the number of grid columns out of 12 (range of <strong>1 to 12</strong>, e.g., <code>col-1</code>, <code>col-5</code>, <code>col-8</code>).</li>
        </ul>
      </div>
    </div>
  </div>

  <!-- Interactive Question 1 (Grid System Components) -->
  <div className="card mb-4 border-0 shadow-sm rounded-4 overflow-hidden">
    <div className="card-header bg-dark text-white p-3 d-flex align-items-center justify-content-between">
      <h6 className="fw-bold mb-0 text-white fs-6">
        <i className="bi bi-patch-question-fill text-warning me-2"></i> Question 1 of 2: Bootstrap Grid Components
      </h6>
      <span className="badge bg-warning text-dark fw-bold">INTERACTIVE MCQ</span>
    </div>
    <div className="card-body p-4 bg-white" id="q1-container">
      <h6 className="fw-bold text-dark mb-3">Which Bootstrap class name is used to create a container element that wraps all rows and columns in the grid system?</h6>

      <div className="d-flex flex-column gap-2 mb-3">
        <button type="button" onclick="checkQ1(0)" id="q1-opt-0" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>A) <code>grid-container</code></span>
          <span id="q1-badge-0"></span>
        </button>

        <button type="button" onclick="checkQ1(1)" id="q1-opt-1" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>B) <code>container</code></span>
          <span id="q1-badge-1"></span>
        </button>

        <button type="button" onclick="checkQ1(2)" id="q1-opt-2" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>C) <code>row-wrapper</code></span>
          <span id="q1-badge-2"></span>
        </button>

        <button type="button" onclick="checkQ1(3)" id="q1-opt-3" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>D) <code>bootstrap-grid</code></span>
          <span id="q1-badge-3"></span>
        </button>
      </div>

      <div id="q1-explanation" class="alert alert-success d-none rounded-3 p-3 mt-3">
        <div className="fw-bold mb-1"><i className="bi bi-check-circle-fill me-2"></i> Correct Answer: B) <code>container</code></div>
        <div className="small">The Bootstrap class <code>container</code> is used as the top-level wrapper element that holds rows and columns.</div>
      </div>
    </div>
  </div>

  <!-- 2. Creating Multiple Column Layouts -->
  <div className="card mb-4 border-0 shadow-sm rounded-4 overflow-hidden">
    <div className="card-header bg-dark text-white p-3 d-flex align-items-center justify-content-between">
      <h5 className="fw-bold mb-0 text-white fs-6 d-flex align-items-center gap-2">
        <span className="badge bg-primary rounded-circle">2</span> 2. Creating Multiple Column Layouts
      </h5>
      <span className="badge bg-info-subtle text-info font-monospace" style="font-size: 0.75rem;">LAYOUT VARIATIONS</span>
    </div>
    <div className="card-body p-4 bg-white">
      <p className="text-dark fs-6 mb-3">
        By varying column width numbers inside a row (such as <code>col-12</code>, <code>col-8</code>, <code>col-4</code>, or <code>col-6</code>), you can create single-column, two-column, or multi-column layouts.
      </p>

      <div className="table-responsive mb-4">
        <table className="table table-bordered align-middle">
          <thead className="table-dark">
            <tr>
              <th style="width: 25%;">Layout Type</th>
              <th style="width: 35%;">Column Class Combination</th>
              <th style="width: 40%;">Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span className="badge bg-secondary">One Column</span></td>
              <td><code>&lt;div class="col-12"&gt;</code></td>
              <td>Spans all 12 grid columns (100% full width).</td>
            </tr>
            <tr>
              <td><span className="badge bg-primary">Two Column (Asymmetric)</span></td>
              <td><code>&lt;div class="col-8"&gt;</code> & <code>&lt;div class="col-4"&gt;</code></td>
              <td>8 columns for main content + 4 columns for sidebar (Total 8 + 4 = 12).</td>
            </tr>
            <tr>
              <td><span className="badge bg-info text-dark">Two Column (Equal)</span></td>
              <td><code>&lt;div class="col-6"&gt;</code> & <code>&lt;div class="col-6"&gt;</code></td>
              <td>Two equal 50% width columns (Total 6 + 6 = 12).</td>
            </tr>
            <tr>
              <td><span className="badge bg-success">Three Column (Equal)</span></td>
              <td><code>&lt;div class="col-4"&gt;</code> x 3</td>
              <td>Three equal 33.3% width columns (Total 4 + 4 + 4 = 12).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Code Sandbox Demo 1: One Column Grid Layout -->
      <div className="card border rounded-3 overflow-hidden mb-4">
        <div className="card-header bg-slate-900 text-white p-3 d-flex justify-content-between align-items-center" style="background-color: #0f172a;">
          <span className="font-monospace small text-info"><i className="bi bi-code-square me-1"></i> Demo Code 1: One Column Layout (col-12)</span>
          <button type="button" onclick="runDemo1()" class="btn btn-success btn-sm fw-bold px-3 py-1">
            <i className="bi bi-play-fill me-1"></i> Run Code
          </button>
        </div>
        <div className="card-body p-0">
          <textarea id="demo1-code" class="form-control font-monospace bg-dark text-light border-0 p-3" rows="6" style="font-size: 0.85rem; border-radius: 0;">
<div class="container">
  <div class="row">
    <div class="col-12 bg-primary text-white p-3 rounded">
      <h1>Taj Mahal</h1>
      <p>The Taj Mahal is an ivory-white marble mausoleum on the southern bank of the Yamuna river in Agra.</p>
    </div>
  </div>
</div>
          </textarea>
        </div>
        <div className="card-footer bg-light p-3 border-top">
          <div className="small fw-bold text-secondary mb-2">Live Output Preview:</div>
          <div id="demo1-output" class="p-3 bg-white border rounded">
            <div class="container">
              <div class="row">
                <div class="col-12 bg-primary text-white p-3 rounded">
                  <h3 class="fw-bold mb-1">Taj Mahal</h3>
                  <p class="mb-0">The Taj Mahal is an ivory-white marble mausoleum on the southern bank of the Yamuna river in Agra.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Code Sandbox Demo 2: Two Column Grid Layout -->
      <div className="card border rounded-3 overflow-hidden">
        <div className="card-header bg-slate-900 text-white p-3 d-flex justify-content-between align-items-center" style="background-color: #0f172a;">
          <span className="font-monospace small text-info"><i className="bi bi-code-square me-1"></i> Demo Code 2: Two Column Layout (col-8 & col-4)</span>
          <button type="button" onclick="runDemo2()" class="btn btn-success btn-sm fw-bold px-3 py-1">
            <i className="bi bi-play-fill me-1"></i> Run Code
          </button>
        </div>
        <div className="card-body p-0">
          <textarea id="demo2-code" class="form-control font-monospace bg-dark text-light border-0 p-3" rows="7" style="font-size: 0.85rem; border-radius: 0;">
<div class="container">
  <div class="row">
    <div class="col-8 bg-info text-dark p-3 rounded">
      <h3>Main Section (col-8)</h3>
      <p>The Taj Mahal is an ivory-white marble mausoleum.</p>
    </div>
    <div class="col-4 bg-secondary text-white p-3 rounded">
      <h3>Sidebar (col-4)</h3>
      <p>Location: Agra, India</p>
    </div>
  </div>
</div>
          </textarea>
        </div>
        <div className="card-footer bg-light p-3 border-top">
          <div className="small fw-bold text-secondary mb-2">Live Output Preview:</div>
          <div id="demo2-output" class="p-3 bg-white border rounded">
            <div class="container">
              <div class="row">
                <div class="col-8 bg-info text-dark p-3 rounded">
                  <h5 class="fw-bold mb-1">Main Section (col-8)</h5>
                  <p class="mb-0 small">The Taj Mahal is an ivory-white marble mausoleum on the southern bank of the Yamuna river.</p>
                </div>
                <div class="col-4 bg-secondary text-white p-3 rounded">
                  <h5 class="fw-bold mb-1">Sidebar (col-4)</h5>
                  <p class="mb-0 small">Location: Agra, India</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Interactive Question 2 (Column Spanning Math) -->
  <div className="card mb-4 border-0 shadow-sm rounded-4 overflow-hidden">
    <div className="card-header bg-dark text-white p-3 d-flex align-items-center justify-content-between">
      <h6 className="fw-bold mb-0 text-white fs-6">
        <i className="bi bi-patch-question-fill text-warning me-2"></i> Question 2 of 2: Grid Column Widths
      </h6>
      <span className="badge bg-warning text-dark fw-bold">INTERACTIVE MCQ</span>
    </div>
    <div className="card-body p-4 bg-white" id="q2-container">
      <h6 className="fw-bold text-dark mb-3">If an HTML element has class name <code>col-12</code>, how much width does it occupy inside the row container?</h6>

      <div className="d-flex flex-column gap-2 mb-3">
        <button type="button" onclick="checkQ2(0)" id="q2-opt-0" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>A) 50% of the available width</span>
          <span id="q2-badge-0"></span>
        </button>

        <button type="button" onclick="checkQ2(1)" id="q2-opt-1" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>B) 100% of the available width inside the row</span>
          <span id="q2-badge-1"></span>
        </button>

        <button type="button" onclick="checkQ2(2)" id="q2-opt-2" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>C) 12 pixels fixed width</span>
          <span id="q2-badge-2"></span>
        </button>

        <button type="button" onclick="checkQ2(3)" id="q2-opt-3" class="btn btn-outline-secondary text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all">
          <span>D) 12% of the available width</span>
          <span id="q2-badge-3"></span>
        </button>
      </div>

      <div id="q2-explanation" class="alert alert-success d-none rounded-3 p-3 mt-3">
        <div className="fw-bold mb-1"><i className="bi bi-check-circle-fill me-2"></i> Correct Answer: B) 100% of the available width inside the row</div>
        <div className="small">Since Bootstrap uses a 12-column grid system, <code>col-12</code> takes up all 12 columns, spanning the full 100% width of the row.</div>
      </div>
    </div>
  </div>

</div>

<!-- Interactive JavaScript Logic -->
<script>
  function checkQ1(selectedIdx) {
    const correctIdx = 1;
    for (let i = 0; i < 4; i++) {
      const btn = document.getElementById('q1-opt-' + i);
      const badge = document.getElementById('q1-badge-' + i);
      btn.className = "btn text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all ";
      
      if (i === correctIdx) {
        btn.className += "btn-success border-success text-white fw-bold";
        badge.innerHTML = '<span class="badge bg-white text-success fw-bold">✓ Correct</span>';
      } else if (i === selectedIdx) {
        btn.className += "btn-danger border-danger text-white";
        badge.innerHTML = '<span class="badge bg-white text-danger fw-bold">✕ Incorrect</span>';
      } else {
        btn.className += "btn-outline-secondary opacity-50";
        badge.innerHTML = '';
      }
    }
    document.getElementById('q1-explanation').classList.remove('d-none');
  }

  function checkQ2(selectedIdx) {
    const correctIdx = 1;
    for (let i = 0; i < 4; i++) {
      const btn = document.getElementById('q2-opt-' + i);
      const badge = document.getElementById('q2-badge-' + i);
      btn.className = "btn text-start p-3 rounded-3 d-flex justify-content-between align-items-center transition-all ";
      
      if (i === correctIdx) {
        btn.className += "btn-success border-success text-white fw-bold";
        badge.innerHTML = '<span class="badge bg-white text-success fw-bold">✓ Correct</span>';
      } else if (i === selectedIdx) {
        btn.className += "btn-danger border-danger text-white";
        badge.innerHTML = '<span class="badge bg-white text-danger fw-bold">✕ Incorrect</span>';
      } else {
        btn.className += "btn-outline-secondary opacity-50";
        badge.innerHTML = '';
      }
    }
    document.getElementById('q2-explanation').classList.remove('d-none');
  }

  function runDemo1() {
    const code = document.getElementById('demo1-code').value;
    document.getElementById('demo1-output').innerHTML = code;
  }

  function runDemo2() {
    const code = document.getElementById('demo2-code').value;
    document.getElementById('demo2-output').innerHTML = code;
  }
</script>
"""

conn = psycopg2.connect(DB_URL)
cursor = conn.cursor()

# 1. Find live class or module to associate
cursor.execute("SELECT id FROM live_classes ORDER BY id ASC LIMIT 1")
live_class_id = cursor.fetchone()[0]

cursor.execute("SELECT id FROM course_modules WHERE title ILIKE '%responsive%' OR title ILIKE '%web%' LIMIT 1")
mod_row = cursor.fetchone()
module_id = mod_row[0] if mod_row else 46

title = "Introduction to Responsive Web Design | Cheat Sheet"

# Insert or update
cursor.execute("SELECT id FROM course_materials WHERE title = %s", (title,))
existing = cursor.fetchone()

if existing:
    cursor.execute("""
        UPDATE course_materials 
        SET content = %s, type = 'cheatsheet', module_id = %s, live_class_id = %s 
        WHERE id = %s
    """, (cheat_sheet_html, module_id, live_class_id, existing[0]))
    print(f"Updated Cheat Sheet material #{existing[0]}")
else:
    cursor.execute("""
        INSERT INTO course_materials (course_id, module_id, live_class_id, title, content, type, created_at)
        VALUES (16, %s, %s, %s, %s, 'cheatsheet', NOW())
        RETURNING id
    """, (module_id, live_class_id, title, cheat_sheet_html))
    new_id = cursor.fetchone()[0]
    print(f"Inserted new Cheat Sheet material #{new_id}")

conn.commit()
cursor.close()
conn.close()
