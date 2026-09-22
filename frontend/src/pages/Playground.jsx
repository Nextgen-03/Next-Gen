import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import axios from 'axios';
import { API_URL } from '../config';
import './Playground.css';

const LANGUAGES = {
  web: { name: 'HTML/CSS/JS', extension: 'html', monacoLang: 'html' },
  python: { name: 'Python 3', extension: 'py', monacoLang: 'python', pistonLang: 'python', version: '3.10.0' },
  java: { name: 'Java 15 (OpenJDK)', extension: 'java', monacoLang: 'java', pistonLang: 'java', version: '15.0.2' }
};

const WEB_TEMPLATES = {
  blank: {
    html: `<!-- NextGen HTML Sandbox -->\n<div class="container py-5 text-center">\n  <h1 class="display-4 fw-bold mb-3">Live Sandbox</h1>\n  <p class="lead text-secondary">Start editing HTML, CSS, or JS tabs to see changes here.</p>\n  <i class="bi bi-rocket-takeoff-fill display-1 text-primary animate-bounce"></i>\n</div>`,
    css: `/* Custom CSS rules */\n.animate-bounce {\n  display: inline-block;\n  animation: bounce 2s infinite;\n}\n@keyframes bounce {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-20px); }\n}`,
    js: `// Javascript Execution Sandbox\nconsole.log("Welcome to your sandbox!");\nconsole.log("Bootstrap 5 and Bootstrap Icons are preloaded for you.");`
  },
  counter: {
    html: `<div class="container py-5">\n  <div class="card shadow border-0 mx-auto my-5" style="max-width: 400px; border-radius: 20px;">\n    <div class="card-body text-center p-5">\n      <h2 class="fw-bold mb-4">Counter App</h2>\n      <div id="counter-value" class="display-1 fw-bold mb-4 text-primary">0</div>\n      <div class="d-flex justify-content-center gap-3">\n        <button id="btn-decrement" class="btn btn-outline-dark rounded-circle btn-lg" style="width: 55px; height: 55px;">-</button>\n        <button id="btn-reset" class="btn btn-secondary rounded-pill btn-lg px-4">Reset</button>\n        <button id="btn-increment" class="btn btn-primary rounded-circle btn-lg text-white" style="width: 55px; height: 55px;">+</button>\n      </div>\n    </div>\n  </div>\n</div>`,
    css: `/* Counter App Custom CSS */\nbody {\n  background-color: #f3f4f6;\n  min-height: 100vh;\n}\n.card {\n  transition: transform 0.2s;\n}\n.card:hover {\n  transform: translateY(-5px);\n}`,
    js: `let count = 0;\nconst valueEl = document.getElementById('counter-value');\nconst btnDec = document.getElementById('btn-decrement');\nconst btnInc = document.getElementById('btn-increment');\nconst btnReset = document.getElementById('btn-reset');\n\nfunction updateCounter() {\n  valueEl.textContent = count;\n  console.log("Counter updated to: " + count);\n}\n\nbtnDec.addEventListener('click', () => {\n  count--;\n  updateCounter();\n});\n\nbtnInc.addEventListener('click', () => {\n  count++;\n  updateCounter();\n});\n\nbtnReset.addEventListener('click', () => {\n  count = 0;\n  updateCounter();\n  console.warn("Counter reset!");\n});\n\nconsole.log("Counter App initialized!");`
  },
  bootstrap: {
    html: `<div class="container py-4">\n  <header class="d-flex flex-wrap justify-content-between align-items-center py-3 mb-4 border-bottom">\n    <a href="#" class="d-flex align-items-center text-dark text-decoration-none">\n      <i class="bi bi-cpu fs-3 text-primary me-2"></i>\n      <span class="fs-4 fw-bold">Zorvixe Dashboard</span>\n    </a>\n    <ul class="nav nav-pills">\n      <li class="nav-item"><a href="#" class="nav-link active bg-primary text-dark fw-bold">Dashboard</a></li>\n      <li class="nav-item"><a href="#" class="nav-link text-dark">Analytics</a></li>\n      <li class="nav-item"><a href="#" class="nav-link text-dark">Settings</a></li>\n    </ul>\n  </header>\n\n  <div class="p-5 mb-4 bg-light rounded-4 border shadow-sm">\n    <div class="container-fluid py-5">\n      <h1 class="display-5 fw-bold">Accelerate Your Coding</h1>\n      <p class="col-md-8 fs-4 text-muted">Use this live playground to test Bootstrap styles, build prototypes, and explore layout mechanisms instantly.</p>\n      <button class="btn btn-primary btn-lg fw-bold px-4 text-white" id="action-btn">Click Me!</button>\n    </div>\n  </div>\n\n  <div class="row align-items-stretch g-4">\n    <div class="col-md-4">\n      <div class="h-100 p-4 bg-dark text-white rounded-4 shadow">\n        <h2>Active Projects</h2>\n        <p>Track your active developer sandboxes and assignments directly from the workspace.</p>\n        <button class="btn btn-outline-light" type="button">View Projects</button>\n      </div>\n    </div>\n    <div class="col-md-8">\n      <div class="h-100 p-4 bg-white border rounded-4 shadow-sm">\n        <h2>Console Log Feed</h2>\n        <p>Any interactive button clicks or JS operations in this dashboard template will log to the sandbox console below.</p>\n        <div class="alert alert-info border-0 shadow-sm" id="log-alert">\n          Waiting for user action...\n        </div>\n      </div>\n    </div>\n  </div>\n</div>`,
    css: `/* Custom Dashboard CSS */\n.rounded-4 {\n  border-radius: 1rem;\n}\n.bg-light {\n  background-color: #fafafa !important;\n}\n.btn-outline-light:hover {\n  color: #000 !important;\n}`,
    js: `const actionBtn = document.getElementById('action-btn');\nconst logAlert = document.getElementById('log-alert');\n\nactionBtn.addEventListener('click', () => {\n  console.log("Dashboard Action Button clicked!");\n  logAlert.className = "alert alert-success border-0 shadow-sm";\n  logAlert.innerHTML = "<strong>Success!</strong> Action triggered at " + new Date().toLocaleTimeString();\n});`
  },
  colorswitcher: {
    html: `<div class="container text-center py-5">\n  <h1 class="mb-4 fw-bold">Background Color Switcher</h1>\n  <p class="text-muted mb-4">Click any color pill to change the background theme smoothly.</p>\n  \n  <div class="d-flex justify-content-center gap-3 mb-5 flex-wrap">\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-white fw-bold" style="background-color: #6366f1;" data-color="#6366f1">Indigo</button>\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-white fw-bold" style="background-color: #ec4899;" data-color="#ec4899">Pink</button>\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-white fw-bold" style="background-color: #10b981;" data-color="#10b981">Emerald</button>\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-white fw-bold" style="background-color: #f59e0b;" data-color="#f59e0b">Amber</button>\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-dark fw-bold" style="background-color: #f3f4f6;" data-color="#f3f4f6">Light Gray</button>\n    <button class="color-btn btn border-0 py-3 px-4 rounded-pill text-white fw-bold" style="background-color: #000000;" data-color="#000000">Dark</button>\n  </div>\n  \n  <div class="card mx-auto shadow border-0" style="max-width: 400px; border-radius: 15px;">\n    <div class="card-body p-4">\n      <h5 class="fw-bold mb-2">Active Color</h5>\n      <p class="display-6 fw-bold text-muted mb-0" id="color-hex">#ffffff</p>\n    </div>\n  </div>\n</div>`,
    css: `/* Color Switcher CSS */\nbody {\n  transition: background-color 0.5s ease, color 0.5s ease;\n  min-height: 100vh;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n.color-btn {\n  transition: transform 0.2s, box-shadow 0.2s;\n}\n.color-btn:hover {\n  transform: scale(1.08);\n  box-shadow: 0 5px 15px rgba(0,0,0,0.15);\n}`,
    js: `const buttons = document.querySelectorAll('.color-btn');\nconst colorHex = document.getElementById('color-hex');\n\nbuttons.forEach(button => {\n  button.addEventListener('click', () => {\n    const color = button.getAttribute('data-color');\n    document.body.style.backgroundColor = color;\n    colorHex.textContent = color;\n    \n    // Dynamically shift text color for legibility\n    if (color === '#ffffff' || color === '#f3f4f6' || color === '#f59e0b') {\n      document.body.style.color = '#333';\n      colorHex.className = "display-6 fw-bold text-dark mb-0";\n    } else {\n      document.body.style.color = '#fff';\n      colorHex.className = "display-6 fw-bold text-white mb-0";\n    }\n    \n    console.log("Background updated to: " + color);\n  });\n});`
  },
  canvas: {
    html: `<div class="canvas-container">\n  <canvas id="particle-canvas"></canvas>\n  <div class="controls-overlay bg-white bg-opacity-75 p-3 rounded-4 shadow border border-opacity-50" style="border-radius: 15px;">\n    <h6 class="fw-bold mb-2 text-dark"><i class="bi bi-palette-fill me-2 text-primary"></i>Canvas Physics</h6>\n    <div class="d-flex gap-2">\n      <button class="btn btn-sm btn-dark" id="btn-clear-particles">Clear</button>\n      <button class="btn btn-sm btn-primary text-white" id="btn-add-particles">Spawn 50</button>\n    </div>\n  </div>\n</div>`,
    css: `/* Particle Canvas CSS */\nbody, html {\n  margin: 0;\n  padding: 0;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  background-color: #0f172a;\n}\n.canvas-container {\n  position: relative;\n  width: 100%;\n  height: 100vh;\n}\n#particle-canvas {\n  position: absolute;\n  top: 0;\n  left: 0;\n  display: block;\n}\n.controls-overlay {\n  position: absolute;\n  top: 20px;\n  left: 20px;\n  z-index: 10;\n  backdrop-filter: blur(5px);\n}`,
    js: `const canvas = document.getElementById('particle-canvas');\nconst ctx = canvas.getContext('2d');\n\nfunction resizeCanvas() {\n  canvas.width = window.innerWidth;\n  canvas.height = window.innerHeight;\n}\nwindow.addEventListener('resize', resizeCanvas);\nresizeCanvas();\n\nconst particles = [];\nconst colors = ['#facc15', '#f43f5e', '#3b82f6', '#10b981', '#a855f7'];\n\nclass Particle {\n  constructor(x, y) {\n    this.x = x || Math.random() * canvas.width;\n    this.y = y || Math.random() * canvas.height;\n    this.size = Math.random() * 5 + 2;\n    this.speedX = Math.random() * 3 - 1.5;\n    this.speedY = Math.random() * 3 - 1.5;\n    this.color = colors[Math.floor(Math.random() * colors.length)];\n  }\n  update() {\n    this.x += this.speedX;\n    this.y += this.speedY;\n\n    if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;\n    if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;\n  }\n  draw() {\n    ctx.fillStyle = this.color;\n    ctx.beginPath();\n    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);\n    ctx.fill();\n  }\n}\n\nfunction spawnParticles(count, x, y) {\n  for (let i = 0; i < count; i++) {\n    particles.push(new Particle(x, y));\n  }\n  console.log("Spawned " + count + " particles. Total: " + particles.length);\n}\n\n// Initial spawn\nspawnParticles(100);\n\nfunction animate() {\n  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n\n  particles.forEach((particle) => {\n    particle.update();\n    particle.draw();\n  });\n\n  requestAnimationFrame(animate);\n}\n\nanimate();\n\ncanvas.addEventListener('click', (e) => {\n  spawnParticles(10, e.clientX, e.clientY);\n});\n\ndocument.getElementById('btn-clear-particles').addEventListener('click', () => {\n  particles.length = 0;\n  console.warn("Cleared all particles!");\n});\n\ndocument.getElementById('btn-add-particles').addEventListener('click', () => {\n  spawnParticles(50);\n});`
  }
};

const PYTHON_TEMPLATES = {
  hello: {
    name: 'Hello World',
    code: `# Python Hello World\nprint("Hello, NextGen Python Sandbox!")\nprint("This code executes securely inside a backend container.")`
  },
  fibonacci: {
    name: 'Fibonacci Generator',
    code: `# Fibonacci Sequence Calculator\ndef fibonacci(n):\n    sequence = [0, 1]\n    while len(sequence) < n:\n        sequence.append(sequence[-1] + sequence[-2])\n    return sequence[:n]\n\nterms = 10\nprint(f"First {terms} Fibonacci numbers:")\nprint(fibonacci(terms))\n\nprint("Calculation completed successfully.")`
  },
  input_demo: {
    name: 'Interactive User Input',
    code: `# Reading inputs from the console\n# Note: Please enter inputs in the "Stdin Input" text area on the right before running!\nimport sys\n\nprint("Reading stdin...")\nname = sys.stdin.readline().strip()\n\ntry:\n    age_str = sys.stdin.readline().strip()\n    age = int(age_str)\n    print(f"Welcome {name}! Next year you will be {age + 1} years old.")\nexcept Exception as e:\n    print(f"Hi {name}! Your age input was invalid or empty: {e}")`
  }
};

const JAVA_TEMPLATES = {
  hello: {
    name: 'Hello World',
    code: `// Java Hello World\n// Note: Main class name must remain 'Main'\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, NextGen Java Sandbox!");\n        System.out.println("Java code compiles and outputs output instantly.");\n    }\n}`
  },
  bubblesort: {
    name: 'Bubble Sort',
    code: `// Bubble Sort Algorithm in Java\nimport java.util.Arrays;\n\npublic class Main {\n    public static void main(String[] args) {\n        int[] arr = {45, 12, 85, 32, 89, 39, 69, 5};\n        System.out.println("Original Array: " + Arrays.toString(arr));\n        \n        bubbleSort(arr);\n        \n        System.out.println("Sorted Array:   " + Arrays.toString(arr));\n    }\n    \n    static void bubbleSort(int[] arr) {\n        int n = arr.length;\n        for (int i = 0; i < n - 1; i++) {\n            for (int j = 0; j < n - i - 1; j++) {\n                if (arr[j] > arr[j + 1]) {\n                    int temp = arr[j];\n                    arr[j] = arr[j + 1];\n                    arr[j + 1] = temp;\n                }\n            }\n        }\n    }\n}`
  },
  input_demo: {
    name: 'Interactive Stdin Scanner',
    code: `// Reading inputs from Stdin using Scanner\n// Note: Please enter values in the "Stdin Input" box on the right before running!\nimport java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        System.out.println("Checking scanner stdin...");\n        \n        if (scanner.hasNextLine()) {\n            String color = scanner.nextLine();\n            System.out.println("Favorite Color input: " + color);\n            System.out.println("Nice! " + color + " matches our theme yellow!");\n        } else {\n            System.out.println("Warning: Stdin input was empty!");\n        }\n        scanner.close();\n    }\n}`
  }
};

const consoleInterceptor = `
  <script>
    (function() {
      const _log = console.log;
      const _error = console.error;
      const _warn = console.warn;
      
      function sendToParent(type, args) {
        const message = args.map(arg => {
          if (typeof arg === 'object') {
            try {
              return JSON.stringify(arg, null, 2);
            } catch(e) {
              return String(arg);
            }
          }
          return String(arg);
        }).join(' ');
        
        window.parent.postMessage({
          source: 'code-playground-iframe',
          type: type,
          message: message
        }, '*');
      }
      
      console.log = function(...args) {
        _log.apply(console, args);
        sendToParent('log', args);
      };
      console.error = function(...args) {
        _error.apply(console, args);
        sendToParent('error', args);
      };
      console.warn = function(...args) {
        _warn.apply(console, args);
        sendToParent('warn', args);
      };

      window.addEventListener('error', function(e) {
        sendToParent('error', [e.message]);
      });
    })();
  </script>
`;

const Playground = () => {
  const [selectedLanguage, setSelectedLanguage] = useState('web');
  
  // HTML/CSS/JS Sandbox States
  const [html, setHtml] = useState('');
  const [css, setCss] = useState('');
  const [js, setJs] = useState('');

  // Python and Java Editor States
  const [pythonCode, setPythonCode] = useState('');
  const [javaCode, setJavaCode] = useState('');
  
  // Stdin & Execution states
  const [stdin, setStdin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState('html');
  const [runMode, setRunMode] = useState('auto');
  const [selectedTemplate, setSelectedTemplate] = useState('blank');
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [previewDoc, setPreviewDoc] = useState('');
  const [consoleLogs, setConsoleLogs] = useState([]);

  // Question Practice Platform States
  const [isQuestionDrawerOpen, setIsQuestionDrawerOpen] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [questionsList, setQuestionsList] = useState([]);
  const [isFetchingQuestions, setIsFetchingQuestions] = useState(false);
  const [questionFilterLang, setQuestionFilterLang] = useState('all');
  const [questionSearchQuery, setQuestionSearchQuery] = useState('');
  const [testResults, setTestResults] = useState(null);
  const [isTestingCode, setIsTestingCode] = useState(false);
  const [isSubmittingCode, setIsSubmittingCode] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [activeOutputTab, setActiveOutputTab] = useState('console'); // 'console' | 'stdin' | 'testresults'
  const [isProblemDescExpanded, setIsProblemDescExpanded] = useState(true);

  // Fetch practice questions from API
  const fetchPlaygroundQuestions = async (lang = 'all') => {
    setIsFetchingQuestions(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(
        `${API_URL}/api/playground/questions${lang !== 'all' ? `?language=${lang}` : ''}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error("Error fetching playground questions:", err);
      setQuestionsList([]);
    } finally {
      setIsFetchingQuestions(false);
    }
  };

  const handleOpenQuestionDrawer = () => {
    setIsQuestionDrawerOpen(true);
    fetchPlaygroundQuestions(questionFilterLang);
  };

  const handleSelectQuestion = (q) => {
    setActiveQuestion(q);
    setTestResults(null);
    setSubmissionSuccess(false);
    setIsQuestionDrawerOpen(false);
    setIsProblemDescExpanded(true);

    const qLang = (q.language || '').toLowerCase();
    let targetLang = 'web';
    if (qLang === 'python') {
      targetLang = 'python';
    } else if (qLang === 'java') {
      targetLang = 'java';
    } else if (qLang === 'javascript' || qLang === 'js') {
      targetLang = 'javascript';
    } else {
      targetLang = 'web';
    }

    setSelectedLanguage(targetLang);

    if (targetLang === 'web') {
      const rawCode = q.initial_code || '';
      if (rawCode.includes('/* CSS */') || rawCode.includes('// JavaScript')) {
        const parts = rawCode.split(/\/\*\s*CSS\s*\*\/|\/\/\s*JavaScript/i);
        setHtml(parts[0]?.replace(/^<!-- HTML -->/i, '').trim() || '');
        setCss(parts[1]?.trim() || '');
        setJs(parts[2]?.trim() || '');
      } else {
        setHtml(rawCode || '<!-- Write your solution here -->');
        setCss('');
        setJs('');
      }
      setSelectedTemplate('custom');
    } else if (targetLang === 'javascript') {
      setJs(q.initial_code || '/*\n * Write your code here and log the output.\n */\n');
      setSelectedTemplate('custom');
    } else if (targetLang === 'python') {
      setPythonCode(q.initial_code || '# Write your Python solution here\n');
      setSelectedTemplate('custom');
    } else if (targetLang === 'java') {
      setJavaCode(q.initial_code || '// Write your Java solution here\npublic class Main {\n    public static void main(String[] args) {\n    }\n}');
      setSelectedTemplate('custom');
    }
  };

  const handleExitQuestion = () => {
    setActiveQuestion(null);
    setTestResults(null);
    setSubmissionSuccess(false);
  };

  const getSiblingQuestion = (direction) => {
    if (!activeQuestion || questionsList.length === 0) return null;
    
    const sorted = [...questionsList].sort((a, b) => (a.practice_id || a.id) - (b.practice_id || b.id) || a.id - b.id);
    const currIdx = sorted.findIndex(q => Number(q.id) === Number(activeQuestion.id));
    
    if (currIdx === -1) return null;
    if (direction === 'prev' && currIdx > 0) return sorted[currIdx - 1];
    if (direction === 'next' && currIdx < sorted.length - 1) return sorted[currIdx + 1];
    return null;
  };

  const handleNavigateQuestion = (direction) => {
    const target = getSiblingQuestion(direction);
    if (target) {
      setSubmissionSuccess(false);
      handleSelectQuestion(target);
    }
  };

  const handleSubmitQuestion = async () => {
    if (!activeQuestion) return;

    setIsSubmittingCode(true);
    setSubmissionSuccess(false);

    await runQuestionTestCases();

    setIsSubmittingCode(false);
    setSubmissionSuccess(true);
  };

  const runQuestionTestCases = async () => {
    if (!activeQuestion) return;

    let cases = [];
    try {
      cases = typeof activeQuestion.test_cases === 'string'
        ? JSON.parse(activeQuestion.test_cases)
        : activeQuestion.test_cases;
    } catch (e) {
      cases = [];
    }

    if (!Array.isArray(cases) || cases.length === 0) {
      alert("No executable test cases defined for this question yet.");
      return;
    }

    setIsTestingCode(true);
    setActiveOutputTab('testresults');

    const targetLang = activeQuestion?.language || selectedLanguage || 'javascript';
    const codeContent = (targetLang === 'javascript' || targetLang === 'js')
      ? js
      : (targetLang === 'python' ? pythonCode : (targetLang === 'java' ? javaCode : `${html}\n<style>${css}</style>\n<script>${js}</script>`));

    const results = [];
    let passedCount = 0;

    for (let i = 0; i < cases.length; i++) {
      const tc = cases[i];
      const testInput = tc.input || tc.stdin || '';
      const expectedOutput = tc.expected || tc.output || '';

      try {
        const token = localStorage.getItem('token');
        const response = await axios.post(
          `${API_URL}/api/playground/execute`,
          {
            language: (targetLang === 'javascript' || targetLang === 'js') ? 'javascript' : targetLang,
            code: codeContent,
            stdin: testInput
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const actualStdout = (response.data.run?.stdout || '').trim();
        const expStr = expectedOutput.trim();
        const isPass = actualStdout === expStr || actualStdout.includes(expStr);

        if (isPass) passedCount++;

        results.push({
          index: i + 1,
          input: testInput,
          expected: expStr,
          actual: actualStdout || '(No output)',
          passed: isPass,
          isPublic: tc.is_public !== false
        });
      } catch (err) {
        results.push({
          index: i + 1,
          input: testInput,
          expected: expectedOutput,
          actual: `Error: ${err.message}`,
          passed: false,
          isPublic: tc.is_public !== false
        });
      }
    }

    setTestResults({
      total: cases.length,
      passed: passedCount,
      results: results
    });
    setIsTestingCode(false);
  };
  
  // Mouse-draggable split pane states
  const [splitPercentage, setSplitPercentage] = useState(48); // Left editor width percentage
  const [isDragging, setIsDragging] = useState(false);
  const playgroundSplitRef = useRef(null);

  const handleDividerMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging || !playgroundSplitRef.current) return;
      const rect = playgroundSplitRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      let newPercent = (offsetX / rect.width) * 100;
      if (newPercent < 15) newPercent = 15;
      if (newPercent > 85) newPercent = 85;
      setSplitPercentage(newPercent);
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
      }
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);
  
  const consoleLogsEndRef = useRef(null);

  // Sync Monaco Editor theme dynamically with CSS variables theme (vs-dark / light)
  const [editorTheme, setEditorTheme] = useState(() => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    return cur === 'dark' ? 'vs-dark' : 'light';
  });

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      setEditorTheme(cur === 'dark' ? 'vs-dark' : 'light');
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Parse shareable code parameter on mount or load default
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');
    if (codeParam) {
      try {
        const decodedPayload = decodeURIComponent(escape(atob(codeParam)));
        const data = JSON.parse(decodedPayload);
        const lang = data.lang || 'web';
        
        setSelectedLanguage(lang);
        if (lang === 'web') {
          setHtml(data.html || '');
          setCss(data.css || '');
          setJs(data.js || '');
          setSelectedTemplate('custom');
        } else if (lang === 'python') {
          setPythonCode(data.pythonCode || '');
          setSelectedTemplate('custom');
        } else if (lang === 'java') {
          setJavaCode(data.javaCode || '');
          setSelectedTemplate('custom');
        }
      } catch (err) {
        console.error("Error decoding shared code:", err);
        loadLanguageCode('web', 'blank');
      }
    } else {
      loadLanguageCode('web', 'blank');
    }
    fetchPlaygroundQuestions('all');
  }, []);

  // Listen to messages from the sandboxed iframe console logs (for HTML/CSS/JS)
  useEffect(() => {
    const handleIframeMessage = (e) => {
      if (e.data && e.data.source === 'code-playground-iframe') {
        setConsoleLogs(prev => [
          ...prev,
          {
            type: e.data.type,
            text: e.data.message,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          }
        ]);
      }
    };
    window.addEventListener('message', handleIframeMessage);
    return () => window.removeEventListener('message', handleIframeMessage);
  }, []);

  // Scroll console container to bottom on new log without scrolling the entire window
  useEffect(() => {
    if (consoleLogsEndRef.current && consoleLogsEndRef.current.parentElement) {
      consoleLogsEndRef.current.parentElement.scrollTop = consoleLogsEndRef.current.parentElement.scrollHeight;
    }
  }, [consoleLogs]);

  // Debounced auto-run compiler (only works in HTML/CSS/JS web mode)
  useEffect(() => {
    if (selectedLanguage !== 'web' || runMode !== 'auto') return;

    const delayDebounce = setTimeout(() => {
      runCode();
    }, 750);

    return () => clearTimeout(delayDebounce);
  }, [html, css, js, runMode, selectedLanguage]);

  const loadLanguageCode = (langKey, templateKey) => {
    setSelectedLanguage(langKey);
    setConsoleLogs([]);
    
    if (langKey === 'web') {
      const template = WEB_TEMPLATES[templateKey] || WEB_TEMPLATES.blank;
      setHtml(template.html);
      setCss(template.css);
      setJs(template.js);
      setSelectedTemplate(templateKey);
    } else if (langKey === 'python') {
      const template = PYTHON_TEMPLATES[templateKey] || PYTHON_TEMPLATES.hello;
      setPythonCode(template.code);
      setSelectedTemplate(templateKey);
    } else if (langKey === 'java') {
      const template = JAVA_TEMPLATES[templateKey] || JAVA_TEMPLATES.hello;
      setJavaCode(template.code);
      setSelectedTemplate(templateKey);
    }
  };

  const handleLanguageChange = (langKey) => {
    if (langKey === selectedLanguage) return;
    const confirmChange = window.confirm(`Switch to ${LANGUAGES[langKey].name}? This will clear your current console output and load the default template.`);
    if (confirmChange) {
      loadLanguageCode(langKey, langKey === 'web' ? 'blank' : 'hello');
    }
  };

  const handleTemplateChange = (e) => {
    const templateName = e.target.value;
    if (!templateName) return;

    const confirmChange = window.confirm("Are you sure you want to load a new template? This will replace your current code changes.");
    if (confirmChange) {
      loadLanguageCode(selectedLanguage, templateName);
    }
  };

  // Backend API code execution via local server sandbox
  const executeBackendCode = async (langKey, codeContent) => {
    setIsLoading(true);
    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    setConsoleLogs([
      {
        type: 'log',
        text: `Compiling & Executing in secure local sandbox...`,
        time: timeString
      }
    ]);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/api/playground/execute`, {
        language: langKey,
        code: codeContent,
        stdin: stdin
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const runResult = response.data.run;
      const respTimeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const logs = [];

      if (runResult.stdout) {
        logs.push({
          type: 'log',
          text: runResult.stdout.trimEnd(),
          time: respTimeString
        });
      }

      if (runResult.stderr) {
        logs.push({
          type: 'error',
          text: runResult.stderr.trimEnd(),
          time: respTimeString
        });
      }

      if (!runResult.stdout && !runResult.stderr) {
        logs.push({
          type: 'warn',
          text: `Program finished with exit code ${runResult.code} (No output logs)`,
          time: respTimeString
        });
      } else {
        logs.push({
          type: 'log',
          text: `\n[Process completed with exit code ${runResult.code}]`,
          time: respTimeString
        });
      }

      setConsoleLogs(logs);

    } catch (err) {
      console.error("Code execution API error:", err);
      setConsoleLogs([
        {
          type: 'error',
          text: `Execution Failed: ${err.message}. Please check your internet connectivity.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const runCode = () => {
    if (selectedLanguage === 'web') {
      setConsoleLogs([]); // Reset console logs for fresh run
      const doc = `
        <!DOCTYPE html>
        <html lang="en">
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
            <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.2/font/bootstrap-icons.min.css" rel="stylesheet">
            <style>
              ${css}
            </style>
            ${consoleInterceptor}
          </head>
          <body>
            ${html}
            <script>
              try {
                ${js}
              } catch (err) {
                console.error(err.name + ": " + err.message);
              }
            </script>
          </body>
        </html>
      `;
      setPreviewDoc(doc);
    } else {
      const codeContent = selectedLanguage === 'python' ? pythonCode : (selectedLanguage === 'javascript' ? js : javaCode);
      executeBackendCode(selectedLanguage, codeContent);
    }
  };

  const downloadCode = () => {
    let content = '';
    let fileName = '';
    let mimeType = 'text/plain';

    if (selectedLanguage === 'web') {
      content = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>NextGen Live Sandbox Export</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.2/font/bootstrap-icons.min.css" rel="stylesheet">
  <style>
    ${css}
  </style>
</head>
<body>
  ${html}
  <script>
    ${js}
  </script>
</body>
</html>`;
      fileName = `nextgen-sandbox-web-${Date.now()}.html`;
      mimeType = 'text/html';
    } else if (selectedLanguage === 'python') {
      content = pythonCode;
      fileName = `main-${Date.now()}.py`;
    } else if (selectedLanguage === 'java') {
      content = javaCode;
      fileName = `Main-${Date.now()}.java`;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const shareCode = () => {
    try {
      let payload = {};
      if (selectedLanguage === 'web') {
        payload = { lang: 'web', html, css, js };
      } else if (selectedLanguage === 'python') {
        payload = { lang: 'python', pythonCode };
      } else if (selectedLanguage === 'java') {
        payload = { lang: 'java', javaCode };
      }
      
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const url = `${window.location.origin}/playground?code=${encoded}`;
      navigator.clipboard.writeText(url);
      alert("Shareable Workspace URL copied to Clipboard!");
    } catch (err) {
      console.error("Failed to generate share link:", err);
      alert("Error generating shareable link. The code block might be too large.");
    }
  };

  const resetPlayground = () => {
    const confirmReset = window.confirm("Are you sure you want to reset? All unsaved modifications in the active sandbox will be deleted.");
    if (confirmReset) {
      loadLanguageCode(selectedLanguage, selectedTemplate === 'custom' ? 'hello' : selectedTemplate);
    }
  };

  // Custom Test state for Playground
  const [customInput, setCustomInput] = useState('');
  const [customOutput, setCustomOutput] = useState(null);
  const [isRunningCustom, setIsRunningCustom] = useState(false);

  const runCustomTest = async () => {
    setIsRunningCustom(true);
    try {
      const token = localStorage.getItem('token');
      const targetLang = activeQuestion?.language || selectedLanguage || 'python';
      const codeContent = (targetLang === 'javascript' || targetLang === 'js')
        ? js
        : (targetLang === 'python' ? pythonCode : (targetLang === 'java' ? javaCode : `${html}\n<style>${css}</style>\n<script>${js}</script>`));

      const response = await axios.post(`${API_URL}/api/playground/execute`, {
        language: (targetLang === 'javascript' || targetLang === 'js') ? 'javascript' : targetLang,
        code: codeContent,
        stdin: customInput
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const run = response.data.run || {};
      setCustomOutput({
        stdout: run.stdout || '',
        error: run.stderr || '',
        actual: run.stdout ? run.stdout.trim() : '',
        success: run.code === 0 && !run.stderr
      });
    } catch (err) {
      setCustomOutput({
        stdout: '',
        error: err.message,
        actual: '',
        success: false
      });
    } finally {
      setIsRunningCustom(false);
    }
  };

  return (
    <>
      <div className="container-fluid px-3 px-md-4 py-3 playground-container" style={{ paddingBottom: '120px' }}>
        
        {/* Top Header Bar */}
        <div className="card ide-header-card border-0 mb-3 overflow-hidden">
          <div className="card-body p-2 px-3 px-md-4 d-flex align-items-center justify-content-between flex-wrap gap-2">
            
            {/* Left: Code Icon + Language Selector */}
            <div className="d-flex align-items-center gap-2.5">
              <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '34px', height: '34px', background: 'rgba(250, 204, 21, 0.12)', border: '1px solid rgba(250, 204, 21, 0.25)' }}>
                <i className="bi bi-code-slash text-warning fs-5"></i>
              </div>

              <div className="vr bg-secondary opacity-50 my-1 mx-1 d-none d-sm-block" style={{ height: '22px' }}></div>

              {/* Language Selector Dropdown */}
              <div className="d-flex align-items-center gap-2">
                <span className="text-white-50 small fw-semibold font-monospace" style={{ fontSize: '0.74rem' }}>
                  LANG:
                </span>
                <select 
                  value={selectedLanguage} 
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="form-select form-select-sm bg-secondary bg-opacity-25 text-white border-secondary border-opacity-50 rounded-pill px-3 py-1 font-monospace fw-bold shadow-none"
                  style={{ width: '160px', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <option value="web" className="bg-dark text-white">🌐 HTML / CSS / JS</option>
                  <option value="python" className="bg-dark text-white">🐍 Python 3</option>
                  <option value="java" className="bg-dark text-white">☕ Java 15</option>
                </select>
              </div>
            </div>

            {/* Right Quick Actions */}
            <div className="d-flex align-items-center gap-2">
              <button
                onClick={handleOpenQuestionDrawer}
                className="btn btn-sm btn-outline-warning text-warning fw-semibold rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1.5 shadow-2xs hover-shadow"
                style={{ fontSize: '0.78rem' }}
                title="Practice Questions Bank"
              >
                <i className="bi bi-collection-play-fill"></i>
                <span>Questions ({questionsList.length})</span>
              </button>

              <button 
                onClick={downloadCode} 
                className="btn-ide-icon" 
                title="Download Code"
              >
                <i className="bi bi-download"></i>
              </button>

              <button 
                onClick={shareCode} 
                className="btn-ide-icon" 
                title="Share Workspace Link"
              >
                <i className="bi bi-share-fill"></i>
              </button>

              <button 
                onClick={resetPlayground} 
                className="btn-ide-icon btn-ide-danger" 
                title="Reset Code"
              >
                <i className="bi bi-arrow-counterclockwise"></i>
              </button>
            </div>

          </div>
        </div>

        {/* ACTIVE QUESTION MODE (Course Coding View) */}
        {activeQuestion ? (
          <div className="d-flex flex-column h-100">
            {/* Back Button Bar */}
            <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
              <button
                type="button"
                className="btn btn-sm btn-outline-dark d-flex align-items-center gap-2 px-3 py-1.5 fw-semibold rounded-2 shadow-2xs"
                onClick={handleExitQuestion}
              >
                <i className="bi bi-arrow-left"></i> All Questions
              </button>
            </div>

            {/* Split Pane: Left Problem Description, Right Editor & Console */}
            <div className="row g-4" style={{ minHeight: '740px' }}>
              {/* Left Column: Problem Description Card */}
              <div className="col-lg-6 col-12 d-flex flex-column">
                <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 h-100 d-flex flex-column" style={{ backgroundColor: 'var(--card-bg, #ffffff)' }}>
                  <div className="card-header bg-dark text-white py-2.5 px-3 rounded-top-3 d-flex justify-content-between align-items-center">
                    <span className="fw-bold small d-flex align-items-center">
                      <i className="bi bi-file-earmark-text me-2 text-info"></i>Problem Description
                    </span>
                    <span className="badge bg-success fw-bold px-2.5 py-1">
                      Question #{activeQuestion.id}
                    </span>
                  </div>

                  <div className="card-body p-3.5 overflow-auto flex-grow-1" style={{ maxHeight: '680px' }}>
                    <h5 className="fw-bold mb-3 text-dark">{activeQuestion.title}</h5>
                    
                    {activeQuestion.module_title && (
                      <div className="mb-3">
                        <span className="badge bg-secondary bg-opacity-15 text-secondary font-monospace" style={{ fontSize: '0.74rem' }}>
                          Topic: {activeQuestion.module_title}
                        </span>
                      </div>
                    )}

                    <div 
                      className="text-secondary small mb-0" 
                      style={{ lineHeight: '1.6', fontSize: '0.86rem' }} 
                      dangerouslySetInnerHTML={{ __html: activeQuestion.description }} 
                    />

                    {/* Target Design Reference Mockup Image */}
                    {activeQuestion.reference_image && (
                      <div className="mt-3 p-3 rounded-3 border bg-light shadow-xs">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="fw-bold small text-dark d-flex align-items-center">
                            <i className="bi bi-image-fill text-primary me-1.5 fs-6"></i>Target Design Mockup
                          </span>
                          <span className="badge bg-primary-subtle text-primary fw-bold" style={{ fontSize: '9px' }}>Reference Design</span>
                        </div>
                        <div className="text-center overflow-hidden rounded border bg-white p-2">
                          <a href={activeQuestion.reference_image} target="_blank" rel="noreferrer" title="Click to view full resolution mockup in new tab">
                            <img 
                              src={activeQuestion.reference_image} 
                              alt="Target Design Reference" 
                              className="img-fluid rounded shadow-sm"
                              style={{ maxHeight: '350px', objectFit: 'contain' }}
                            />
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Input/Output Formats & Constraints */}
                    {activeQuestion.input_format && (
                      <div className="mt-4">
                        <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Input Format:</strong>
                        <div className="bg-light p-2 rounded border small text-secondary font-monospace" style={{ fontSize: '0.78rem' }}>
                          {activeQuestion.input_format}
                        </div>
                      </div>
                    )}
                    {activeQuestion.output_format && (
                      <div className="mt-3">
                        <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Output Format:</strong>
                        <div className="bg-light p-2 rounded border small text-secondary font-monospace" style={{ fontSize: '0.78rem' }}>
                          {activeQuestion.output_format}
                        </div>
                      </div>
                    )}
                    {activeQuestion.constraints && (
                      <div className="mt-3">
                        <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Constraints:</strong>
                        <div className="bg-light p-2 rounded border small text-secondary font-monospace" style={{ fontSize: '0.78rem' }}>
                          {activeQuestion.constraints}
                        </div>
                      </div>
                    )}

                    {/* Example Cases */}
                    {(() => {
                      const parsedExamples = typeof activeQuestion.examples === 'string' ? JSON.parse(activeQuestion.examples) : (activeQuestion.examples || []);
                      if (parsedExamples.length === 0) return null;
                      return (
                        <div className="mt-4 border-top pt-3">
                          <strong className="text-dark small d-block mb-2.5 font-monospace" style={{ fontSize: '0.8rem' }}>Example Cases:</strong>
                          <div className="d-flex flex-column gap-3">
                            {parsedExamples.map((ex, exIdx) => (
                              <div key={exIdx} className="bg-light p-3 rounded border small text-secondary">
                                <div className="mb-2">
                                  <span className="fw-bold text-dark font-monospace" style={{ fontSize: '0.74rem' }}>Example {exIdx + 1}:</span>
                                </div>
                                <div className="font-monospace text-dark" style={{ fontSize: '0.74rem', lineHeight: '1.6' }}>
                                  <div><strong>Input:</strong> <code>{ex.input}</code></div>
                                  <div><strong>Output:</strong> <code>{ex.output}</code></div>
                                  {ex.explanation && (
                                    <div className="mt-2 text-secondary"><strong>Explanation:</strong> {ex.explanation}</div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Right Column: Code Editor & HackerRank Console Tabs */}
              <div className="col-lg-6 col-12 d-flex flex-column gap-3">
                {/* Code Editor */}
                <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 overflow-hidden d-flex flex-column" style={{ height: selectedLanguage === 'web' ? '820px' : '420px' }}>
                  {selectedLanguage === 'web' ? (
                    <div className="d-flex flex-column h-100 flex-grow-1">
                      {/* Web IDE Tabs */}
                      <div className="bg-dark text-light py-1.5 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                          <div className="btn-group btn-group-sm">
                            {['html', 'css', 'javascript'].map(lang => (
                              <button
                                key={lang}
                                className={`btn btn-sm ${activeTab === lang ? 'btn-secondary fw-bold text-white' : 'btn-dark text-white text-opacity-50'}`}
                                onClick={() => setActiveTab(lang)}
                              >
                                {lang === 'javascript' ? 'JS' : lang.toUpperCase()}
                              </button>
                            ))}
                          </div>
                          <span className="small text-white text-opacity-50 font-monospace ms-2" style={{ fontSize: '0.7rem' }}>
                            {activeTab === 'html' ? 'index.html' : activeTab === 'css' ? 'style.css' : 'script.js'}
                          </span>
                        </div>
                      </div>

                      <div className="flex-grow-1" style={{ height: '380px' }}>
                        {activeTab === 'html' && <Editor height="100%" language="html" theme={editorTheme} value={html} onChange={(val) => setHtml(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                        {activeTab === 'css' && <Editor height="100%" language="css" theme={editorTheme} value={css} onChange={(val) => setCss(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                        {activeTab === 'javascript' && <Editor height="100%" language="javascript" theme={editorTheme} value={js} onChange={(val) => setJs(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                      </div>

                      {/* Live Render Preview */}
                      <div className="p-2 bg-light border-bottom d-flex align-items-center justify-content-between">
                        <span className="small fw-bold text-secondary d-flex align-items-center" style={{ fontSize: '0.76rem' }}>
                          <i className="bi bi-eye me-1.5 text-primary"></i>Live Render Preview
                        </span>
                        <button 
                          type="button"
                          className="btn btn-sm btn-link text-decoration-none text-muted p-0"
                          onClick={() => setIsFullscreenPreview(true)}
                          title="Fullscreen Preview"
                        >
                          <i className="bi bi-arrows-angle-expand fs-6"></i>
                        </button>
                      </div>
                      <div className="bg-white overflow-hidden shadow-inner flex-grow-1" style={{ height: '380px' }}>
                        <iframe
                          title="Web Preview"
                          sandbox="allow-scripts"
                          srcDoc={`<!DOCTYPE html><html><head><style>${css}</style>${consoleInterceptor}</head><body>${html}<script>${js}</script></body></html>`}
                          className="w-100 h-100 border-0"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="d-flex flex-column h-100 flex-grow-1">
                      <div className="bg-dark text-light py-1.5 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                        <span className="small font-monospace text-white text-opacity-80" style={{ fontSize: '0.74rem' }}>
                          <i className={`bi ${selectedLanguage === 'javascript' ? 'bi-filetype-js text-warning' : (selectedLanguage === 'java' ? 'bi-filetype-java text-danger' : 'bi-filetype-py text-warning')} me-1.5`}></i>
                          {selectedLanguage === 'javascript' ? 'solution.js' : (selectedLanguage === 'java' ? 'Main.java' : 'solution.py')}
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-success text-white fw-bold rounded-pill px-2.5 py-0.5 shadow-2xs d-inline-flex align-items-center gap-1 hover-shadow"
                          style={{ fontSize: '0.74rem' }}
                          onClick={runQuestionTestCases}
                          disabled={isTestingCode}
                        >
                          {isTestingCode ? (
                            <><span className="spinner-border spinner-border-sm" role="status" style={{ width: '10px', height: '10px' }}></span> Running...</>
                          ) : (
                            <><i className="bi bi-play-fill fs-6"></i> Run Code</>
                          )}
                        </button>
                      </div>

                      <div className="flex-grow-1" style={{ height: '360px' }}>
                        {selectedLanguage === 'javascript' && (
                          <Editor height="100%" language="javascript" theme={editorTheme} value={js} onChange={(val) => setJs(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                        )}
                        {selectedLanguage === 'python' && (
                          <Editor height="100%" language="python" theme={editorTheme} value={pythonCode} onChange={(val) => setPythonCode(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                        )}
                        {selectedLanguage === 'java' && (
                          <Editor height="100%" language="java" theme={editorTheme} value={javaCode} onChange={(val) => setJavaCode(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Test Cases Console & Custom Test (HackerRank Layout) */}
                <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 flex-grow-1 d-flex flex-column" style={{ minHeight: '280px', maxHeight: '340px' }}>
                  <div className="card-header bg-dark text-white p-0 rounded-top-3 border-bottom border-secondary border-opacity-20">
                    <div className="nav nav-tabs border-0" role="tablist">
                      <button
                        className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeOutputTab === 'testresults' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                        onClick={() => setActiveOutputTab('testresults')}
                        type="button"
                      >
                        <i className="bi bi-shield-check me-1.5 text-warning"></i>Test Cases
                      </button>
                      <button
                        className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeOutputTab === 'console' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                        onClick={() => setActiveOutputTab('console')}
                        type="button"
                      >
                        <i className="bi bi-terminal me-1.5 text-info"></i>Console Output
                      </button>
                      <button
                        className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeOutputTab === 'customtest' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                        onClick={() => setActiveOutputTab('customtest')}
                        type="button"
                      >
                        <i className="bi bi-play-circle me-1.5 text-success"></i>Custom Test
                      </button>
                    </div>
                  </div>

                  <div className="card-body p-3 flex-grow-1 overflow-auto d-flex flex-column" style={{ maxHeight: '280px' }}>
                    {activeOutputTab === 'testresults' && (
                      <div className="d-flex flex-column gap-2 flex-grow-1">
                        {testResults ? (
                          <div className="d-flex flex-column gap-3">
                            <div className="d-flex align-items-center justify-content-between mb-1">
                              <span className="fw-bold small text-dark">
                                Execution Score: {testResults.passed} / {testResults.total} Test Cases Passed
                              </span>
                              <span className={`badge ${testResults.passed === testResults.total ? 'bg-success' : 'bg-danger'}`}>
                                {testResults.passed === testResults.total ? 'All Passed' : 'Some Failed'}
                              </span>
                            </div>
                            {testResults.results.map((tr, idx) => (
                              <div key={idx} className="card border rounded-3 shadow-sm" style={{ borderColor: tr.passed ? 'rgba(25, 135, 84, 0.2)' : 'rgba(220, 53, 69, 0.2)' }}>
                                <div className={`card-header d-flex justify-content-between align-items-center py-2 px-3 rounded-top-3 ${tr.passed ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                                  <span className="fw-bold small d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                    <i className={`bi ${tr.passed ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-2`}></i>
                                    Test Case #{tr.index} {tr.isPublic ? '(Public)' : '(Private)'}
                                  </span>
                                  <span className={`badge ${tr.passed ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '0.7rem' }}>
                                    {tr.passed ? 'Passed' : 'Failed'}
                                  </span>
                                </div>
                                <div className="card-body p-3 bg-white rounded-bottom-3">
                                  <div className="d-flex flex-column gap-2.5">
                                    <div>
                                      <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Input (ip):</span>
                                      <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.input || '(empty)'}</pre>
                                    </div>
                                    <div className="row g-2">
                                      <div className="col-md-6 col-12">
                                        <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Expected Output (op):</span>
                                        <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.expected}</pre>
                                      </div>
                                      <div className="col-md-6 col-12">
                                        <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Actual Output:</span>
                                        <pre className={`p-2 rounded border font-monospace mb-0 small ${tr.passed ? 'bg-success bg-opacity-10 text-success border-success border-opacity-30' : 'bg-danger bg-opacity-10 text-danger border-danger border-opacity-30'}`} style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.actual}</pre>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-3">
                            {(() => {
                              const cases = typeof activeQuestion.test_cases === 'string' ? JSON.parse(activeQuestion.test_cases) : (activeQuestion.test_cases || []);
                              const publicCases = Array.isArray(cases) ? cases.filter(c => c.is_public !== false) : [];
                              if (publicCases.length === 0) {
                                return <div className="text-muted small p-3 text-center border rounded bg-light">No public test cases configured.</div>;
                              }
                              return publicCases.map((tc, tcIdx) => (
                                <div key={tcIdx} className="card border border-secondary border-opacity-15 rounded-3 shadow-none bg-light bg-opacity-20">
                                  <div className="card-header py-2 px-3 bg-secondary bg-opacity-5 text-secondary border-bottom rounded-top-3">
                                    <span className="fw-bold small font-monospace" style={{ fontSize: '0.78rem' }}>
                                      <i className="bi bi-gear-fill me-2"></i>Test Case #{tcIdx + 1} (Public)
                                    </span>
                                  </div>
                                  <div className="card-body p-3 bg-white rounded-bottom-3">
                                    <div className="d-flex flex-column gap-2">
                                      <div>
                                        <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Input (ip):</span>
                                        <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tc.input || tc.stdin || '(empty)'}</pre>
                                      </div>
                                      <div>
                                        <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Expected Output (op):</span>
                                        <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tc.expected !== undefined ? tc.expected : tc.output}</pre>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ));
                            })()}
                            <div className="alert alert-info border-0 bg-info bg-opacity-10 text-info py-2.5 px-3 rounded-3 mt-2 small d-flex align-items-center">
                              <i className="bi bi-info-circle-fill me-2.5 fs-5"></i>
                              <span>Click <strong>Run Code</strong> above to validate your logic against the test cases.</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeOutputTab === 'console' && (
                      <div className="d-flex flex-column flex-grow-1 font-monospace bg-dark text-white rounded-3 p-3 position-relative" style={{ minHeight: '200px', fontSize: '0.82rem' }}>
                        <div className="position-absolute top-0 end-0 mt-2 me-2" style={{ zIndex: 5 }}>
                          <button 
                            type="button" 
                            className="btn btn-sm btn-outline-secondary py-0.5 px-2 border-0 text-white text-opacity-50"
                            onClick={() => setConsoleLogs([])}
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex-grow-1 overflow-auto pe-2" style={{ maxHeight: '280px' }}>
                          <pre className="mb-0 text-white" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                            {consoleLogs.length === 0 ? '> Console ready. Run your code to see output.\n' : consoleLogs.map(l => `> [${l.time}] ${l.text}\n`).join('')}
                          </pre>
                        </div>
                      </div>
                    )}

                    {activeOutputTab === 'customtest' && (
                      <div className="d-flex flex-column gap-3 flex-grow-1">
                        <div>
                          <label htmlFor="custom-test-input-pg" className="form-label fw-bold text-dark mb-1 small">
                            Custom Input (ip)
                          </label>
                          <textarea
                            id="custom-test-input-pg"
                            className="form-control font-monospace bg-light border-secondary border-opacity-20 text-dark p-2.5 small"
                            rows="3"
                            placeholder="e.g. 5 or [1, 2], 3"
                            value={customInput}
                            onChange={(e) => setCustomInput(e.target.value)}
                            style={{ fontSize: '0.85rem', resize: 'none' }}
                          />
                        </div>

                        <div className="d-flex justify-content-between align-items-center">
                          <button
                            type="button"
                            className="btn btn-dark fw-bold d-flex align-items-center gap-2 px-3 py-1.5 small"
                            onClick={runCustomTest}
                            disabled={isRunningCustom}
                          >
                            {isRunningCustom ? (
                              <><span className="spinner-border spinner-border-sm" role="status"></span> Running Custom Test...</>
                            ) : (
                              <><i className="bi bi-play-circle-fill text-success"></i> Run Custom Test</>
                            )}
                          </button>
                        </div>

                        {customOutput && (
                          <div className="d-flex flex-column gap-3 mt-1 border-top pt-3">
                            <div className={`card border rounded-3 shadow-sm ${customOutput.success ? 'border-success border-opacity-20' : 'border-danger border-opacity-20'}`}>
                              <div className={`card-header d-flex justify-content-between align-items-center py-2 px-3 rounded-top-3 ${customOutput.success ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                                <span className="fw-bold small d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                  <i className={`bi ${customOutput.success ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-2`}></i>
                                  Execution Result
                                </span>
                                <span className={`badge ${customOutput.success ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '0.7rem' }}>
                                  {customOutput.success ? 'Success' : 'Error'}
                                </span>
                              </div>
                              <div className="card-body p-3 bg-white rounded-bottom-3">
                                {customOutput.actual && (
                                  <div>
                                    <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Return Value (op):</span>
                                    <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{customOutput.actual}</pre>
                                  </div>
                                )}
                                {customOutput.error && (
                                  <div className="mt-2">
                                    <span className="text-danger small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Traceback / Error:</span>
                                    <pre className="bg-danger bg-opacity-10 text-danger p-2.5 rounded border border-danger border-opacity-20 font-monospace mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{customOutput.error}</pre>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Control Buttons */}
                <div className="d-flex justify-content-end align-items-center mt-2">
                  <button
                    type="button"
                    className="btn btn-success fw-bold px-4 py-2 d-flex align-items-center gap-2 shadow-sm"
                    onClick={handleSubmitQuestion}
                    disabled={isSubmittingCode}
                  >
                    {isSubmittingCode ? (
                      <><span className="spinner-border spinner-border-sm" role="status"></span> Submitting...</>
                    ) : (
                      <><i className="bi bi-send-fill"></i>Submit Solution</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* FREE SANDBOX MODE (Split Layout matching Course Coding style) */
          <div className="row g-4 mb-5" style={{ minHeight: '740px' }}>
            {/* Left Pane: Code Editor */}
            <div className="col-lg-6 col-12 d-flex flex-column gap-3">
              <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 overflow-hidden d-flex flex-column" style={{ height: '740px' }}>
                <div className="bg-dark text-light py-1.5 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    {selectedLanguage === 'web' ? (
                      <div className="btn-group btn-group-sm">
                        {['html', 'css', 'javascript'].map(lang => (
                          <button
                            key={lang}
                            className={`btn btn-sm ${activeTab === lang ? 'btn-secondary fw-bold text-white' : 'btn-dark text-white text-opacity-50'}`}
                            onClick={() => setActiveTab(lang)}
                          >
                            {lang === 'javascript' ? 'JS' : lang.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="small font-monospace text-white text-opacity-80" style={{ fontSize: '0.74rem' }}>
                        <i className={`bi ${selectedLanguage === 'javascript' ? 'bi-filetype-js text-warning' : (selectedLanguage === 'java' ? 'bi-filetype-java text-danger' : 'bi-filetype-py text-warning')} me-1.5`}></i>
                        {selectedLanguage === 'javascript' ? 'main.js' : (selectedLanguage === 'python' ? 'main.py' : 'Main.java')}
                      </span>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    {selectedLanguage === 'web' && (
                      <div className="form-check form-switch mb-0 d-flex align-items-center gap-1.5 bg-secondary bg-opacity-25 px-2.5 py-0.5 rounded-pill border border-secondary border-opacity-30">
                        <input 
                          className="form-check-input mt-0" 
                          type="checkbox" 
                          role="switch" 
                          id="autoRunSwitchPg" 
                          checked={runMode === 'auto'}
                          onChange={() => setRunMode(runMode === 'auto' ? 'manual' : 'auto')}
                          style={{ cursor: 'pointer', transform: 'scale(0.8)' }}
                        />
                        <label className="form-check-label text-white-50 small fw-semibold mb-0" htmlFor="autoRunSwitchPg" style={{ cursor: 'pointer', fontSize: '0.7rem' }}>
                          Auto
                        </label>
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-success text-white fw-bold rounded-pill px-2.5 py-0.5 shadow-2xs d-inline-flex align-items-center gap-1 hover-shadow"
                      style={{ fontSize: '0.74rem' }}
                      onClick={runCode}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <><span className="spinner-border spinner-border-sm" role="status" style={{ width: '10px', height: '10px' }}></span> Running...</>
                      ) : (
                        <><i className="bi bi-play-fill fs-6"></i> Run Code</>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-grow-1" style={{ height: '680px' }}>
                  {selectedLanguage === 'web' && activeTab === 'html' && <Editor height="100%" language="html" theme={editorTheme} value={html} onChange={(val) => setHtml(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                  {selectedLanguage === 'web' && activeTab === 'css' && <Editor height="100%" language="css" theme={editorTheme} value={css} onChange={(val) => setCss(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                  {selectedLanguage === 'web' && activeTab === 'javascript' && <Editor height="100%" language="javascript" theme={editorTheme} value={js} onChange={(val) => setJs(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                  {selectedLanguage === 'javascript' && <Editor height="100%" language="javascript" theme={editorTheme} value={js} onChange={(val) => setJs(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                  {selectedLanguage === 'python' && <Editor height="100%" language="python" theme={editorTheme} value={pythonCode} onChange={(val) => setPythonCode(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                  {selectedLanguage === 'java' && <Editor height="100%" language="java" theme={editorTheme} value={javaCode} onChange={(val) => setJavaCode(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />}
                </div>
              </div>
            </div>

            {/* Right Pane: Live Preview (Web) OR Console + Stdin (Python/Java) */}
            <div className="col-lg-6 col-12 d-flex flex-column gap-3">
              {selectedLanguage === 'web' ? (
                <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 overflow-hidden d-flex flex-column" style={{ height: '740px' }}>
                  <div className="bg-dark text-light py-2 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                    <span className="small font-monospace text-white fw-semibold" style={{ fontSize: '0.78rem' }}>
                      <i className="bi bi-eye me-1.5 text-primary"></i>Live Web Render
                    </span>
                    <button 
                      type="button"
                      className="btn btn-sm btn-link text-decoration-none text-white-50 p-0"
                      onClick={() => setIsFullscreenPreview(true)}
                      title="Fullscreen Preview"
                    >
                      <i className="bi bi-arrows-angle-expand fs-6"></i>
                    </button>
                  </div>
                  <div className="flex-grow-1 bg-white" style={{ height: '440px' }}>
                    <iframe
                      title="Web Preview"
                      sandbox="allow-scripts"
                      srcDoc={previewDoc || `<!DOCTYPE html><html><head><style>${css}</style>${consoleInterceptor}</head><body>${html}<script>${js}</script></body></html>`}
                      className="w-100 h-100 border-0"
                    />
                  </div>
                  <div className="bg-dark border-top border-secondary border-opacity-25 p-2 px-3 d-flex justify-content-between align-items-center">
                    <span className="small text-white-50 font-monospace" style={{ fontSize: '0.72rem' }}>
                      <i className="bi bi-terminal me-1"></i> Console Output ({consoleLogs.length})
                    </span>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline-secondary py-0 px-2 border-0 text-white-50"
                      onClick={() => setConsoleLogs([])}
                      style={{ fontSize: '0.72rem' }}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="bg-dark text-white p-3 font-monospace overflow-auto" style={{ height: '220px', fontSize: '0.8rem' }}>
                    {consoleLogs.length === 0 ? (
                      <span className="text-secondary">&gt; Console ready. Logs will appear here.</span>
                    ) : (
                      consoleLogs.map((log, idx) => (
                        <div key={idx} className={`console-log-item ${log.type}`}>
                          <span className="console-log-time">[{log.time}]</span>
                          <span className="console-log-text">{log.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 overflow-hidden d-flex flex-column" style={{ height: '740px' }}>
                  <div className="card-header bg-dark text-white p-0 rounded-top-3 border-bottom border-secondary border-opacity-20">
                    <div className="nav nav-tabs border-0" role="tablist">
                      <button
                        className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeOutputTab === 'console' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                        onClick={() => setActiveOutputTab('console')}
                        type="button"
                      >
                        <i className="bi bi-terminal me-1.5 text-info"></i>Console Output
                      </button>
                      <button
                        className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeOutputTab === 'stdin' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                        onClick={() => setActiveOutputTab('stdin')}
                        type="button"
                      >
                        <i className="bi bi-keyboard me-1.5 text-warning"></i>Stdin Input
                      </button>
                    </div>
                  </div>

                  <div className="card-body p-3 flex-grow-1 overflow-auto d-flex flex-column">
                    {activeOutputTab === 'console' ? (
                      <div className="d-flex flex-column flex-grow-1 font-monospace bg-dark text-white rounded-3 p-3 position-relative" style={{ height: '100%', fontSize: '0.82rem' }}>
                        <div className="position-absolute top-0 end-0 mt-2 me-2" style={{ zIndex: 5 }}>
                          <button 
                            type="button" 
                            className="btn btn-sm btn-outline-secondary py-0.5 px-2 border-0 text-white text-opacity-50"
                            onClick={() => setConsoleLogs([])}
                          >
                            Clear
                          </button>
                        </div>
                        <div className="flex-grow-1 overflow-auto pe-2">
                          <pre className="mb-0 text-white" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                            {consoleLogs.length === 0 ? '> Program output will appear here.\n> Click "Run Code" above to execute.' : consoleLogs.map(l => `> [${l.time}] ${l.text}\n`).join('')}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <div className="d-flex flex-column h-100 gap-2">
                        <label htmlFor="pg-stdin" className="form-label fw-bold text-dark small mb-0">
                          Standard Input (stdin)
                        </label>
                        <span className="text-secondary small" style={{ fontSize: '0.75rem' }}>
                          Enter line-separated inputs before running your program.
                        </span>
                        <textarea
                          id="pg-stdin"
                          value={stdin}
                          onChange={(e) => setStdin(e.target.value)}
                          className="form-control font-monospace bg-light border-secondary border-opacity-20 text-dark p-2.5 flex-grow-1"
                          placeholder="e.g. 5&#10;10&#10;Alice"
                          style={{ fontSize: '0.85rem', resize: 'none' }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* PRACTICE QUESTIONS BANK (NextWave Row-by-Row Cards Offcanvas) */}
      {isQuestionDrawerOpen && (
        <div className="fullscreen-preview-overlay d-flex justify-content-end" style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 1050 }}>
          <div 
            className="h-100 bg-white shadow-2xl d-flex flex-column animate-slide-in-right border-start"
            style={{ width: '680px', maxWidth: '94vw', backgroundColor: '#f8fafc', color: 'var(--text-primary)' }}
          >
            {/* Drawer Header */}
            <div className="px-4 py-3 bg-dark text-white d-flex align-items-center justify-content-between border-bottom border-secondary border-opacity-25 shadow-sm">
              <div className="d-flex align-items-center gap-2.5">
                <div className="p-2 rounded-3 bg-secondary bg-opacity-20 border border-secondary border-opacity-30 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
                  <i className="bi bi-collection-play-fill text-warning fs-5"></i>
                </div>
                <div>
                  <h5 className="fw-bold mb-0 text-white fs-6">Practice Question Bank</h5>
                  <span className="text-white-50 small font-monospace" style={{ fontSize: '0.72rem' }}>
                    {questionsList.length} Questions Available
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setIsQuestionDrawerOpen(false)}
                className="btn btn-sm btn-outline-light rounded-circle p-0 d-flex align-items-center justify-content-center hover-shadow"
                style={{ width: '32px', height: '32px', transition: 'all 0.2s' }}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-3 border-bottom bg-white shadow-2xs">
              {/* Language Filter Tabs */}
              <div className="d-flex gap-1.5 mb-2.5 overflow-auto pb-1 scrollbar-none">
                {['all', 'python', 'javascript', 'web'].map(lang => (
                  <button
                    key={lang}
                    onClick={() => { setQuestionFilterLang(lang); fetchPlaygroundQuestions(lang); }}
                    className={`btn btn-sm rounded-pill px-3 fw-bold text-nowrap transition-all ${questionFilterLang === lang ? 'btn-dark shadow-2xs text-white' : 'btn-light border text-secondary'}`}
                    style={{ fontSize: '0.78rem' }}
                  >
                    {lang === 'all' ? 'All Languages' : lang === 'python' ? '🐍 Python' : lang === 'javascript' ? '🟨 JavaScript' : '🌐 Web'}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="input-group input-group-sm rounded-pill overflow-hidden border bg-light">
                <span className="input-group-text bg-transparent border-0 ps-3"><i className="bi bi-search text-muted"></i></span>
                <input
                  type="text"
                  value={questionSearchQuery}
                  onChange={(e) => setQuestionSearchQuery(e.target.value)}
                  className="form-control form-control-sm border-0 bg-transparent ps-1 shadow-none"
                  placeholder="Search questions by title or topic..."
                  style={{ fontSize: '0.84rem' }}
                />
              </div>
            </div>

            {/* NextWave-Style Row-by-Row Question Cards List */}
            <div className="flex-grow-1 p-3 overflow-auto">
              {isFetchingQuestions ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-success mb-2" role="status"></div>
                  <p className="text-muted small fw-semibold">Loading questions...</p>
                </div>
              ) : questionsList.length === 0 ? (
                <div className="card text-center p-4 border-dashed rounded-3 my-4 bg-white shadow-xs">
                  <i className="bi bi-journal-code display-5 text-muted mb-2"></i>
                  <h6 className="fw-bold mb-1">No Practice Questions Found</h6>
                  <p className="small text-muted mb-0">No questions available for {questionFilterLang.toUpperCase()} yet.</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {questionsList
                    .filter(q => {
                      const qLang = (q.language || '').toLowerCase();
                      if (questionFilterLang === 'javascript') return qLang === 'javascript' || qLang === 'js';
                      if (questionFilterLang === 'web') return qLang === 'web';
                      if (questionFilterLang === 'python') return qLang === 'python';
                      if (questionFilterLang === 'java') return qLang === 'java';
                      return true;
                    })
                    .filter(q => !questionSearchQuery || q.title.toLowerCase().includes(questionSearchQuery.toLowerCase()) || (q.module_title && q.module_title.toLowerCase().includes(questionSearchQuery.toLowerCase())))
                    .map((q, idx) => {
                      const parsedCases = q.test_cases ? (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases) : [];
                      const totalCases = Array.isArray(parsedCases) && parsedCases.length > 0 ? parsedCases.length : 5;
                      const difficulty = q.difficulty ? (q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1)) : (idx === 0 ? '-' : 'Easy');
                      const maxPoints = q.points || (idx === 1 ? 20 : 10);

                      return (
                        <div
                          key={q.id || idx}
                          className="card border rounded-3 p-3 bg-white cursor-pointer"
                          style={{
                            cursor: 'pointer',
                            transition: 'all 0.25s ease',
                            borderColor: '#e2e8f0',
                            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06), 0 1px 4px rgba(0, 0, 0, 0.04)'
                          }}
                          onClick={() => handleSelectQuestion(q)}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = '#818cf8';
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(99, 102, 241, 0.16), 0 2px 6px rgba(0, 0, 0, 0.04)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.06), 0 1px 4px rgba(0, 0, 0, 0.04)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            {/* Title & Lang Badge */}
                            <div style={{ flex: '1 1 180px', minWidth: '160px' }}>
                              <span className="fw-bold text-dark fs-6 d-block" style={{ color: '#1e293b' }}>
                                {q.title}
                              </span>
                              <div className="d-flex align-items-center gap-1.5 mt-1">
                                <span className="badge bg-secondary bg-opacity-15 text-secondary font-monospace" style={{ fontSize: '0.68rem' }}>
                                  {(q.language || selectedLanguage).toUpperCase()}
                                </span>
                                {q.module_title && (
                                  <span className="text-muted small" style={{ fontSize: '0.72rem' }}>• {q.module_title}</span>
                                )}
                              </div>
                            </div>

                            {/* Difficulty */}
                            <div style={{ width: '60px', textAlign: 'center' }}>
                              <span className="fw-semibold" style={{ color: difficulty === 'Easy' ? '#10b981' : difficulty === 'Medium' ? '#f59e0b' : difficulty === 'Hard' ? '#ef4444' : '#64748b', fontSize: '0.85rem' }}>
                                {difficulty}
                              </span>
                            </div>

                            {/* Latest Attempt */}
                            <div className="d-flex flex-column align-items-center" style={{ minWidth: '110px' }}>
                              <div className="d-flex align-items-baseline">
                                <span className="fw-bold text-dark fs-6">-</span>
                              </div>
                              <div style={{ width: '48px', height: '2.5px', background: '#7c3aed', borderRadius: '2px', margin: '2px 0 4px 0' }}></div>
                              <span className="badge rounded-1 px-1.5 py-0.5" style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.68rem', fontWeight: '500' }}>
                                Latest Attempt : -/-
                              </span>
                            </div>

                            {/* Latest Score */}
                            <div className="d-flex flex-column align-items-center" style={{ minWidth: '110px' }}>
                              <div className="d-flex align-items-baseline">
                                <span className="fw-bold text-dark fs-6">-</span>
                              </div>
                              <div style={{ width: '48px', height: '2.5px', background: '#7c3aed', borderRadius: '2px', margin: '2px 0 4px 0' }}></div>
                              <span className="badge rounded-1 px-1.5 py-0.5" style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.68rem', fontWeight: '500' }}>
                                Latest Score : -/-
                              </span>
                            </div>

                            {/* Status */}
                            <div className="d-flex align-items-center gap-1" style={{ minWidth: '85px', justifyContent: 'center' }}>
                              <span style={{ fontSize: '10px', color: '#94a3b8' }}>●</span>
                              <span className="fw-bold font-monospace" style={{ fontSize: '0.74rem', color: '#64748b', letterSpacing: '0.5px' }}>
                                UNSOLVED
                              </span>
                            </div>

                            {/* Arrow Action */}
                            <div className="d-flex align-items-center justify-content-end" style={{ width: '36px' }}>
                              <div 
                                className="d-flex align-items-center justify-content-center rounded-circle"
                                style={{
                                  width: '30px',
                                  height: '30px',
                                  border: '1.5px solid #7c3aed',
                                  color: '#7c3aed',
                                  background: 'transparent',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                <i className="bi bi-arrow-right fw-bold" style={{ fontSize: '0.9rem' }}></i>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Web Preview Modal */}
      {isFullscreenPreview && (
        <div className="fullscreen-preview-overlay d-flex flex-column">
          <div className="fullscreen-preview-header bg-dark text-white p-3 d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-30">
            <div className="d-flex align-items-center gap-3">
              <span className="fw-bold fs-6 text-info"><i className="bi bi-aspect-ratio-fill me-2 text-warning"></i> Live Web Preview (Fullscreen)</span>
            </div>
            <button 
              type="button"
              onClick={() => setIsFullscreenPreview(false)}
              className="btn btn-outline-light btn-sm ms-3"
            >
              <i className="bi bi-x-lg me-1"></i> Close Fullscreen
            </button>
          </div>
          <div className="flex-grow-1 p-4 d-flex justify-content-center align-items-center overflow-auto" style={{ backgroundColor: '#0f172a' }}>
            <div className="h-100 w-100 bg-white shadow-2xl rounded overflow-hidden position-relative">
              <iframe
                title="Fullscreen Preview"
                sandbox="allow-scripts"
                srcDoc={previewDoc || `<!DOCTYPE html><html><head><style>${css}</style>${consoleInterceptor}</head><body>${html}<script>${js}</script></body></html>`}
                className="w-100 h-100 border-0"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Playground;
