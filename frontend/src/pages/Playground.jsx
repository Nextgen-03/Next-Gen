import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { API_URL } from '../config';
import './Playground.css';

// ANSI Escape sequence parser for colorful terminal output
const renderAnsiText = (text) => {
  if (!text) return null;
  const ansiRegex = /\x1b\[([0-9;]+)m/g;
  const parts = [];
  let lastIndex = 0;
  let currentColor = null;

  let match;
  while ((match = ansiRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, match.index),
        color: currentColor
      });
    }
    const code = match[1];
    if (code === '0') {
      currentColor = null;
    } else if (code === '31' || code === '91') {
      currentColor = '#f87171'; // red
    } else if (code === '32' || code === '92') {
      currentColor = '#4ade80'; // green
    } else if (code === '33' || code === '93') {
      currentColor = '#facc15'; // yellow
    } else if (code === '34' || code === '94') {
      currentColor = '#60a5fa'; // blue
    } else if (code === '35' || code === '95') {
      currentColor = '#c084fc'; // purple
    } else if (code === '36' || code === '96') {
      currentColor = '#38bdf8'; // cyan
    } else if (code === '90') {
      currentColor = '#9ca3af'; // gray
    }
    lastIndex = ansiRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      color: currentColor
    });
  }

  return parts.map((p, i) => (
    <span key={i} style={p.color ? { color: p.color } : {}}>
      {p.text}
    </span>
  ));
};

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
    code: `# Python Hello World\nprint("Hello, NextGen Python Sandbox!")\nprint("This code executes securely in real-time.")`
  },
  fibonacci: {
    name: 'Fibonacci Generator',
    code: `# Fibonacci Sequence Calculator\ndef fibonacci(n):\n    sequence = [0, 1]\n    while len(sequence) < n:\n        sequence.append(sequence[-1] + sequence[-2])\n    return sequence[:n]\n\nterms = 10\nprint(f"First {terms} Fibonacci numbers:")\nprint(fibonacci(terms))\n\nprint("Calculation completed successfully.")`
  },
  input_demo: {
    name: 'Interactive Terminal Input',
    code: `# Interactive Terminal Input Demo\n# Type your response directly in the VS Code terminal below when prompted!\n\nname = input("Enter your name: ")\nprint(f"Hello, {name}! Welcome to NextGen Coding Playground.")\n\nage = int(input("Enter your age: "))\nprint(f"In 5 years, you will be {age + 5} years old!")\n\nlang = input("What is your favorite programming language? ")\nprint(f"Awesome! {lang} is an incredible choice! Happy Coding!")`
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
    name: 'Interactive Scanner Terminal',
    code: `// Interactive Scanner Terminal Demo\n// Type your responses directly in the VS Code terminal below when prompted!\nimport java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        System.out.print("Enter your name: ");\n        String name = scanner.nextLine();\n        System.out.println("Hello, " + name + "! Welcome to NextGen IDE.");\n        \n        System.out.print("Enter a number to double: ");\n        if (scanner.hasNextInt()) {\n            int num = scanner.nextInt();\n            System.out.println("Result: " + num + " * 2 = " + (num * 2));\n        }\n        scanner.close();\n    }\n}`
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

  // VS Code Interactive Terminal States
  const [terminalOutput, setTerminalOutput] = useState('');
  const [isProcessRunning, setIsProcessRunning] = useState(false);
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const socketRef = useRef(null);
  const terminalScrollRef = useRef(null);
  const terminalInputRef = useRef(null);
  
  const [activeTab, setActiveTab] = useState('html');
  const [runMode, setRunMode] = useState('auto');
  const [selectedTemplate, setSelectedTemplate] = useState('blank');
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [previewDoc, setPreviewDoc] = useState('');
  const [consoleLogs, setConsoleLogs] = useState([]);

  // Custom Sleek Modal / Dialog State
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'confirm', // 'confirm' | 'alert' | 'success' | 'danger' | 'warning' | 'info'
    icon: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    onConfirm: null,
    onCancel: null
  });

  const showConfirmModal = ({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'confirm', icon = '', onConfirm }) => {
    setModalConfig({
      isOpen: true,
      title,
      message,
      type,
      icon,
      confirmText,
      cancelText,
      onConfirm: () => {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
        if (onConfirm) onConfirm();
      },
      onCancel: () => {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const showAlertModal = ({ title = 'Notice', message, type = 'info', icon = '', buttonText = 'Got it', onOk = null }) => {
    setModalConfig({
      isOpen: true,
      title,
      message,
      type,
      icon,
      confirmText: buttonText,
      cancelText: null,
      onConfirm: () => {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
        if (onOk) onOk();
      },
      onCancel: () => {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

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

  // Socket.io initialization for VS Code interactive terminal
  useEffect(() => {
    const socketUrl = API_URL && API_URL.startsWith('http') ? API_URL : window.location.origin;
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      // socket connected
    });

    socket.on('terminal:started', () => {
      setIsProcessRunning(true);
      setIsLoading(false);
    });

    socket.on('terminal:data', (data) => {
      setTerminalOutput(prev => prev + data);
      setIsLoading(false);
    });

    socket.on('terminal:exit', ({ exitCode }) => {
      setIsProcessRunning(false);
      setIsLoading(false);
      setTerminalOutput(prev => prev + `\r\n\x1b[90m[Process completed with exit code ${exitCode ?? 0}]\x1b[0m\r\n`);
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  // Auto-scroll terminal internally (prevents outer page scrolling down)
  useEffect(() => {
    if (terminalScrollRef.current) {
      terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
    }
  }, [terminalOutput, isProcessRunning]);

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
      showAlertModal({
        title: 'No Test Cases',
        message: 'No executable test cases are defined for this question yet.',
        type: 'info',
        icon: 'bi-info-circle-fill'
      });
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

  // Sync Monaco Editor theme dynamically with CSS variables theme (vs-dark / vs)
  const [editorTheme, setEditorTheme] = useState(() => {
    const cur = document.documentElement.getAttribute('data-theme') || localStorage.getItem('theme') || 'light';
    return cur === 'dark' ? 'vs-dark' : 'vs';
  });

  useEffect(() => {
    const syncEditorTheme = () => {
      const cur = document.documentElement.getAttribute('data-theme') || localStorage.getItem('theme') || 'light';
      setEditorTheme(cur === 'dark' ? 'vs-dark' : 'vs');
    };

    const observer = new MutationObserver(syncEditorTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    window.addEventListener('storage', syncEditorTheme);
    syncEditorTheme();

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', syncEditorTheme);
    };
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
    window.scrollTo(0, 0);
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

  // Scroll console to bottom on new log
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
    showConfirmModal({
      title: `Switch to ${LANGUAGES[langKey]?.name || langKey}?`,
      message: 'This will reset your current console output and load the default starter template for this language.',
      confirmText: 'Switch Language',
      cancelText: 'Cancel',
      type: 'warning',
      icon: 'bi-arrow-repeat',
      onConfirm: () => {
        loadLanguageCode(langKey, langKey === 'web' ? 'blank' : 'hello');
      }
    });
  };

  const handleTemplateChange = (e) => {
    const templateName = e.target.value;
    if (!templateName) return;

    showConfirmModal({
      title: 'Load New Template?',
      message: 'Are you sure you want to load a new template? This will replace your current code changes.',
      confirmText: 'Load Template',
      cancelText: 'Keep Current',
      type: 'warning',
      icon: 'bi-file-earmark-code',
      onConfirm: () => {
        loadLanguageCode(selectedLanguage, templateName);
      }
    });
  };

  // Backend API code execution via server sandbox
  const executeBackendCode = async (langKey, codeContent) => {
    setIsLoading(true);
    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    setConsoleLogs([
      {
        type: 'log',
        text: `Compiling & Executing in secure sandbox...`,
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

      const runResult = response.data?.run || {};
      const respTimeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const logs = [];
      let termChunk = '';

      if (runResult.stdout) {
        logs.push({
          type: 'log',
          text: runResult.stdout.trimEnd(),
          time: respTimeString
        });
        termChunk += runResult.stdout;
      }

      if (runResult.stderr) {
        logs.push({
          type: 'error',
          text: runResult.stderr.trimEnd(),
          time: respTimeString
        });
        termChunk += `\x1b[31m${runResult.stderr}\x1b[0m`;
      }

      if (!runResult.stdout && !runResult.stderr) {
        logs.push({
          type: 'warn',
          text: `Program finished with exit code ${runResult.code ?? 0} (No output logs)`,
          time: respTimeString
        });
        termChunk += `\x1b[33m(Program finished with exit code ${runResult.code ?? 0} - No output)\x1b[0m\r\n`;
      } else {
        logs.push({
          type: 'log',
          text: `\n[Process completed with exit code ${runResult.code ?? 0}]`,
          time: respTimeString
        });
        termChunk += `\r\n\x1b[90m[Process completed with exit code ${runResult.code ?? 0}]\x1b[0m\r\n`;
      }

      setConsoleLogs(logs);
      setTerminalOutput(prev => prev + termChunk);

    } catch (err) {
      console.error("Code execution API error:", err);
      const errMsg = `Execution Failed: ${err.response?.data?.message || err.message}`;
      setConsoleLogs([
        {
          type: 'error',
          text: errMsg,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        }
      ]);
      setTerminalOutput(prev => prev + `\r\n\x1b[31m${errMsg}\x1b[0m\r\n`);
    } finally {
      setIsLoading(false);
      setIsProcessRunning(false);
    }
  };

  const handleTerminalSubmit = (e) => {
    if (e) e.preventDefault();
    if (!isProcessRunning) return;
    const val = terminalInput;
    // Echo in terminal output
    setTerminalOutput(prev => prev + val + '\r\n');
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('terminal:input', val);
    }
    if (val.trim()) {
      setTerminalHistory(prev => [...prev, val]);
      setHistoryIndex(-1);
    }
    setTerminalInput('');
  };

  const handleTerminalKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (terminalHistory.length > 0) {
        const nextIdx = historyIndex === -1 ? terminalHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setTerminalInput(terminalHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const nextIdx = historyIndex + 1;
        if (nextIdx < terminalHistory.length) {
          setHistoryIndex(nextIdx);
          setTerminalInput(terminalHistory[nextIdx]);
        } else {
          setHistoryIndex(-1);
          setTerminalInput('');
        }
      }
    } else if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      killTerminalProcess();
    }
  };

  const killTerminalProcess = () => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('terminal:kill');
    }
    setIsProcessRunning(false);
    setIsLoading(false);
  };

  const clearTerminal = () => {
    setTerminalOutput('');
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
      
      // Live interactive terminal execution via socket
      setIsLoading(true);
      setActiveOutputTab('console');
      setTerminalOutput(`\x1b[36m>>> Running ${LANGUAGES[selectedLanguage]?.name || selectedLanguage} in VS Code Terminal...\x1b[0m\r\n`);
      
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('terminal:start', {
          language: selectedLanguage,
          code: codeContent
        });
        setTimeout(() => {
          if (terminalInputRef.current) {
            terminalInputRef.current.focus();
          }
        }, 100);
      } else {
        // Fallback to HTTP execution if socket is not available
        executeBackendCode(selectedLanguage, codeContent);
      }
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
      showAlertModal({
        title: 'Share Link Copied!',
        message: 'Shareable Workspace URL has been copied to your clipboard. Anyone with this link can load this code snapshot.',
        type: 'success',
        icon: 'bi-clipboard-check-fill'
      });
    } catch (err) {
      console.error("Failed to generate share link:", err);
      showAlertModal({
        title: 'Share Link Error',
        message: 'Error generating shareable link. The code block might be too large.',
        type: 'danger',
        icon: 'bi-exclamation-octagon-fill'
      });
    }
  };

  const resetPlayground = () => {
    showConfirmModal({
      title: 'Reset Active Sandbox?',
      message: 'All unsaved modifications and console history in the active workspace will be cleared.',
      confirmText: 'Reset Workspace',
      cancelText: 'Cancel',
      type: 'danger',
      icon: 'bi-arrow-counterclockwise',
      onConfirm: () => {
        loadLanguageCode(selectedLanguage, selectedTemplate === 'custom' ? (selectedLanguage === 'web' ? 'blank' : 'hello') : selectedTemplate);
        setConsoleLogs([]);
        setTerminalOutput('');
      }
    });
  };

  return (
    <>
    <div className="container-fluid playground-container">
      


      {/* Active Question Problem Left Side & Editor Workspace Right Side */}
      {activeQuestion ? (
        <div className="row g-3 playground-question-layout flex-grow-1 overflow-hidden" style={{ minHeight: 0 }}>
          {/* Left Column: Problem Description Card */}
          <div className="col-lg-5 col-12 d-flex flex-column h-100 overflow-hidden">
            <div className="card shadow-sm border border-secondary border-opacity-10 rounded-4 h-100 d-flex flex-column overflow-hidden" style={{ backgroundColor: 'var(--bg-card)' }}>
              <div className="card-header bg-dark text-white py-2.5 px-3 rounded-top-4 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-primary bg-opacity-20 text-info border border-info border-opacity-30 rounded-pill px-2.5 py-1 font-monospace fw-bold" style={{ fontSize: '0.72rem' }}>
                    Q#{activeQuestion.id}
                  </span>
                  <span className="badge bg-warning text-dark fw-bold text-uppercase px-2 py-0.5" style={{ fontSize: '0.68rem' }}>
                    {activeQuestion.language || selectedLanguage}
                  </span>
                </div>

                <div className="d-flex align-items-center gap-1.5">
                  <button
                    onClick={() => handleNavigateQuestion('prev')}
                    disabled={!getSiblingQuestion('prev')}
                    className="btn btn-sm btn-outline-light rounded-pill px-2.5 py-0.5 text-white-50 hover-text-white d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '0.74rem' }}
                    title="Previous Question"
                  >
                    <i className="bi bi-chevron-left"></i> Prev
                  </button>
                  <button
                    onClick={() => handleNavigateQuestion('next')}
                    disabled={!getSiblingQuestion('next')}
                    className="btn btn-sm btn-outline-light rounded-pill px-2.5 py-0.5 text-white-50 hover-text-white d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '0.74rem' }}
                    title="Next Question"
                  >
                    Next <i className="bi bi-chevron-right"></i>
                  </button>
                  <div className="vr bg-secondary opacity-50 mx-1" style={{ height: '16px' }}></div>
                  <button 
                    onClick={handleExitQuestion} 
                    className="btn btn-sm btn-outline-light rounded-circle p-0 d-flex align-items-center justify-content-center"
                    style={{ width: '22px', height: '22px', fontSize: '0.75rem' }}
                    title="Exit Question & return to Sandbox Mode"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="card-body p-3.5 overflow-auto flex-grow-1" style={{ maxHeight: '720px' }}>
                <h5 className="fw-bold mb-3 d-flex align-items-center gap-2" style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  <i className="bi bi-patch-question-fill text-primary"></i> {activeQuestion.title}
                </h5>

                {activeQuestion.module_title && (
                  <div className="mb-3">
                    <span className="badge font-monospace px-2.5 py-1 rounded-pill" style={{ fontSize: '0.74rem', backgroundColor: 'rgba(234, 179, 8, 0.14)', color: 'var(--bs-warning-text-emphasis, #d97706)', border: '1px solid rgba(234, 179, 8, 0.3)' }}>
                      Topic: {activeQuestion.module_title}
                    </span>
                  </div>
                )}

                <div 
                  className="problem-description-content small mb-3"
                  style={{ lineHeight: '1.6', fontSize: '0.86rem', color: 'var(--text-secondary)' }}
                  dangerouslySetInnerHTML={{ __html: activeQuestion.description }}
                />

                {activeQuestion.reference_image && (
                  <div className="mt-3 p-3 rounded-3 border shadow-xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold small d-flex align-items-center" style={{ color: 'var(--text-primary)' }}>
                        <i className="bi bi-image-fill text-primary me-1.5 fs-6"></i>Target Design Mockup
                      </span>
                      <span className="badge bg-primary-subtle text-primary fw-bold" style={{ fontSize: '9px' }}>Reference Design</span>
                    </div>
                    <div className="text-center overflow-hidden rounded border p-2" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}>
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

                {activeQuestion.input_format && (
                  <div className="mt-3">
                    <strong className="small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem', color: 'var(--text-primary)' }}>Input Format:</strong>
                    <div className="p-2 rounded border small font-monospace" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                      {activeQuestion.input_format}
                    </div>
                  </div>
                )}
                {activeQuestion.output_format && (
                  <div className="mt-3">
                    <strong className="small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem', color: 'var(--text-primary)' }}>Output Format:</strong>
                    <div className="p-2 rounded border small font-monospace" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                      {activeQuestion.output_format}
                    </div>
                  </div>
                )}
                {activeQuestion.constraints && (
                  <div className="mt-3">
                    <strong className="small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem', color: 'var(--text-primary)' }}>Constraints:</strong>
                    <div className="p-2 rounded border small font-monospace" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                      {activeQuestion.constraints}
                    </div>
                  </div>
                )}

                {(() => {
                  const parsedExamples = typeof activeQuestion.examples === 'string' ? JSON.parse(activeQuestion.examples) : (activeQuestion.examples || []);
                  if (parsedExamples.length === 0) return null;
                  return (
                    <div className="mt-4 border-top pt-3" style={{ borderColor: 'var(--card-border)' }}>
                      <strong className="small d-block mb-2.5 font-monospace" style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>Example Cases:</strong>
                      <div className="d-flex flex-column gap-3">
                        {parsedExamples.map((ex, exIdx) => (
                          <div key={exIdx} className="p-3 rounded border small" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                            <div className="mb-2">
                              <span className="fw-bold font-monospace" style={{ fontSize: '0.74rem', color: 'var(--text-primary)' }}>Example {exIdx + 1}:</span>
                            </div>
                            <div className="font-monospace" style={{ fontSize: '0.74rem', lineHeight: '1.6', color: 'var(--text-primary)' }}>
                              <div className="mb-2">
                                <strong className="d-block small mb-1" style={{ color: 'var(--text-muted)' }}>Input:</strong>
                                <pre className="m-0 p-2 rounded border font-monospace" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)', whiteSpace: 'pre-wrap', fontSize: '0.76rem' }}>{ex.input || '(empty)'}</pre>
                              </div>
                              <div className="mb-2">
                                <strong className="d-block small mb-1" style={{ color: 'var(--text-muted)' }}>Output:</strong>
                                <pre className="m-0 p-2 rounded border font-monospace" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)', whiteSpace: 'pre-wrap', fontSize: '0.76rem' }}>{ex.output}</pre>
                              </div>
                              {ex.explanation && (
                                <div className="mt-2" style={{ color: 'var(--text-secondary)' }}>
                                  <strong style={{ color: 'var(--text-primary)' }}>Explanation:</strong> <span style={{ whiteSpace: 'pre-wrap' }}>{ex.explanation}</span>
                                </div>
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

          {/* Right Column: Code Editor & Console Workspace */}
          <div className="col-lg-7 col-12 d-flex flex-column h-100 overflow-hidden">
            <div className="playground-card shadow-lg border rounded-4 overflow-hidden h-100 d-flex flex-column flex-grow-1">
              {/* Top Control Bar */}
              <div className="playground-toolbar d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-1.5 border-bottom flex-shrink-0">
                <div className="d-flex align-items-center gap-2">
                  <button 
                    onClick={handleExitQuestion} 
                    className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1 font-monospace fw-bold d-inline-flex align-items-center gap-1 shadow-2xs"
                    style={{ fontSize: '0.78rem' }}
                    title="Exit Problem & return to Sandbox"
                  >
                    <i className="bi bi-arrow-left"></i> Sandbox
                  </button>

                  <div className="vr bg-secondary opacity-30 my-1 d-none d-sm-block" style={{ height: '20px' }}></div>

                  {selectedLanguage === 'web' ? (
                    <div className="playground-tabs p-0.5 border rounded-3 shadow-2xs">
                      <button 
                        onClick={() => setActiveTab('html')} 
                        className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'html' ? 'active fw-bold' : ''}`}
                        style={{ fontSize: '0.8rem' }}
                      >
                        <i className="bi bi-filetype-html tab-icon-html me-1 fs-6"></i> index.html
                      </button>
                      <button 
                        onClick={() => setActiveTab('css')} 
                        className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'css' ? 'active fw-bold' : ''}`}
                        style={{ fontSize: '0.8rem' }}
                      >
                        <i className="bi bi-filetype-css tab-icon-css me-1 fs-6"></i> style.css
                      </button>
                      <button 
                        onClick={() => setActiveTab('javascript')} 
                        className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'javascript' ? 'active fw-bold' : ''}`}
                        style={{ fontSize: '0.8rem' }}
                      >
                        <i className="bi bi-filetype-js tab-icon-js me-1 fs-6"></i> script.js
                      </button>
                    </div>
                  ) : (
                    <div className="fw-bold small py-1 px-3 border rounded-3 shadow-2xs font-monospace d-flex align-items-center gap-1.5" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}>
                      <i className="bi bi-file-code-fill text-primary"></i>
                      {selectedLanguage === 'javascript' ? 'index.js' : (selectedLanguage === 'python' ? 'main.py' : 'Main.java')}
                    </div>
                  )}
                </div>

                <div className="d-flex align-items-center justify-content-end gap-2 flex-wrap ms-auto">
                  <button
                    onClick={runQuestionTestCases}
                    disabled={isTestingCode || isSubmittingCode}
                    className="btn btn-sm btn-success text-white fw-bold rounded-pill px-3 py-1 shadow-2xs d-inline-flex align-items-center gap-1.5 hover-shadow"
                    style={{ fontSize: '0.82rem' }}
                  >
                    {isTestingCode ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" style={{ width: '0.8rem', height: '0.8rem' }}></span>
                        Testing...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-play-circle-fill"></i> Run Test Cases
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleSubmitQuestion}
                    disabled={isTestingCode || isSubmittingCode}
                    className="btn btn-sm btn-warning text-dark fw-bold rounded-pill px-3 py-1 shadow-2xs d-inline-flex align-items-center gap-1.5 hover-shadow"
                    style={{ fontSize: '0.82rem' }}
                  >
                    {isSubmittingCode ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" style={{ width: '0.8rem', height: '0.8rem' }}></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send-check-fill"></i> Submit Solution
                      </>
                    )}
                  </button>

                  {getSiblingQuestion('next') && (
                    <button
                      onClick={() => handleNavigateQuestion('next')}
                      className="btn btn-sm btn-outline-secondary fw-bold rounded-pill px-3 py-1 shadow-2xs d-inline-flex align-items-center gap-1 hover-shadow"
                      style={{ fontSize: '0.82rem' }}
                      title="Proceed to Next Question"
                    >
                      Next <i className="bi bi-arrow-right-short fs-5"></i>
                    </button>
                  )}

                  <div className="vr bg-secondary opacity-30 my-1 d-none d-md-block" style={{ height: '20px' }}></div>

                  <button 
                    onClick={downloadCode} 
                    className="btn btn-sm border rounded-circle d-flex align-items-center justify-content-center shadow-2xs hover-shadow" 
                    title="Download Code" 
                    style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}
                  >
                    <i className="bi bi-download" style={{ fontSize: '0.8rem' }}></i>
                  </button>

                  <button 
                    onClick={resetPlayground} 
                    className="btn btn-sm border border-danger border-opacity-30 text-danger rounded-circle d-flex align-items-center justify-content-center shadow-2xs hover-shadow" 
                    title="Reset to Initial Question Code" 
                    style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-card)' }}
                  >
                    <i className="bi bi-arrow-counterclockwise" style={{ fontSize: '0.8rem' }}></i>
                  </button>
                </div>
              </div>

              {/* IDE Editor Inner */}
              <div className="flex-grow-1 position-relative border-bottom" style={{ minHeight: '380px' }}>
                {selectedLanguage === 'web' && activeTab === 'html' && (
                  <Editor height="100%" language="html" theme={editorTheme} value={html} onChange={(val) => setHtml(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                )}
                {selectedLanguage === 'web' && activeTab === 'css' && (
                  <Editor height="100%" language="css" theme={editorTheme} value={css} onChange={(val) => setCss(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                )}
                {selectedLanguage === 'web' && activeTab === 'javascript' && (
                  <Editor height="100%" language="javascript" theme={editorTheme} value={js} onChange={(val) => setJs(val || '')} options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, wordWrap: 'on' }} />
                )}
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

              {/* Test Results / Preview Section Below Editor */}
              <div className="p-3 border-top" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', minHeight: '180px', maxHeight: '250px', overflowY: 'auto' }}>
                {submissionSuccess && testResults && testResults.passed === testResults.total && (
                  <div className="alert alert-success border-0 shadow-sm rounded-3 p-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2.5">
                      <div className="bg-success text-white p-2 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
                        <i className="bi bi-check-lg fs-5"></i>
                      </div>
                      <div>
                        <h6 className="fw-bold text-success mb-0">🎉 Outstanding Solution Submitted!</h6>
                        <span className="small" style={{ color: 'var(--text-secondary)' }}>All test cases passed cleanly. Your solution has been saved.</span>
                      </div>
                    </div>
                    {getSiblingQuestion('next') && (
                      <button
                        onClick={() => handleNavigateQuestion('next')}
                        className="btn btn-sm btn-success text-white fw-bold rounded-pill px-3.5 py-1.5 shadow-sm d-inline-flex align-items-center gap-2 hover-shadow"
                      >
                        Proceed to Next Question (Q#{getSiblingQuestion('next').id}) <i className="bi bi-arrow-right-circle-fill"></i>
                      </button>
                    )}
                  </div>
                )}

                {testResults ? (
                  <div>
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="fw-bold small" style={{ color: 'var(--text-primary)' }}><i className="bi bi-shield-check me-1.5 text-warning"></i> Test Case Execution Results</span>
                      <span className={`badge ${testResults.passed === testResults.total ? 'bg-success' : 'bg-danger'}`}>
                        Passed: {testResults.passed} / {testResults.total}
                      </span>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      {testResults.results.map((tr, idx) => (
                        <div key={idx} className={`p-2.5 rounded border small font-monospace ${tr.passed ? 'bg-success bg-opacity-10 border-success border-opacity-30 text-success' : 'bg-danger bg-opacity-10 border-danger border-opacity-30 text-danger'}`}>
                          <div className="d-flex justify-content-between fw-bold mb-1">
                            <span>Test Case #{tr.index} {tr.isPublic ? '(Public)' : '(Private)'}</span>
                            <span>{tr.passed ? 'PASSED' : 'FAILED'}</span>
                          </div>
                          <div>Input: <code>{tr.input || '(empty)'}</code></div>
                          <div>Expected: <code>{tr.expected}</code></div>
                          <div>Actual: <code>{tr.actual}</code></div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 small" style={{ color: 'var(--text-muted)' }}>
                    <i className="bi bi-info-circle me-1.5"></i> Click <strong style={{ color: 'var(--text-primary)' }}>Submit Solution</strong> or <strong style={{ color: 'var(--text-primary)' }}>Run Test Cases</strong> to evaluate your solution.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="playground-card shadow-lg border rounded-4 overflow-hidden flex-grow-1 d-flex flex-column" style={{ minHeight: 0 }}>
          {/* Unified IDE Top Control Bar */}
          <div className="playground-toolbar d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-1.5 border-bottom flex-shrink-0">
            
            {/* Left: Language Selector + File Tabs */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {/* Language Selector Dropdown */}
              <div className="d-flex align-items-center gap-1.5">
                <span className="p-1 rounded-2 border d-inline-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }} title="NextGen IDE Workspace">
                  <i className="bi bi-code-slash text-warning" style={{ fontSize: '0.85rem' }}></i>
                </span>
                <select 
                  value={selectedLanguage} 
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="form-select form-select-sm border rounded-pill px-2.5 py-1 font-monospace fw-bold shadow-none"
                  style={{ width: '115px', fontSize: '0.8rem', cursor: 'pointer', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}
                  aria-label="Select Programming Language"
                >
                  <option value="web">Web</option>
                  <option value="python">Python 3</option>
                  <option value="java">Java 15</option>
                </select>
              </div>

              <div className="vr bg-secondary opacity-30 my-1 d-none d-sm-block" style={{ height: '20px' }}></div>

              {/* File Tabs Area */}
              {selectedLanguage === 'web' ? (
                <div className="playground-tabs p-0.5 border rounded-3 shadow-2xs">
                  <button 
                    onClick={() => setActiveTab('html')} 
                    className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'html' ? 'active fw-bold' : ''}`}
                    style={{ fontSize: '0.8rem' }}
                  >
                    <i className="bi bi-filetype-html tab-icon-html me-1 fs-6"></i> index.html
                  </button>
                  <button 
                    onClick={() => setActiveTab('css')} 
                    className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'css' ? 'active fw-bold' : ''}`}
                    style={{ fontSize: '0.8rem' }}
                  >
                    <i className="bi bi-filetype-css tab-icon-css me-1 fs-6"></i> style.css
                  </button>
                  <button 
                    onClick={() => setActiveTab('javascript')} 
                    className={`playground-tab-btn px-2.5 py-1 rounded-2 ${activeTab === 'javascript' ? 'active fw-bold' : ''}`}
                    style={{ fontSize: '0.8rem' }}
                  >
                    <i className="bi bi-filetype-js tab-icon-js me-1 fs-6"></i> script.js
                  </button>
                </div>
              ) : (
                <div className="fw-bold small py-1 px-3 border rounded-3 shadow-2xs font-monospace d-flex align-items-center gap-1.5" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}>
                  <i className="bi bi-file-code-fill text-primary"></i>
                  {selectedLanguage === 'python' ? 'main.py' : 'Main.java'}
                </div>
              )}
            </div>

            {/* Center: Practice Question Bank */}
            <div className="d-flex align-items-center gap-2">
              <button
                onClick={handleOpenQuestionDrawer}
                className="btn btn-sm btn-warning text-dark fw-bold rounded-pill px-3 py-1 shadow-2xs d-inline-flex align-items-center gap-1.5 hover-shadow transition-all"
                style={{ fontSize: '0.78rem' }}
              >
                <i className="bi bi-collection-play-fill fs-6"></i> Practice Question Bank
              </button>
            </div>

            {/* Right: Auto-run + Run Code + Quick Utility Icons */}
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {selectedLanguage === 'web' && (
                <div className="form-check form-switch mb-0 d-flex align-items-center gap-1.5 px-2.5 py-1 rounded-pill border shadow-2xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                  <input 
                    className="form-check-input mt-0" 
                    type="checkbox" 
                    role="switch" 
                    id="autoRunSwitch" 
                    checked={runMode === 'auto'}
                    onChange={() => setRunMode(runMode === 'auto' ? 'manual' : 'auto')}
                    style={{ cursor: 'pointer', width: '2rem', height: '1rem' }}
                  />
                  <label className="form-check-label small fw-semibold mb-0" htmlFor="autoRunSwitch" style={{ cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Auto-run
                  </label>
                </div>
              )}

              <button 
                onClick={runCode} 
                disabled={isLoading || (selectedLanguage === 'web' && runMode === 'auto')}
                className={`btn btn-sm px-3.5 py-1 rounded-pill fw-bold d-inline-flex align-items-center gap-1.5 shadow-2xs ${
                  isLoading || (selectedLanguage === 'web' && runMode === 'auto')
                    ? 'btn-secondary opacity-50' 
                    : 'btn-success text-white hover-shadow'
                }`}
                style={{ fontSize: '0.82rem' }}
              >
                {isLoading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" style={{ width: '0.8rem', height: '0.8rem' }}></span>
                    <span>Compiling...</span>
                  </>
                ) : (
                  <>
                    <i className="bi bi-play-fill fs-6"></i>
                    <span>Run Code</span>
                  </>
                )}
              </button>

              <div className="vr bg-secondary opacity-30 my-1 d-none d-md-block" style={{ height: '20px' }}></div>

              <button 
                onClick={downloadCode} 
                className="btn btn-sm border rounded-circle d-flex align-items-center justify-content-center shadow-2xs hover-shadow" 
                title="Download Code" 
                style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}
              >
                <i className="bi bi-download" style={{ fontSize: '0.8rem' }}></i>
              </button>

              <button 
                onClick={shareCode} 
                className="btn btn-sm border rounded-circle d-flex align-items-center justify-content-center shadow-2xs hover-shadow" 
                title="Share Code" 
                style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--card-border)' }}
              >
                <i className="bi bi-share-fill" style={{ fontSize: '0.8rem' }}></i>
              </button>

              <button 
                onClick={resetPlayground} 
                className="btn btn-sm border border-danger border-opacity-30 text-danger rounded-circle d-flex align-items-center justify-content-center shadow-2xs hover-shadow" 
                title="Reset Sandbox" 
                style={{ width: '32px', height: '32px', backgroundColor: 'var(--bg-card)' }}
              >
                <i className="bi bi-arrow-counterclockwise" style={{ fontSize: '0.8rem' }}></i>
              </button>
            </div>
          </div>

        {/* IDE Split Area with Mouse-Draggable Resize Divider */}
        <div 
          ref={playgroundSplitRef}
          className={`playground-split-flex-container d-flex position-relative w-100 flex-grow-1 ${isDragging ? 'dragging-active' : ''}`}
          style={{ userSelect: isDragging ? 'none' : 'auto', minHeight: 0, height: '100%', gap: '0' }}
        >
          
          {/* Editor Side */}
          <div 
            className="editor-wrapper flex-shrink-0"
            style={{ width: `calc(${splitPercentage}% - 5px)` }}
          >

            <div className="editor-container-inner">
              {selectedLanguage === 'web' && activeTab === 'html' && (
                <Editor
                  height="100%"
                  language="html"
                  theme={editorTheme}
                  value={html}
                  onChange={(val) => setHtml(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}
              {selectedLanguage === 'web' && activeTab === 'css' && (
                <Editor
                  height="100%"
                  language="css"
                  theme={editorTheme}
                  value={css}
                  onChange={(val) => setCss(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}
              {selectedLanguage === 'web' && activeTab === 'javascript' && (
                <Editor
                  height="100%"
                  language="javascript"
                  theme={editorTheme}
                  value={js}
                  onChange={(val) => setJs(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}
              
              {selectedLanguage === 'javascript' && (
                <Editor
                  height="100%"
                  language="javascript"
                  theme={editorTheme}
                  value={js}
                  onChange={(val) => setJs(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}

              {selectedLanguage === 'python' && (
                <Editor
                  height="100%"
                  language="python"
                  theme={editorTheme}
                  value={pythonCode}
                  onChange={(val) => setPythonCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}

              {selectedLanguage === 'java' && (
                <Editor
                  height="100%"
                  language="java"
                  theme={editorTheme}
                  value={javaCode}
                  onChange={(val) => setJavaCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                    wordWrap: 'on',
                    scrollBeyondLastLine: false,
                    padding: { top: 10 }
                  }}
                />
              )}
            </div>
          </div>

          {/* Mouse-Draggable Resize Divider */}
          <div 
            className="drag-resize-divider d-flex align-items-center justify-content-center flex-shrink-0"
            onMouseDown={handleDividerMouseDown}
            title="Drag left or right to resize preview width"
            style={{
              width: '10px',
              cursor: 'col-resize',
              backgroundColor: isDragging ? '#0ea5e9' : 'rgba(0, 0, 0, 0.06)',
              borderLeft: '1px solid rgba(0, 0, 0, 0.08)',
              borderRight: '1px solid rgba(0, 0, 0, 0.08)',
              transition: isDragging ? 'none' : 'background-color 0.2s',
              zIndex: 10
            }}
          >
            <div style={{ width: '3px', height: '28px', backgroundColor: isDragging ? '#ffffff' : '#94a3b8', borderRadius: '2px' }}></div>
          </div>

          {/* Preview + Console / VS Code Terminal Side */}
          <div 
            className="preview-console-wrapper flex-grow-1"
            style={{ width: `calc(${100 - splitPercentage}% - 5px)`, pointerEvents: isDragging ? 'none' : 'auto' }}
          >
            {selectedLanguage === 'web' ? (
              <>
                {/* Live Web Preview */}
                <div className="preview-container">
                  <div className="bg-light px-3 py-2 border-bottom d-flex justify-content-between align-items-center" style={{ backgroundColor: 'var(--bg-color)' }}>
                    <div className="d-flex align-items-center gap-2">
                      <span className="small text-secondary fw-bold">
                        <i className="bi bi-browser-chrome text-primary me-2"></i> Live Web Preview
                      </span>
                    </div>
                    
                    <button 
                      onClick={() => setIsFullscreenPreview(true)}
                      className="btn btn-sm btn-link text-decoration-none text-muted p-0 hover-primary"
                      title="Fullscreen preview"
                    >
                      <i className="bi bi-fullscreen fs-6"></i>
                    </button>
                  </div>
                  
                  <div className="flex-grow-1 bg-white">
                    {previewDoc ? (
                      <iframe
                        title="Code Playground Preview"
                        sandbox="allow-scripts"
                        srcDoc={previewDoc}
                        className="preview-iframe w-100 h-100 border-0"
                      />
                    ) : (
                      <div className="d-flex align-items-center justify-content-center h-100 text-muted italic small">
                        Click "Run Code" to compile
                      </div>
                    )}
                  </div>
                </div>

                {/* Console Log & Test Results Panel */}
                <div className="console-container">
                  <div className="console-header-bar d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center gap-2">
                      <button 
                        onClick={() => setActiveOutputTab('console')}
                        className={`btn btn-sm py-1 px-2.5 rounded-pill font-monospace small ${activeOutputTab === 'console' ? 'btn-warning text-dark fw-bold' : 'btn-outline-secondary text-white-50 border-0'}`}
                      >
                        <i className="bi bi-terminal-fill me-1"></i> Console Logs ({consoleLogs.length})
                      </button>

                      {activeQuestion && (
                        <button 
                          onClick={() => setActiveOutputTab('testresults')}
                          className={`btn btn-sm py-1 px-2.5 rounded-pill font-monospace small ${activeOutputTab === 'testresults' ? 'btn-success text-white fw-bold' : 'btn-outline-secondary text-white-50 border-0'}`}
                        >
                          <i className="bi bi-check-all me-1"></i> Test Results {testResults ? `(${testResults.passed}/${testResults.total})` : ''}
                        </button>
                      )}
                    </div>
                    
                    {activeOutputTab === 'console' && (
                      <button 
                        onClick={() => setConsoleLogs([])}
                        className="btn btn-sm btn-outline-secondary border-0 text-white-50 hover-primary p-1"
                        title="Clear Console"
                        style={{ fontSize: '0.8rem' }}
                      >
                        <i className="bi bi-slash-circle me-1"></i> Clear
                      </button>
                    )}
                  </div>

                  {activeOutputTab === 'console' ? (
                    <div className="console-logs">
                      {consoleLogs.length === 0 ? (
                        <div className="console-empty">
                          Console is empty. Run your program to view output logs or exceptions.
                        </div>
                      ) : (
                        consoleLogs.map((log, index) => (
                          <div className={`console-log-item ${log.type}`} key={index}>
                            <span className="console-log-time">[{log.time}]</span>
                            <span className="console-log-text">{log.text}</span>
                          </div>
                        ))
                      )}
                      <div ref={consoleLogsEndRef} />
                    </div>
                  ) : (
                    <div className="test-results-panel p-3 overflow-auto text-light" style={{ maxHeight: '240px' }}>
                      {!testResults ? (
                        <div className="text-center py-4 text-white-50 small">
                          <i className="bi bi-play-circle fs-3 text-warning mb-2 d-block"></i>
                          Click <strong>"Run Test Cases"</strong> in the problem header above to evaluate your code solution.
                        </div>
                      ) : (
                        <div>
                          <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-secondary border-opacity-25">
                            <span className="fw-bold fs-6 text-white">
                              Test Case Evaluation: {testResults.passed} / {testResults.total} Passed
                            </span>
                            <span className={`badge ${testResults.passed === testResults.total ? 'bg-success' : 'bg-danger'} px-3 py-1.5 fs-6`}>
                              {testResults.passed === testResults.total ? '✅ ALL PASSED' : '❌ SOME FAILED'}
                            </span>
                          </div>

                          <div className="d-flex flex-column gap-2">
                            {testResults.results.map((res, idx) => (
                              <div 
                                key={idx}
                                className={`p-3 rounded-3 border ${res.passed ? 'bg-success bg-opacity-10 border-success border-opacity-25' : 'bg-danger bg-opacity-10 border-danger border-opacity-25'}`}
                              >
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                  <span className="fw-bold small text-white">
                                    Test Case #{res.index} {res.isPublic ? '' : '(Hidden)'}
                                  </span>
                                  <span className={`badge ${res.passed ? 'bg-success' : 'bg-danger'} text-white`}>
                                    {res.passed ? '✓ PASSED' : '✕ FAILED'}
                                  </span>
                                </div>

                                <div className="small text-white-50 font-monospace mt-1">
                                  {res.input && <div><strong>Input:</strong> <code>{res.input}</code></div>}
                                  <div><strong>Expected Output:</strong> <code className="text-success">{res.expected}</code></div>
                                  <div><strong>Your Output:</strong> <code className={res.passed ? 'text-success' : 'text-danger'}>{res.actual}</code></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* VS Code Integrated Interactive Terminal for Python, Java, etc. */
              <div className="vscode-terminal-wrapper d-flex flex-column h-100">
                <div className="vscode-terminal-header d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-1">
                    <button 
                      onClick={() => setActiveOutputTab('console')}
                      className={`vscode-term-tab ${activeOutputTab === 'console' ? 'active' : ''}`}
                    >
                      <i className="bi bi-terminal me-1.5 text-warning"></i>
                      <span>TERMINAL</span>
                      {isProcessRunning && <span className="term-running-indicator" title="Process running"></span>}
                    </button>

                    {activeQuestion && (
                      <button 
                        onClick={() => setActiveOutputTab('testresults')}
                        className={`vscode-term-tab ${activeOutputTab === 'testresults' ? 'active' : ''}`}
                      >
                        <i className="bi bi-check2-circle me-1.5 text-success"></i>
                        <span>TEST RESULTS {testResults ? `(${testResults.passed}/${testResults.total})` : ''}</span>
                      </button>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    {isProcessRunning && (
                      <button 
                        onClick={killTerminalProcess}
                        className="btn btn-sm btn-danger py-0.5 px-2 font-monospace d-flex align-items-center gap-1 shadow-sm"
                        title="Stop / Terminate Process (Ctrl+C)"
                        style={{ fontSize: '0.78rem', borderRadius: '4px' }}
                      >
                        <i className="bi bi-stop-fill"></i> Stop
                      </button>
                    )}

                    <button 
                      onClick={clearTerminal}
                      className="btn btn-sm text-secondary py-0.5 px-2 hover-light border-0"
                      title="Clear Terminal Output"
                      style={{ fontSize: '0.82rem', background: 'transparent' }}
                    >
                      <i className="bi bi-trash3 text-muted"></i>
                    </button>
                  </div>
                </div>

                {activeOutputTab === 'console' ? (
                  <div 
                    className="vscode-terminal-body flex-grow-1 d-flex flex-column"
                    onClick={() => {
                      if (terminalInputRef.current) {
                        terminalInputRef.current.focus();
                      }
                    }}
                  >
                    <div ref={terminalScrollRef} className="terminal-content-area flex-grow-1 overflow-auto p-3">
                      {!terminalOutput && !isProcessRunning ? (
                        <div className="terminal-welcome-msg p-3 text-secondary font-monospace">
                          <div className="text-warning fw-bold mb-1">
                            <i className="bi bi-terminal-fill me-2"></i>NextGen VS Code Integrated Terminal
                          </div>
                          <div className="small text-white-50">
                            Type inputs directly on the active prompt cursor below when your code requests <code>input()</code> or <code>Scanner</code>.
                          </div>
                          <div className="mt-3 small text-muted">
                            Press <kbd className="bg-dark text-light border border-secondary px-1.5 py-0.5 rounded">Run</kbd> or <kbd className="bg-dark text-light border border-secondary px-1.5 py-0.5 rounded">Ctrl + Enter</kbd> to launch.
                          </div>
                        </div>
                      ) : (
                        <div className="terminal-stream-log font-monospace">
                          <pre className="terminal-pre-stream m-0 p-0">{renderAnsiText(terminalOutput)}</pre>
                          
                          {/* Direct In-Terminal Interactive Input Line */}
                          <div className="terminal-interactive-line d-flex align-items-center mt-1">
                            <span className="terminal-prompt-prefix font-monospace text-warning fw-bold me-2 user-select-none">
                              {isProcessRunning ? '❯' : '$'}
                            </span>
                            <input 
                              ref={terminalInputRef}
                              type="text"
                              value={terminalInput}
                              onChange={(e) => setTerminalInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleTerminalSubmit(e);
                                } else {
                                  handleTerminalKeyDown(e);
                                }
                              }}
                              disabled={!isProcessRunning && !!terminalOutput}
                              placeholder={isProcessRunning ? "Type input & press Enter..." : (terminalOutput ? "" : "Click Run above...")}
                              className="terminal-active-input flex-grow-1 font-monospace"
                              autoComplete="off"
                              spellCheck="false"
                              autoFocus
                            />
                            {isProcessRunning && !terminalInput && (
                              <span className="terminal-live-cursor-blink"></span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="test-results-panel p-3 flex-grow-1 overflow-auto text-light" style={{ backgroundColor: '#181818' }}>
                    {!testResults ? (
                      <div className="text-center py-5 text-white-50 small">
                        <i className="bi bi-play-circle fs-2 text-warning mb-2 d-block"></i>
                        Click <strong>"Run Test Cases"</strong> in the problem header above to evaluate your code solution.
                      </div>
                    ) : (
                      <div>
                        <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-secondary border-opacity-25">
                          <span className="fw-bold fs-6 text-white">
                            Test Case Evaluation: {testResults.passed} / {testResults.total} Passed
                          </span>
                          <span className={`badge ${testResults.passed === testResults.total ? 'bg-success' : 'bg-danger'} px-3 py-1.5 fs-6`}>
                            {testResults.passed === testResults.total ? '✅ ALL PASSED' : '❌ SOME FAILED'}
                          </span>
                        </div>

                        <div className="d-flex flex-column gap-2">
                          {testResults.results.map((res, idx) => (
                            <div 
                              key={idx}
                              className={`p-3 rounded-3 border ${res.passed ? 'bg-success bg-opacity-10 border-success border-opacity-25' : 'bg-danger bg-opacity-10 border-danger border-opacity-25'}`}
                            >
                              <div className="d-flex justify-content-between align-items-center mb-1">
                                <span className="fw-bold small text-white">
                                  Test Case #{res.index} {res.isPublic ? '' : '(Hidden)'}
                                </span>
                                <span className={`badge ${res.passed ? 'bg-success' : 'bg-danger'} text-white`}>
                                  {res.passed ? '✓ PASSED' : '✕ FAILED'}
                                </span>
                              </div>

                              <div className="small text-white-50 font-monospace mt-1">
                                {res.input && <div><strong>Input:</strong> <code>{res.input}</code></div>}
                                <div><strong>Expected Output:</strong> <code className="text-success">{res.expected}</code></div>
                                <div><strong>Your Output:</strong> <code className={res.passed ? 'text-success' : 'text-danger'}>{res.actual}</code></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

        {/* Fullscreen Preview Modal */}
        {isFullscreenPreview && selectedLanguage === 'web' && (
          <div className="fullscreen-preview-overlay d-flex flex-column">
            <div className="fullscreen-preview-header bg-dark text-white p-3 d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-30">
              <div className="d-flex align-items-center gap-3">
                <span className="fw-bold fs-6 text-info"><i className="bi bi-aspect-ratio-fill me-2 text-warning"></i> NextGen Sandbox Preview (Fullscreen)</span>
              </div>

              <div className="d-flex align-items-center gap-2">
                <button 
                  type="button"
                  onClick={() => setIsFullscreenPreview(false)}
                  className="btn btn-outline-light btn-sm ms-3"
                >
                  <i className="bi bi-x-lg me-1"></i> Close Fullscreen
                </button>
              </div>
            </div>

            <div className="flex-grow-1 p-4 d-flex justify-content-center align-items-center overflow-auto" style={{ backgroundColor: '#0f172a' }}>
              <div className="h-100 w-100 bg-white shadow-2xl rounded overflow-hidden position-relative">
                <iframe
                  title="Code Playground Fullscreen Preview"
                  sandbox="allow-scripts"
                  srcDoc={previewDoc}
                  className="w-100 h-100 border-0"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )}
</div>

  {/* Question Bank Offcanvas Drawer */}
  {isQuestionDrawerOpen && (
    <div className="fullscreen-preview-overlay d-flex justify-content-end" style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)', zIndex: 1050 }}>
      <div 
        className="h-100 bg-white shadow-2xl d-flex flex-column animate-slide-in-right border-start"
        style={{ width: '480px', maxWidth: '92vw', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
      >
        {/* Drawer Header */}
        <div className="px-4 py-3 bg-dark text-white d-flex align-items-center justify-content-between border-bottom border-secondary border-opacity-25 shadow-sm">
          <div className="d-flex align-items-center gap-2.5">
            <div className="p-2 rounded-3 bg-secondary bg-opacity-20 border border-secondary border-opacity-30 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px' }}>
              <i className="bi bi-collection-play-fill text-info fs-5"></i>
            </div>
            <div>
              <h5 className="fw-bold mb-0 text-white fs-6">Practice Question Bank</h5>
              <span className="text-white-50 small font-monospace" style={{ fontSize: '0.72rem' }}>
                {questionsList.length} {questionsList.length === 1 ? 'Question' : 'Questions'} Available
              </span>
            </div>
          </div>
          <button 
            onClick={() => setIsQuestionDrawerOpen(false)}
            className="btn btn-sm btn-outline-light rounded-circle p-0 d-flex align-items-center justify-content-center hover-shadow"
            style={{ width: '32px', height: '32px', transition: 'all 0.2s' }}
            title="Close Question Bank"
          >
            ✕
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-3 border-bottom" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
          {/* Language Filter Tabs */}
          <div className="d-flex gap-1.5 mb-3 overflow-auto pb-1 scrollbar-none">
            <button
              onClick={() => { setQuestionFilterLang('all'); fetchPlaygroundQuestions('all'); }}
              className="btn btn-sm rounded-pill px-3 fw-bold text-nowrap transition-all border shadow-2xs"
              style={{ fontSize: '0.8rem', backgroundColor: questionFilterLang === 'all' ? 'var(--primary-color)' : 'var(--bg-color)', color: questionFilterLang === 'all' ? 'var(--primary-contrast)' : 'var(--text-primary)', borderColor: questionFilterLang === 'all' ? 'var(--primary-color)' : 'var(--card-border)' }}
            >
              All Languages
            </button>
            <button
              onClick={() => { setQuestionFilterLang('python'); fetchPlaygroundQuestions('python'); }}
              className="btn btn-sm rounded-pill px-3 fw-bold text-nowrap transition-all border shadow-2xs"
              style={{ fontSize: '0.8rem', backgroundColor: questionFilterLang === 'python' ? 'var(--primary-color)' : 'var(--bg-color)', color: questionFilterLang === 'python' ? 'var(--primary-contrast)' : 'var(--text-primary)', borderColor: questionFilterLang === 'python' ? 'var(--primary-color)' : 'var(--card-border)' }}
            >
              Python
            </button>
            <button
              onClick={() => { setQuestionFilterLang('javascript'); fetchPlaygroundQuestions('javascript'); }}
              className="btn btn-sm rounded-pill px-3 fw-bold text-nowrap transition-all border shadow-2xs"
              style={{ fontSize: '0.8rem', backgroundColor: questionFilterLang === 'javascript' ? 'var(--primary-color)' : 'var(--bg-color)', color: questionFilterLang === 'javascript' ? 'var(--primary-contrast)' : 'var(--text-primary)', borderColor: questionFilterLang === 'javascript' ? 'var(--primary-color)' : 'var(--card-border)' }}
            >
              JavaScript
            </button>
            <button
              onClick={() => { setQuestionFilterLang('web'); fetchPlaygroundQuestions('web'); }}
              className="btn btn-sm rounded-pill px-3 fw-bold text-nowrap transition-all border shadow-2xs"
              style={{ fontSize: '0.8rem', backgroundColor: questionFilterLang === 'web' ? 'var(--primary-color)' : 'var(--bg-color)', color: questionFilterLang === 'web' ? 'var(--primary-contrast)' : 'var(--text-primary)', borderColor: questionFilterLang === 'web' ? 'var(--primary-color)' : 'var(--card-border)' }}
            >
              Web
            </button>
          </div>

          {/* Search Bar */}
          <div className="input-group input-group-sm shadow-2xs rounded-pill overflow-hidden border" style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--bg-card)' }}>
            <span className="input-group-text border-0 ps-3" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }}><i className="bi bi-search"></i></span>
            <input
              type="text"
              value={questionSearchQuery}
              onChange={(e) => setQuestionSearchQuery(e.target.value)}
              className="form-control form-control-sm border-0 ps-1 shadow-none"
              placeholder="Search practice questions by title or topic..."
              style={{ fontSize: '0.85rem', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
            />
            {questionSearchQuery && (
              <button 
                onClick={() => setQuestionSearchQuery('')}
                className="btn btn-sm border-0 px-2"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Question Cards List */}
        <div className="flex-grow-1 p-3 overflow-auto">
          {isFetchingQuestions ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-2" role="status"></div>
              <p className="text-muted small fw-semibold">Loading practice question bank...</p>
            </div>
          ) : questionsList.length === 0 ? (
            <div className="card text-center p-4 border-dashed rounded-4 my-4 bg-light">
              <div className="bg-primary bg-opacity-10 p-3 rounded-circle d-inline-flex align-items-center justify-content-center mx-auto mb-3" style={{ width: '60px', height: '60px' }}>
                <i className="bi bi-journal-code fs-2 text-primary"></i>
              </div>
              <h6 className="fw-bold mb-2">Practice Platform Ready</h6>
              <p className="small text-muted mb-0">
                No admin-created practice questions found for <strong>{questionFilterLang.toUpperCase()}</strong> yet.
                <br /><br />
                Once coding questions are created in the <strong>Admin Panel</strong>, they will automatically populate here for student practice!
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {questionsList
                .filter(q => {
                  const qLang = (q.language || '').toLowerCase();
                  if (questionFilterLang === 'javascript') {
                    return qLang === 'javascript' || qLang === 'js';
                  }
                  if (questionFilterLang === 'web') {
                    return qLang === 'web';
                  }
                  if (questionFilterLang === 'python') {
                    return qLang === 'python';
                  }
                  if (questionFilterLang === 'java') {
                    return qLang === 'java';
                  }
                  return true;
                })
                .filter(q => !questionSearchQuery || q.title.toLowerCase().includes(questionSearchQuery.toLowerCase()) || (q.practice_title && q.practice_title.toLowerCase().includes(questionSearchQuery.toLowerCase())))
                .sort((a, b) => (a.practice_id || a.id) - (b.practice_id || b.id) || a.id - b.id)
                .map((q, index) => (
                  <div 
                    key={q.id}
                    className="card border rounded-3 p-3 shadow-2xs hover-shadow transition-all d-flex flex-column justify-content-between position-relative overflow-hidden"
                    style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--bg-card)', transition: 'all 0.2s ease-in-out' }}
                  >
                    <div>
                      {/* Top Badges Row */}
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <div className="d-flex align-items-center gap-2">
                          {/* Small Question Number Badge */}
                          <span 
                            className="font-monospace fw-bold rounded-pill px-2.5 py-0.5 d-inline-flex align-items-center"
                            style={{ 
                              fontSize: '0.72rem', 
                              backgroundColor: '#0f172a', 
                              color: '#ffffff', 
                              border: '1px solid #334155',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                            }}
                          >
                            Q{index + 1}
                          </span>

                          {/* Language Pill */}
                          <span 
                            className="font-monospace fw-bold text-uppercase rounded-pill px-2.5 py-0.5 d-inline-flex align-items-center"
                            style={{ 
                              fontSize: '0.7rem', 
                              backgroundColor: (q.language || '').toLowerCase() === 'python' ? '#2563eb' : ((q.language || '').toLowerCase() === 'javascript' ? '#d97706' : '#0284c7'), 
                              color: '#ffffff',
                              letterSpacing: '0.5px'
                            }}
                          >
                            {q.language || 'WEB'}
                          </span>
                        </div>

                        {/* Module Sub-title Badge */}
                        {q.module_title && (
                          <span 
                            className="badge border font-monospace text-truncate px-2 py-1"
                            style={{ maxWidth: '170px', fontSize: '0.68rem', backgroundColor: 'var(--bg-color)', color: 'var(--text-muted)', borderColor: 'var(--card-border)' }}
                            title={q.module_title}
                          >
                            {q.module_title}
                          </span>
                        )}
                      </div>

                      {/* Question Title */}
                      <h6 className="fw-bold mb-1 fs-6" style={{ lineHeight: '1.4', color: 'var(--text-primary)' }}>
                        {q.title}
                      </h6>

                      {/* Topic Subtitle */}
                      {q.practice_title && (
                        <p className="small mb-2 d-flex align-items-center gap-1" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          <i className="bi bi-tag-fill opacity-50" style={{ fontSize: '0.72rem', color: 'var(--primary-color)' }}></i>
                          Topic: {q.practice_title}
                        </p>
                      )}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-2 border-top mt-2 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--card-border)' }}>
                      <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2.5 py-1 small fw-semibold" style={{ fontSize: '0.72rem' }}>
                        <i className="bi bi-check-circle-fill me-1"></i> Interactive Practice
                      </span>
                      
                      <button
                        onClick={() => handleSelectQuestion(q)}
                        className="btn btn-sm btn-warning text-dark fw-bold rounded-pill px-3 shadow-2xs d-inline-flex align-items-center gap-1.5 hover-shadow"
                        style={{ fontSize: '0.8rem' }}
                      >
                        Start Practice <i className="bi bi-arrow-right-short fs-6"></i>
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )}

  {/* Custom Sleek Thin Pop-up Modal / Dialog */}
  {modalConfig.isOpen && (
    <div 
      className="custom-modal-backdrop d-flex align-items-center justify-content-center"
      onClick={modalConfig.onCancel}
    >
      <div 
        className="custom-thin-modal shadow-2xl rounded-4 p-4 d-flex flex-column"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-start gap-3 mb-3">
          <div 
            className="p-2.5 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: '42px',
              height: '42px',
              backgroundColor: modalConfig.type === 'danger' ? 'rgba(239, 68, 68, 0.12)' : (modalConfig.type === 'warning' ? 'rgba(234, 179, 8, 0.15)' : (modalConfig.type === 'success' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(59, 130, 246, 0.12)')),
              color: modalConfig.type === 'danger' ? '#ef4444' : (modalConfig.type === 'warning' ? '#eab308' : (modalConfig.type === 'success' ? '#22c55e' : '#3b82f6'))
            }}
          >
            <i className={`bi ${modalConfig.icon || (modalConfig.type === 'danger' ? 'bi-exclamation-triangle-fill' : (modalConfig.type === 'warning' ? 'bi-question-circle-fill' : (modalConfig.type === 'success' ? 'bi-check-circle-fill' : 'bi-info-circle-fill')))} fs-5`}></i>
          </div>

          <div className="flex-grow-1">
            <h6 className="fw-bold mb-1 modal-title-text" style={{ fontSize: '1.02rem', letterSpacing: '-0.2px' }}>
              {modalConfig.title}
            </h6>
            <p className="text-secondary small mb-0 modal-desc-text" style={{ lineHeight: '1.45', fontSize: '0.86rem' }}>
              {modalConfig.message}
            </p>
          </div>
        </div>

        <div className="d-flex align-items-center justify-content-end gap-2 mt-2 pt-2 border-top" style={{ borderColor: 'var(--card-border)' }}>
          {modalConfig.cancelText && (
            <button
              type="button"
              onClick={modalConfig.onCancel}
              className="btn btn-sm btn-light border px-3 py-1.5 rounded-pill font-monospace fw-semibold"
              style={{ fontSize: '0.82rem', backgroundColor: 'var(--bg-color)', color: 'var(--text-muted)', borderColor: 'var(--card-border)' }}
            >
              {modalConfig.cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={modalConfig.onConfirm}
            className={`btn btn-sm px-4 py-1.5 rounded-pill font-monospace fw-bold shadow-xs ${modalConfig.type === 'danger' ? 'btn-danger text-white' : 'btn-warning text-dark'}`}
            style={{ fontSize: '0.82rem' }}
            autoFocus
          >
            {modalConfig.confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )}
    </>
  );
};

export default Playground;
