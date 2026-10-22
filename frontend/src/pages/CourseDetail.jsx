import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Editor from '@monaco-editor/react';
import { formatCheatSheetContent } from '../utils/cheatSheetFormatter';

// Helper to provide detailed educational mock content for selected lessons
const getLessonContent = (item) => {
  const title = item?.title || '';
  if (title.toLowerCase().includes('transformer')) {
    return {
      description: "Learn the core concepts of Transformer architectures, self-attention mechanisms, and how they revolutionized Natural Language Processing. We'll break down the Encoder-Decoder pipeline and explain why multi-head attention outperforms traditional recurrent structures.",
      notes: "Key takeaways:\n1. Self-Attention allows models to weigh the importance of different words in a sequence dynamically.\n2. Positional Encoding is crucial since Transformers process all tokens simultaneously (no built-in order).\n3. Multi-Head Attention allows the model to attend to information from different representation subspaces.",
      readings: [
        { section: "1. The Attention Mechanism", text: "Attention was introduced to solve the bottleneck of fixed-length vectors in sequence-to-sequence translation models. Instead of encoding the entire source sentence into a single vector, the decoder can 'look back' at all encoder states and assign weights to them." },
        { section: "2. Multi-Head Attention", text: "Instead of performing a single attention function, query, key, and value vectors are projected linearly h times with different, learned linear projections. This allows the model to jointly attend to information from different positions." }
      ],
      code: `import torch\nimport torch.nn as nn\n\n# Basic Self-Attention block\nclass SelfAttention(nn.Module):\n    def __init__(self, embed_size, heads):\n        super(SelfAttention, self).__init__()\n        self.embed_size = embed_size\n        self.heads = heads\n        self.head_dim = embed_size // heads\n        \n        self.values = nn.Linear(self.head_dim, self.head_dim, bias=False)\n        self.keys = nn.Linear(self.head_dim, self.head_dim, bias=False)\n        self.queries = nn.Linear(self.head_dim, self.head_dim, bias=False)\n        self.fc = nn.Linear(heads * self.head_dim, embed_size)\n\n    def forward(self, values, keys, query, mask):\n        N = query.shape[0]\n        value_len, key_len, query_len = values.shape[1], keys.shape[1], query.shape[1]\n        \n        # Split embedding into self.heads pieces\n        values = values.reshape(N, value_len, self.heads, self.head_dim)\n        keys = keys.reshape(N, key_len, self.heads, self.head_dim)\n        queries = query.reshape(N, query_len, self.heads, self.head_dim)`
    };
  } else if (title.toLowerCase().includes('prompt')) {
    return {
      description: "Master the art and science of prompt engineering. This guide details standard prompting techniques like zero-shot, few-shot, Chain of Thought, and instruction framing to get consistent, structured outputs from Large Language Models.",
      notes: "Prompt tips:\n- Be clear and specific.\n- Provide system instructions and personas (e.g. 'You are a senior auditor...').\n- Use delimiters like XML tags or backticks to isolate inputs.\n- Ask for structured output formats (JSON/Markdown).",
      readings: [
        { section: "1. Prompt Components", text: "A standard prompt contains Instructions, Context, Input Data, and Output Indicators. Designing these elements intentionally is key to guiding LLM responses." },
        { section: "2. Few-Shot Prompting", text: "Providing 2-5 high-quality examples of inputs and desired outputs inside the prompt helps the model align to the exact formatting and logic you expect." }
      ],
      code: `{\n  "system_instruction": "You are a helpful database administrator. Output ONLY valid SQL queries.",\n  "prompt": "List the names of all students who scored above 90 in course 4.",\n  "format": "JSON"\n}`
    };
  } else if (title.toLowerCase().includes('agent')) {
    return {
      description: "Build autonomous AI agents that can utilize tools, reason about tasks, and execute sequential steps. We'll cover the ReAct (Reasoning and Acting) loop, memory structures, and tool bindings using LangChain and standard APIs.",
      notes: "Agent Architecture:\n- Agent Core: The LLM deciding what to do next.\n- Memory: Storing past interactions (short-term & long-term).\n- Tools: External capabilities (calculators, web search, database execution).\n- Planning: Breaking complex goals into sub-tasks.",
      readings: [
        { section: "1. The ReAct Framework", text: "ReAct stands for Reasoning and Acting. The agent alternates between generated thoughts ('I need to search for the current weather') and executed actions ('Tool: WeatherSearch[New York]'). This allows the agent to dynamically adapt based on observations." },
        { section: "2. Memory structures", text: "Conversational Buffer Memory retains all history, while Summary Memory compiles past logs to fit the context window of LLM queries." }
      ],
      code: `from langchain.agents import initialize_agent, Tool\nfrom langchain.llms import OpenAI\n\n# Define simple tools\ndef search_web(query):\n    return "Weather in NY is 72F"\n\ntools = [\n    Tool(name="Search", func=search_web, description="Web search tool")\n]\n\nagent = initialize_agent(tools, OpenAI(temperature=0), agent="zero-shot-react-description")\nagent.run("What is the weather in NY?")`
    };
  } else if (title.toLowerCase().includes('vector') || title.toLowerCase().includes('database')) {
    return {
      description: "Understand vector storage and search algorithms. Learn how databases like Pinecone, Chroma, and pgvector store high-dimensional embeddings and perform Cosine Similarity search at scale for RAG applications.",
      notes: "Vector DB highlights:\n- Converts raw documents into vector embeddings.\n- Performs Approximate Nearest Neighbors (ANN) indexing (HNSW, IVF-Flat).\n- Enables sub-second retrieval from millions of records.",
      readings: [
        { section: "1. Semantic Search", text: "Traditional databases search for literal words. Vector search maps documents to a mathematical coordinate space. 'King' and 'Queen' will lie close together, enabling semantic, context-aware queries." },
        { section: "2. Indexing Algorithms", text: "HNSW (Hierarchical Navigable Small World) creates a graph structure for vector paths, optimizing similarity searches from linear scanning O(N) to logarithmic O(log N)." }
      ],
      code: `import pinecone\n\n# Initialize Pinecone Client\npinecone.init(api_key="your-api-key", environment="us-west1-gcp")\nindex = pinecone.Index("nextgen-index")\n\n# Insert Vector Embeddings\nindex.upsert(vectors=[\n    ("vec1", [0.12, 0.43, -0.92, ...], {"category": "transformers"}),\n    ("vec2", [-0.08, 0.81, 0.54, ...], {"category": "rag"})\n])`
    };
  } else {
    return {
      description: `Detailed workspace for the lesson: "${title}". Master the core principles, study the reading materials, review the code reference, and complete the checkpoints.`,
      notes: `Notes for ${title}:\n1. Review the content overview.\n2. Open the practice guidelines.\n3. Make sure to tick the completion state when finished to build your rank!`,
      readings: [
        { section: "1. Core Principles", text: "This lesson provides baseline context, key terminologies, and real-world architectures. Be sure to read all resource sheets attached to the lesson." },
        { section: "2. Practice & Execution", text: "Consistency is key. Type out the code snippets and run them in your local terminal to see the results first-hand." }
      ],
      code: `// Sample Code for ${title}\nconsole.log("Starting learning track: ${title}");\nfunction processLesson() {\n  return "Done!";\n}`
    };
  }
};

const CourseDetail = ({ theme: propTheme, toggleTheme: propToggleTheme }) => {
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');
  const { courseId, moduleId, topicId } = useParams();
  const navigate = useNavigate();

  const [localTheme, setLocalTheme] = useState(() => {
    return document.documentElement.getAttribute('data-theme') || localStorage.getItem('theme') || 'light';
  });

  const activeTheme = propTheme || localTheme;

  const handleToggleTheme = () => {
    if (propToggleTheme) {
      propToggleTheme();
    } else {
      const next = activeTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      setLocalTheme(next);
    }
  };

  const [editorTheme, setEditorTheme] = useState(() => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    return cur === 'dark' ? 'vs-dark' : 'light';
  });

  // Responsive Viewport Controls for Coding Practice
  const [previewViewportDevice, setPreviewViewportDevice] = useState('full'); // 'full' | 'mobile' | 'tablet' | 'laptop'
  const [isFullscreenResponsiveModal, setIsFullscreenResponsiveModal] = useState(false);

  useEffect(() => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    setLocalTheme(cur);
    setEditorTheme(cur === 'dark' ? 'vs-dark' : 'light');

    const observer = new MutationObserver(() => {
      const updated = document.documentElement.getAttribute('data-theme') || 'light';
      setLocalTheme(updated);
      setEditorTheme(updated === 'dark' ? 'vs-dark' : 'light');
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, [propTheme]);

  // Compile Unified Topics List following Class Video -> Cheat Sheet -> Assessment -> Coding Practice flow
  const getUnifiedTopics = (mod) => {
    if (!mod) return [];
    const list = [];

    // Aggregate assets from mod AND its sub_modules (if any)
    const liveClasses = [...(mod.live_classes || [])];
    const materials = [...(mod.materials || [])];
    const assessments = [...(mod.assessments || [])];
    const codingPractices = [...(mod.coding_practices || [])];

    if (mod.sub_modules && mod.sub_modules.length > 0) {
      mod.sub_modules.forEach(sub => {
        if (sub.live_classes) liveClasses.push(...sub.live_classes);
        if (sub.materials) materials.push(...sub.materials);
        if (sub.assessments) assessments.push(...sub.assessments);
        if (sub.coding_practices) codingPractices.push(...sub.coding_practices);
      });
    }

    const liveClassIndexMap = {};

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

    liveClasses.forEach((lc, idx) => {
      liveClassIndexMap[lc.id] = idx;
      list.push({
        id: `live-${lc.id}`,
        title: lc.title,
        type: 'live',
        duration: 45,
        url: lc.meeting_link,
        topicType: 'live',
        sortOrder: idx * 100 + 0,
        class_date: lc.class_date,
        status: lc.status,
        recording_link: lc.recording_link,
        ppt_link: lc.ppt_link
      });
    });

    const findClassIdx = (item, defaultIdx) => {
      if (item.live_class_id && liveClassIndexMap[item.live_class_id] !== undefined) {
        return liveClassIndexMap[item.live_class_id];
      }
      const itemClean = cleanTitle(item.title);
      const matchedIdx = liveClasses.findIndex(c => {
        const cClean = cleanTitle(c.title);
        return cClean && (cClean === itemClean || itemClean.includes(cClean) || cClean.includes(itemClean));
      });
      if (matchedIdx !== -1) return matchedIdx;
      if (liveClasses[defaultIdx]) return defaultIdx;
      return null;
    };

    // Supplementary materials (cheat sheets)
    materials.forEach((mat, idx) => {
      const classIdx = findClassIdx(mat, idx);
      list.push({
        id: `mat-${mat.id}`,
        title: mat.title,
        type: mat.type === 'cheatsheet' ? 'cheatsheet' : 'document',
        duration: 15,
        url: mat.url,
        content: mat.content,
        topicType: 'material',
        live_class_id: mat.live_class_id,
        sortOrder: classIdx !== null ? classIdx * 100 + 10 : 10000 + idx
      });
    });

    // Assessments / MCQ Checkpoints
    assessments.forEach((ass, idx) => {
      const classIdx = findClassIdx(ass, idx);
      list.push({
        id: `ass-${ass.id}`,
        title: ass.title || 'Module MCQ Assessment',
        type: 'quiz',
        topicType: 'assessment',
        questions: parseInt(ass.actual_questions_count) || ass.questions || 10,
        duration: ass.duration || '20 mins',
        difficulty: ass.difficulty || 'Beginner',
        live_class_id: ass.live_class_id,
        sortOrder: classIdx !== null ? classIdx * 100 + 20 : 20000 + idx
      });
    });

    // Coding Practices
    const sortedCodingPractices = [...codingPractices].sort((a, b) => {
      const titleA = (a.title || '').trim();
      const titleB = (b.title || '').trim();
      const isCpA = titleA.toLowerCase().startsWith('coding practice');
      const isCpB = titleB.toLowerCase().startsWith('coding practice');
      const isAssignA = titleA.toLowerCase().startsWith('assignment');
      const isAssignB = titleB.toLowerCase().startsWith('assignment');
      if (isCpA && isAssignB) return -1;
      if (isAssignA && isCpB) return 1;
      return titleA.localeCompare(titleB, undefined, { numeric: true, sensitivity: 'base' });
    });

    sortedCodingPractices.forEach((cp, cpIdx) => {
      const classIdx = findClassIdx(cp, cpIdx);
      list.push({
        id: `cp-${cp.id}`,
        title: cp.title,
        type: 'coding',
        topicType: 'coding_practice',
        language: cp.language || 'python',
        description: cp.description,
        live_class_id: cp.live_class_id,
        sortOrder: classIdx !== null ? classIdx * 100 + 30 + cpIdx : 30000 + cpIdx
      });
    });

    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  };

  // States
  const [courseDetails, setCourseDetails] = useState(null);
  const [modules, setModules] = useState([]);
  const [completedItemIds, setCompletedItemIds] = useState([]);
  const [completedSubtopicIds, setCompletedSubtopicIds] = useState([]);
  const [completedCodingPracticeIds, setCompletedCodingPracticeIds] = useState([]);
  const [completedVirtualIds, setCompletedVirtualIds] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.id) {
        const stored = localStorage.getItem(`completed_virtual_${user.id}`);
        return stored ? JSON.parse(stored) : [];
      }
    } catch {}
    return [];
  });

  const [activePlayerTab, setActivePlayerTab] = useState('overview');
  const [lessonNotes, setLessonNotes] = useState({});
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [projectSubmitted, setProjectSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizScore, setQuizScore] = useState(null);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const [subtopicActiveTab, setSubtopicActiveTab] = useState('video');
  const [subtopicQuizAnswers, setSubtopicQuizAnswers] = useState({});
  const [subtopicQuizSubmitted, setSubtopicQuizSubmitted] = useState(false);
  const [subtopicQuizScore, setSubtopicQuizScore] = useState(null);

  const [codingQuestions, setCodingQuestions] = useState([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [selectedCodingQuestion, setSelectedCodingQuestion] = useState(null);
  const [runOutputs, setRunOutputs] = useState({});
  const [loadingCodingQuestions, setLoadingCodingQuestions] = useState(false);
  const [studentCodes, setStudentCodes] = useState({});
  const [codingAttempts, setCodingAttempts] = useState([]);
  const [activeIdeTab, setActiveIdeTab] = useState('testcases');
  const [pyodideLoaded, setPyodideLoaded] = useState(false);
  const [isPyodideLoading, setIsPyodideLoading] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [customAlert, setCustomAlert] = useState({ show: false, message: '', type: 'success' });

  const showAlert = (message, type = 'success') => {
    setCustomAlert({ show: true, message, type });
  };
  const closeAlert = () => {
    setCustomAlert({ show: false, message: '', type: 'success' });
  };

  const [customInput, setCustomInput] = useState('');
  const [customOutputs, setCustomOutputs] = useState({});
  const [isRunningCustom, setIsRunningCustom] = useState(false);

  const [userRank, setUserRank] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      return user?.rank || 1452;
    } catch {
      return 1452;
    }
  });

  const [currentQuizQuestionIdx, setCurrentQuizQuestionIdx] = useState(0);
  const [quizTimeLeft, setQuizTimeLeft] = useState(0);
  const [quizCheckedQuestions, setQuizCheckedQuestions] = useState({});

  useEffect(() => {
    if (!activeQuiz || quizCompleted || loadingQuiz) return;
    
    const interval = setInterval(() => {
      setQuizTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeQuiz, quizCompleted, loadingQuiz]);

  useEffect(() => {
    if (activeQuiz && quizTimeLeft === 0 && !quizCompleted && !loadingQuiz) {
      submitQuiz();
    }
  }, [quizTimeLeft, activeQuiz, quizCompleted, loadingQuiz]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };



  const getHeaders = () => {
    const token = localStorage.getItem('token');
    if (!token || token === 'null' || token === 'undefined') return {};
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Helper to match topic IDs with strict prefix checking
  const isTopicMatch = (t, targetId) => {
    if (!t || !targetId) return false;
    const tid = t.id?.toString();
    const rawid = t.rawId?.toString();
    const targetStr = targetId.toString();

    // 1. Exact match
    if (tid === targetStr || rawid === targetStr) return true;

    // 2. Extract prefixes if present
    const targetPrefix = targetStr.match(/^(live|mat|ass|cp|coding)-/)?.[1];
    const tidPrefix = tid?.match(/^(live|mat|ass|cp|coding)-/)?.[1];

    // If both have explicit prefixes and they differ (e.g. mat- vs live- or cp-), DO NOT match!
    if (targetPrefix && tidPrefix && targetPrefix !== tidPrefix) {
      return false;
    }

    // 3. Extract cleaned numerical IDs
    const cleanTarget = targetStr.replace(/^(live|mat|ass|cp|coding)-/, '');
    const cleanTid = tid?.replace(/^(live|mat|ass|cp|coding)-/, '');

    if (cleanTid !== cleanTarget) return false;

    // 4. If target had a prefix, ensure the topic type aligns if topic item lacks a prefix
    if (targetPrefix) {
      if (targetPrefix === 'mat' && t.topicType !== 'material' && t.type !== 'cheatsheet' && t.type !== 'document') return false;
      if (targetPrefix === 'cp' && t.topicType !== 'coding_practice' && t.type !== 'coding') return false;
      if (targetPrefix === 'ass' && t.topicType !== 'assessment' && t.type !== 'quiz') return false;
      if (targetPrefix === 'live' && t.topicType !== 'live' && t.type !== 'video' && t.type !== 'live') return false;
    }

    return true;
  };


  // Smart module and topic resolution across 3-tier hierarchy
  const resolveActiveContent = () => {
    if (!modules || modules.length === 0) return { activeMod: null, activeTopics: [], activeItem: null };

    const allMods = courseDetails?.all_modules || [];
    const searchPool = [...modules, ...allMods, ...modules.flatMap(m => m.sub_modules || [])];

    // 1. Try to find module matching URL moduleId
    let activeMod = searchPool.find(m => m && m.id.toString() === moduleId);

    // 2. If topicId is provided, check if topicId lives in activeMod or another module
    if (topicId) {
      if (activeMod) {
        const topics = getUnifiedTopics(activeMod);
        const item = topics.find(t => isTopicMatch(t, topicId));
        if (item) return { activeMod, activeTopics: topics, activeItem: item };
      }

      // Search all modules in searchPool for this topicId
      for (const mod of searchPool) {
        if (!mod) continue;
        const topics = getUnifiedTopics(mod);
        const item = topics.find(t => isTopicMatch(t, topicId));
        if (item) {
          return { activeMod: mod, activeTopics: topics, activeItem: item };
        }
      }
    }

    // Fallback if topicId not found or not provided: return activeMod or first module
    if (!activeMod) activeMod = modules[0];
    const activeTopics = getUnifiedTopics(activeMod);
    const activeItem = activeTopics.length > 0 ? activeTopics[0] : null;

    return { activeMod, activeTopics, activeItem };
  };

  const { activeMod: currentModule, activeTopics: currentModuleTopics, activeItem: selectedItem } = resolveActiveContent();
  const lessonDetails = getLessonContent(selectedItem);

  // Sub-modules / Headings accordion expansion state in sidebar (one at a time)
  const [expandedSubModules, setExpandedSubModules] = useState({});

  const toggleSubModule = (subId) => {
    setExpandedSubModules(prev => {
      const isCurrentlyOpen = !!prev[subId];
      // Accordion behavior: only one expands at a time
      return isCurrentlyOpen ? {} : { [subId]: true };
    });
  };

  const getSubModuleDurationText = (topics) => {
    let totalMins = 0;
    topics.forEach(t => {
      let d = 45;
      if (t.duration) {
        const match = String(t.duration).match(/(\d+)/);
        if (match) d = parseInt(match[1]);
      } else {
        if (t.topicType === 'material') d = 15;
        else if (t.topicType === 'assessment') d = 20;
        else if (t.topicType === 'coding_practice') d = 30;
        else d = 45;
      }
      totalMins += d;
    });

    if (totalMins >= 60) {
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      return mins > 0 ? `${hrs} hours, ${mins} mins` : `${hrs} hours`;
    }
    return `${totalMins} mins`;
  };

  // Auto-expand the sub-module containing the active selectedItem (one at a time)
  useEffect(() => {
    if (!currentModule || !selectedItem) return;
    const subMods = currentModule.sub_modules && currentModule.sub_modules.length > 0 
      ? currentModule.sub_modules 
      : [currentModule];

    for (const sub of subMods) {
      const topics = getUnifiedTopics(sub);
      if (topics.some(t => isTopicMatch(t, selectedItem.id))) {
        setExpandedSubModules({ [sub.id]: true });
        break;
      }
    }
  }, [selectedItem?.id, currentModule?.id]);

  // Live Attendance States
  const [attendanceState, setAttendanceState] = useState('hidden'); // 'hidden', 'show_popup', 'completed'
  const [secondsRemaining, setSecondsRemaining] = useState(15 * 60);

  const parseZoomUrl = (url) => {
    if (!url) return null;
    const idMatch = url.match(/\/j\/(\d+)/) || url.match(/\/s\/(\d+)/) || url.match(/\/wc\/(\d+)/);
    if (!idMatch) return null;
    const meetingId = idMatch[1];
    const pwdMatch = url.match(/pwd=([^&]+)/);
    const password = pwdMatch ? pwdMatch[1] : '';
    return { meetingId, password };
  };

  const playBeepNotification = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.2);

      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.3, audioCtx.currentTime);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.2);
      }, 250);
    } catch (e) {
      console.warn("Beep audio synthesis blocked:", e);
    }
  };

  const handleMarkAttendancePresent = async () => {
    if (!selectedItem) return;
    try {
      const classIdNumeric = selectedItem.id.replace('live-', '');
      await axios.post(`${apiUrl}/api/attendance/mark-present`, { classId: classIdNumeric }, getHeaders());
      setAttendanceState('completed');
      showAlert("Attendance marked successfully! You are logged as present.", "success");
    } catch (err) {
      console.error(err);
      showAlert(err.response?.data?.message || "Failed to mark attendance.", "error");
    }
  };

  // Live Class Attendance Timer Effect (Student-Specific Randomized Window)
  useEffect(() => {
    setAttendanceState('hidden');
    setSecondsRemaining(5 * 60);

    let checkTimeout = null;
    let countdownInterval = null;
    let reminderBeep = null;

    if (!selectedItem || selectedItem.topicType !== 'live' || selectedItem.status === 'completed') {
      return;
    }

    const initAttendance = async () => {
      try {
        const classIdNumeric = selectedItem.id.replace('live-', '');
        const res = await axios.post(`${apiUrl}/api/attendance/join`, { classId: classIdNumeric }, getHeaders());
        
        const { check_at, status } = res.data;
        if (status === 'present') {
          setAttendanceState('completed');
          return;
        }

        const now = new Date();
        const checkAtTime = new Date(check_at);
        const diffMs = checkAtTime.getTime() - now.getTime();
        const diffSecs = Math.round(diffMs / 1000);

        if (diffSecs > 0) {
          // Check-in window is in the future
          checkTimeout = setTimeout(() => {
            triggerCheck(5 * 60);
          }, diffMs);
        } else if (diffSecs <= 0 && diffSecs >= -5 * 60) {
          // Student is currently within the active 5-minute check-in window
          const remainingSecs = (5 * 60) + diffSecs; // diffSecs is negative or zero
          triggerCheck(remainingSecs);
        } else {
          // Check-in window has already expired
          setAttendanceState('completed');
          await axios.post(`${apiUrl}/api/attendance/expire`, { classId: classIdNumeric }, getHeaders());
        }
      } catch (err) {
        console.error("Attendance initialization error:", err);
      }
    };

    const triggerCheck = (initialSeconds) => {
      setAttendanceState('show_popup');
      setSecondsRemaining(initialSeconds);
      playBeepNotification();
      
      reminderBeep = setInterval(() => {
        playBeepNotification();
      }, 60 * 1000); // Alert sound every 1 minute during active check

      countdownInterval = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            clearInterval(countdownInterval);
            clearInterval(reminderBeep);
            setAttendanceState('completed');
            const classIdNumeric = selectedItem.id.replace('live-', '');
            axios.post(`${apiUrl}/api/attendance/expire`, { classId: classIdNumeric }, getHeaders());
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    };

    initAttendance();

    return () => {
      if (checkTimeout) clearTimeout(checkTimeout);
      if (countdownInterval) clearInterval(countdownInterval);
      if (reminderBeep) clearInterval(reminderBeep);
    };
  }, [selectedItem?.id]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const detailsRes = await axios.get(`${apiUrl}/api/courses/${courseId}`);
        setCourseDetails(detailsRes.data);
        setModules(detailsRes.data.modules || []);

        try {
          const progressRes = await axios.get(`${apiUrl}/api/progress`, getHeaders());
          setCompletedItemIds(progressRes.data || []);
        } catch (progErr) {
          console.warn('Could not fetch progress:', progErr?.message);
          setCompletedItemIds([]);
        }

        try {
          const subtopicProgressRes = await axios.get(`${apiUrl}/api/subtopic-progress`, getHeaders());
          setCompletedSubtopicIds(subtopicProgressRes.data || []);
        } catch (subErr) {
          console.warn('Could not fetch subtopic progress');
          setCompletedSubtopicIds([]);
        }

        try {
          const attemptsRes = await axios.get(`${apiUrl}/api/coding-practices/attempts`, getHeaders());
          const completedIds = (attemptsRes.data || []).map(a => `cp-${a.practice_id}`);
          setCompletedCodingPracticeIds(completedIds);
          setCodingAttempts(attemptsRes.data || []);
        } catch (cpErr) {
          console.warn('Could not fetch coding practice attempts');
        }
      } catch (err) {
        console.error(err);
        setError('Error loading course-detail workspace.');
      } finally {
        setLoading(false);
      }
    };

    if (courseId) {
      loadData();
    }
  }, [courseId]);

  const [materialQuizQuestions, setMaterialQuizQuestions] = useState([]);
  const [loadingMaterialQuestions, setLoadingMaterialQuestions] = useState(false);
  const [materialQuizAnswers, setMaterialQuizAnswers] = useState({});
  const [materialQuizSubmitted, setMaterialQuizSubmitted] = useState(false);
  const [materialQuizScore, setMaterialQuizScore] = useState(null);

  // Reset project state when topicId changes
  useEffect(() => {
    setProjectSubmitted(false);
    setActiveQuiz(null);
    setQuizAnswers({});
    setQuizScore(null);
    setQuizCompleted(false);
    setSubtopicActiveTab('video');
    setSubtopicQuizAnswers({});
    setSubtopicQuizSubmitted(false);
    setSubtopicQuizScore(null);
    setSelectedCodingQuestion(null);
  }, [topicId]);

  // Fetch cheat sheet assessment questions when a cheat sheet/material is selected
  useEffect(() => {
    if (selectedItem?.topicType === 'material' || selectedItem?.topicType === 'live') {
      setMaterialQuizQuestions([]);
      setMaterialQuizAnswers({});
      setMaterialQuizSubmitted(false);
      setMaterialQuizScore(null);
      setLoadingMaterialQuestions(true);

      const fetchQuestions = async () => {
        try {
          const rawId = selectedItem.id;
          const res = await axios.get(`${apiUrl}/api/assessments/${rawId}/questions`);
          setMaterialQuizQuestions(res.data || []);
        } catch (err) {
          console.warn("Could not load cheat sheet questions:", err);
          setMaterialQuizQuestions([]);
        } finally {
          setLoadingMaterialQuestions(false);
        }
      };

      fetchQuestions();
    }
  }, [selectedItem?.id]);

  // Load coding practice questions when coding practice is selected
  useEffect(() => {
    if (selectedItem?.topicType === 'coding_practice') {
      setCodingQuestions([]);
      setActiveQuestionIdx(0);
      setSelectedCodingQuestion(null);
      setRunOutputs({});
      const fetchQuestions = async () => {
        const practiceId = selectedItem.id.replace('cp-', '');
        setLoadingCodingQuestions(true);
        try {
          const res = await axios.get(`${apiUrl}/api/coding-practices/${practiceId}/questions`);
          setCodingQuestions(res.data || []);
          setActiveQuestionIdx(0);
          
          // Populate student codes with initial templates if empty or from past attempts
          const codes = {};
          const userAttempt = codingAttempts.find(a => a.practice_id === parseInt(practiceId));
          const submittedCodes = userAttempt ? (typeof userAttempt.code_submitted === 'string' ? JSON.parse(userAttempt.code_submitted) : userAttempt.code_submitted) : null;

          res.data.forEach(q => {
            if (submittedCodes && submittedCodes[q.id]) {
              codes[q.id] = submittedCodes[q.id];
            } else {
              const starter = q.initial_code || '';
              let htmlStr = '';
              let cssStr = '';
              let jsStr = '';
              let pyStr = '';

              if (selectedItem.language === 'web') {
                const htmlMatch = starter.match(/<!-- HTML -->([\s\S]*?)(?=\/\* CSS \*\/|\/\/ JavaScript|$)/i);
                const cssMatch = starter.match(/\/\* CSS \*\/([\s\S]*?)(?=\/\/ JavaScript|$)/i);
                const jsMatch = starter.match(/\/\/ JavaScript([\s\S]*?)$/i);

                htmlStr = htmlMatch ? htmlMatch[1].trim() : (starter.includes('HTML') ? '' : starter);
                cssStr = cssMatch ? cssMatch[1].trim() : '';
                jsStr = jsMatch ? jsMatch[1].trim() : '';
              } else {
                pyStr = starter;
              }

              codes[q.id] = {
                html: htmlStr || '<!-- Write your HTML here -->\n',
                css: cssStr || '/* Write your CSS here */\n',
                js: jsStr || '// Write your JS here\n',
                python: pyStr || '# Write your Python code here\n'
              };
            }
          });
          setStudentCodes(codes);
          setRunOutputs({});
        } catch (err) {
          console.error('Error fetching coding practice questions:', err);
        } finally {
          setLoadingCodingQuestions(false);
        }
      };
      fetchQuestions();

      if (selectedItem.language === 'python') {
        loadPyodideRuntime();
      }
    }
  }, [selectedItem?.id, selectedItem?.language]);

  // Toggle Video/Item progress checkbox
  const toggleItemCompletion = async (itemId) => {
    try {
      const res = await axios.post(`${apiUrl}/api/progress/${itemId}`, {}, getHeaders());
      if (res.data.completed) {
        setCompletedItemIds(prev => [...prev, itemId]);
      } else {
        setCompletedItemIds(prev => prev.filter(id => id !== itemId));
      }
    } catch (err) {
      console.error('Error toggling progress:', err);
    }
  };

  // Toggle virtual item progress checkbox locally
  const toggleVirtualCompletion = (id) => {
    setCompletedVirtualIds(prev => {
      let updated;
      if (prev.includes(id)) {
        updated = prev.filter(item => item !== id);
      } else {
        updated = [...prev, id];
      }
      try {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user?.id) {
          localStorage.setItem(`completed_virtual_${user.id}`, JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });
  };

  const toggleSubtopicCompletion = async (subtopicId) => {
    try {
      const res = await axios.post(`${apiUrl}/api/subtopic-progress/${subtopicId}`, {}, getHeaders());
      if (res.data.completed) {
        setCompletedSubtopicIds(prev => [...prev, parseInt(subtopicId)]);
      } else {
        setCompletedSubtopicIds(prev => prev.filter(id => id !== parseInt(subtopicId)));
      }
    } catch (err) {
      console.error('Error toggling subtopic progress:', err);
    }
  };

  const isTopicCompleted = (topic) => {
    if (!topic) return false;
    if (topic.topicType === 'item') {
      return completedItemIds.includes(topic.id);
    }
    if (topic.topicType === 'subtopic') {
      return completedSubtopicIds.includes(topic.id);
    }
    if (topic.topicType === 'coding_practice') {
      return completedCodingPracticeIds.includes(topic.id) || completedVirtualIds.includes(topic.id);
    }
    return completedVirtualIds.includes(topic.id);
  };

  const toggleTopicCompletion = (topic) => {
    if (topic.topicType === 'item') {
      toggleItemCompletion(topic.id);
    } else if (topic.topicType === 'subtopic') {
      toggleSubtopicCompletion(topic.id);
    } else if (topic.topicType === 'coding_practice') {
      toggleVirtualCompletion(topic.id);
    } else {
      toggleVirtualCompletion(topic.id);
    }
  };

  // Load Pyodide dynamically
  const loadPyodideRuntime = () => {
    if (window.pyodide || isPyodideLoading) return;
    setIsPyodideLoading(true);
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js';
    script.async = true;
    script.onload = async () => {
      try {
        window.pyodide = await window.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/"
        });
        setPyodideLoaded(true);
        setIsPyodideLoading(false);
      } catch (err) {
        console.error('Failed to load Pyodide:', err);
        setIsPyodideLoading(false);
      }
    };
    script.onerror = () => {
      console.error('Pyodide script failed to load.');
      setIsPyodideLoading(false);
    };
    document.body.appendChild(script);
  };

  // Run Python code against test cases (client-side Pyodide + backend fallback)
  const runPythonCode = async (code, testCases) => {
    setIsRunningCode(true);
    const cases = Array.isArray(testCases) ? testCases : (typeof testCases === 'string' ? JSON.parse(testCases || '[]') : []);

    // 1. Try Client-side Pyodide if available
    if (window.pyodide) {
      try {
        const pyRunner = `
import sys, io, json

def __run_py_test(code_str, stdin_val):
    sys.stdout = io.StringIO()
    sys.stderr = io.StringIO()
    sys.stdin = io.StringIO(stdin_val)
    scope = {"__name__": "__main__"}
    try:
        exec(code_str, scope)
        out = sys.stdout.getvalue()
        err = sys.stderr.getvalue()
        if not out and not err and stdin_val:
            for k, v in scope.items():
                if callable(v) and not k.startswith('_'):
                    try:
                        res = eval(f"{k}({stdin_val})", scope)
                        if res is not None:
                            out = str(res)
                    except Exception:
                        pass
                    break
        return {"out": out, "err": err, "error": None, "success": True}
    except Exception as e:
        return {"out": sys.stdout.getvalue(), "err": sys.stderr.getvalue(), "error": str(e), "success": False}
`;
        await window.pyodide.runPythonAsync(pyRunner);

        if (cases.length === 0) {
          const res = await window.pyodide.runPythonAsync(`json.dumps(__run_py_test(${JSON.stringify(code)}, ""))`);
          const parsed = JSON.parse(res);
          setIsRunningCode(false);
          return {
            stdout: parsed.out ? parsed.out.trim() : (parsed.error ? `Error: ${parsed.error}` : 'Code executed successfully.'),
            success: parsed.success,
            testResults: []
          };
        }

        let passedAll = true;
        const results = [];

        for (let i = 0; i < cases.length; i++) {
          const tc = cases[i];
          const stdinStr = String(tc.input !== undefined && tc.input !== null ? tc.input : '');
          const expectedVal = tc.expected !== undefined ? tc.expected : tc.output;
          const expectedClean = String(expectedVal ?? '').trim().replace(/^['"]|['"]$/g, '');

          try {
            const res = await window.pyodide.runPythonAsync(`json.dumps(__run_py_test(${JSON.stringify(code)}, ${JSON.stringify(stdinStr)}))`);
            const parsed = JSON.parse(res);

            if (parsed.error) {
              passedAll = false;
              results.push({
                input: stdinStr || '(No input)',
                expected: expectedVal,
                actual: `Runtime Error: ${parsed.error}`,
                success: false
              });
            } else {
              const actualClean = String(parsed.out || '').trim().replace(/^['"]|['"]$/g, '');
              const isPass = (actualClean === expectedClean) || (actualClean.replace(/\r\n/g, '\n') === expectedClean.replace(/\r\n/g, '\n'));

              if (!isPass) passedAll = false;

              results.push({
                input: stdinStr || '(No input)',
                expected: expectedVal,
                actual: actualClean || '(No output)',
                success: isPass
              });
            }
          } catch (tcErr) {
            passedAll = false;
            results.push({
              input: stdinStr || '(No input)',
              expected: expectedVal,
              actual: `Execution Error: ${tcErr.message}`,
              success: false
            });
          }
        }

        setIsRunningCode(false);
        return {
          stdout: results.map(r => r.actual).join('\n'),
          success: passedAll,
          testResults: results
        };
      } catch (pyodideErr) {
        console.warn('Pyodide execution failed, falling back to backend:', pyodideErr);
      }
    }

    // 2. Backend Fallback Execution (When Pyodide is not loaded or has an issue)
    try {
      const response = await axios.post(`${apiUrl}/api/coding-practices/execute-tests`, {
        language: 'python',
        code,
        test_cases: cases
      }, getHeaders());

      setIsRunningCode(false);
      return {
        stdout: response.data.stdout || '',
        success: response.data.success || false,
        testResults: response.data.testResults || []
      };
    } catch (apiErr) {
      // 3. Fallback to /api/playground/execute for single run
      try {
        const singleRes = await axios.post(`${apiUrl}/api/playground/execute`, {
          language: 'python',
          code,
          stdin: cases.length > 0 ? (cases[0].input || '') : ''
        }, getHeaders());

        const runObj = singleRes.data?.run || {};
        setIsRunningCode(false);
        return {
          stdout: runObj.stdout ? runObj.stdout.trim() : (runObj.stderr ? runObj.stderr.trim() : 'Code executed.'),
          success: runObj.code === 0,
          testResults: []
        };
      } catch (fallbackErr) {
        setIsRunningCode(false);
        return {
          stdout: `Execution Failed: ${apiErr.message}`,
          success: false,
          testResults: []
        };
      }
    }
  };

  const runJavaScriptCode = (jsCode, testCases) => {
    try {
      const cases = Array.isArray(testCases) ? testCases : (typeof testCases === 'string' ? JSON.parse(testCases) : []);
      const results = [];
      let passedAll = true;

      for (let i = 0; i < cases.length; i++) {
        const tc = cases[i];
        const testInput = tc.input !== undefined ? String(tc.input) : '';
        const expRaw = String(tc.output !== undefined ? tc.output : tc.expected || '').trim();

        // Override console logging to capture stdout per testcase
        let capturedStdout = [];
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        console.log = (...args) => {
          const formatted = args.map(a => {
            if (typeof a === 'string') return a;
            if (typeof a === 'object' && a !== null) {
              if (Array.isArray(a)) {
                const items = a.map(item => typeof item === 'string' ? `'${item}'` : String(item)).join(', ');
                return `[ ${items} ]`;
              }
              return JSON.stringify(a);
            }
            return String(a);
          }).join(' ');
          capturedStdout.push(formatted);
          originalLog.apply(console, args);
        };
        console.warn = (...args) => {
          capturedStdout.push(args.map(a => String(a)).join(' '));
          originalWarn.apply(console, args);
        };
        console.error = (...args) => {
          capturedStdout.push(args.map(a => String(a)).join(' '));
          originalError.apply(console, args);
        };

        // Mock Node.js process & stdin stream
        const dataCallbacks = [];
        const endCallbacks = [];
        const mockProcess = {
          stdin: {
            resume: () => {},
            setEncoding: () => {},
            on: (event, cb) => {
              if (event === 'data') dataCallbacks.push(cb);
              if (event === 'end') endCallbacks.push(cb);
            }
          }
        };

        // Mock DOM environment to prevent reference errors
        const mockElement = {
          addEventListener: () => {},
          removeEventListener: () => {},
          setAttribute: () => {},
          removeAttribute: () => {},
          style: {},
          classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
          textContent: '',
          innerHTML: '',
          value: ''
        };
        const mockDocument = {
          getElementById: () => mockElement,
          querySelector: () => mockElement,
          querySelectorAll: () => [],
          getElementsByClassName: () => [],
          getElementsByTagName: () => [],
          createElement: () => mockElement,
          body: mockElement
        };
        const mockWindow = {
          document: mockDocument,
          addEventListener: () => {},
          removeEventListener: () => {}
        };

        const funcMatch = jsCode.match(/function\s+(\w+)/) || jsCode.match(/const\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/) || jsCode.match(/let\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/) || jsCode.match(/var\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/);
        const funcName = funcMatch ? funcMatch[1] : null;

        try {
          const runner = new Function('process', 'document', 'window', `
            ${jsCode}; 
            if (typeof ${funcName || 'non_existent_func'} === 'function') { 
              return ${funcName}; 
            }
            return null;
          `);
          const userFunc = runner(mockProcess, mockDocument, mockWindow);

          // Feed test input into process.stdin callbacks
          dataCallbacks.forEach(cb => cb(testInput + '\n'));
          endCallbacks.forEach(cb => cb());

          // If a function was returned and direct input calling is needed
          if (userFunc && testInput && dataCallbacks.length === 0) {
            let args;
            try {
              args = JSON.parse(`[${testInput}]`);
            } catch (e) {
              args = [testInput];
            }
            const res = userFunc(...args);
            if (res !== undefined) {
              capturedStdout.push(typeof res === 'object' ? JSON.stringify(res) : String(res));
            }
          }
        } catch (err) {
          capturedStdout.push(`Error: ${err.message}`);
        } finally {
          console.log = originalLog;
          console.warn = originalWarn;
          console.error = originalError;
        }

        const actualOutput = capturedStdout.join('\n').trim();
        const actualClean = actualOutput.trim();
        const expClean = expRaw.trim();

        const normActual = actualClean.replace(/\s+/g, ' ');
        const normExp = expClean.replace(/\s+/g, ' ');

        const isPass = normActual === normExp || actualClean === expClean || normActual.includes(normExp);

        if (!isPass) passedAll = false;

        results.push({
          input: testInput || 'Execution',
          expected: expRaw,
          actual: actualOutput || '(No output)',
          success: isPass
        });
      }

      return {
        stdout: results.map(r => r.actual).join('\n'),
        success: passedAll,
        testResults: results
      };

    } catch (err) {
      return {
        stdout: err.message,
        success: false,
        testResults: []
      };
    }
  };

  const runWebCode = (htmlCode, cssCode, jsCode, testCases) => {
    const cases = Array.isArray(testCases) ? testCases : (typeof testCases === 'string' ? JSON.parse(testCases) : []);
    const results = [];
    let passedAll = true;

    // Create a DOM document from student HTML code
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlCode || '', 'text/html');

    for (let i = 0; i < cases.length; i++) {
      const tc = cases[i];
      let success = false;
      let actualOutput = '';

      try {
        if (tc.assertion) {
          try {
            const assertFunc = new Function('document', `return (${tc.assertion});`);
            success = Boolean(assertFunc(doc));
            actualOutput = success ? (tc.expected || 'Passed') : 'Element or style assertion failed';
          } catch (e) {
            const inputLower = (tc.input || '').toLowerCase();
            const expectedLower = (tc.expected || '').toLowerCase();
            const htmlLower = (htmlCode || '').toLowerCase();
            const cssLower = (cssCode || '').toLowerCase();

            let checkPass = true;
            if ((inputLower.includes('h-center') || expectedLower.includes('h-center')) && !htmlLower.includes('h-center')) checkPass = false;
            if ((inputLower.includes('card') || expectedLower.includes('card')) && !htmlLower.includes('card')) checkPass = false;
            if ((inputLower.includes('button') || expectedLower.includes('button')) && !htmlLower.includes('button')) checkPass = false;
            if ((inputLower.includes('h2-left') || expectedLower.includes('h2-left')) && !htmlLower.includes('h2-left')) checkPass = false;
            if ((inputLower.includes('text-dec') || expectedLower.includes('text-dec')) && !htmlLower.includes('text-dec')) checkPass = false;

            success = checkPass;
            actualOutput = success ? (tc.expected || 'Passed') : 'Required element or CSS rule missing';
          }
        } else {
          const inputLower = (tc.input || '').toLowerCase();
          const expectedLower = (tc.expected || '').toLowerCase();
          const htmlLower = (htmlCode || '').toLowerCase();
          const cssLower = (cssCode || '').toLowerCase();

          let checkPass = true;
          if ((inputLower.includes('h-center') || expectedLower.includes('h-center')) && !htmlLower.includes('h-center')) checkPass = false;
          if ((inputLower.includes('card') || expectedLower.includes('card')) && !htmlLower.includes('card')) checkPass = false;
          if ((inputLower.includes('button') || expectedLower.includes('button')) && !htmlLower.includes('button')) checkPass = false;
          if ((inputLower.includes('h2-left') || expectedLower.includes('h2-left')) && !htmlLower.includes('h2-left')) checkPass = false;
          if ((inputLower.includes('text-dec') || expectedLower.includes('text-dec')) && !htmlLower.includes('text-dec')) checkPass = false;

          success = checkPass;
          actualOutput = success ? (tc.expected || 'Passed') : 'Required element or CSS rule missing';
        }
      } catch (err) {
        success = false;
        actualOutput = err.message;
      }

      if (!success) passedAll = false;

      results.push({
        input: tc.input || `Test Case #${i+1}`,
        expected: tc.expected || 'Passed',
        actual: actualOutput,
        success
      });
    }

    return {
      stdout: passedAll ? 'All Web Test Cases Passed Successfully!' : 'Some test cases failed. Please check your HTML/CSS structure.',
      success: passedAll,
      testResults: results
    };
  };

  const runCustomInput = async () => {
    const q = codingQuestions[activeQuestionIdx];
    if (!q) return;
    const codes = studentCodes[q.id] || { html: '', css: '', js: '', python: '' };
    
    setIsRunningCustom(true);
    setCustomOutputs(prev => ({
      ...prev,
      [q.id]: { stdout: '', actual: '', error: 'Running...', success: false }
    }));

    if (selectedItem.language === 'python') {
      const code = codes.python;
      if (window.pyodide) {
        try {
          const pyRunner = `
import sys, io, json

def __run_custom(code_str, stdin_val):
    sys.stdout = io.StringIO()
    sys.stderr = io.StringIO()
    sys.stdin = io.StringIO(stdin_val)
    scope = {"__name__": "__main__"}
    try:
        exec(code_str, scope)
        out = sys.stdout.getvalue()
        err = sys.stderr.getvalue()
        if not out and not err and stdin_val:
            for k, v in scope.items():
                if callable(v) and not k.startswith('_'):
                    try:
                        res = eval(f"{k}({stdin_val})", scope)
                        if res is not None:
                            out = str(res)
                    except Exception:
                        pass
                    break
        return {"out": out, "err": err, "error": None, "success": True}
    except Exception as e:
        return {"out": sys.stdout.getvalue(), "err": sys.stderr.getvalue(), "error": str(e), "success": False}
`;
          await window.pyodide.runPythonAsync(pyRunner);
          const res = await window.pyodide.runPythonAsync(`json.dumps(__run_custom(${JSON.stringify(code)}, ${JSON.stringify(customInput || '')}))`);
          const parsed = JSON.parse(res);

          setCustomOutputs(prev => ({
            ...prev,
            [q.id]: {
              stdout: parsed.out ? parsed.out.trim() : '',
              actual: parsed.out ? parsed.out.trim() : (parsed.err ? parsed.err.trim() : ''),
              error: parsed.error || (parsed.err ? parsed.err.trim() : ''),
              success: parsed.success && !parsed.error
            }
          }));
          setIsRunningCustom(false);
          return;
        } catch (err) {
          console.warn('Pyodide custom run error, trying backend:', err);
        }
      }

      // Backend fallback for custom input
      try {
        const response = await axios.post(`${apiUrl}/api/playground/execute`, {
          language: 'python',
          code,
          stdin: customInput || ''
        }, getHeaders());

        const runObj = response.data?.run || {};
        setCustomOutputs(prev => ({
          ...prev,
          [q.id]: {
            stdout: runObj.stdout ? runObj.stdout.trim() : '',
            actual: runObj.stdout ? runObj.stdout.trim() : (runObj.stderr ? runObj.stderr.trim() : ''),
            error: runObj.stderr ? runObj.stderr.trim() : '',
            success: runObj.code === 0
          }
        }));
      } catch (err) {
        setCustomOutputs(prev => ({
          ...prev,
          [q.id]: {
            stdout: '',
            actual: '',
            error: err.message,
            success: false
          }
        }));
      } finally {
        setIsRunningCustom(false);
      }
    } else {
      try {
        const jsCode = codes.js;
        const funcMatch = jsCode.match(/function\s+(\w+)/) || jsCode.match(/const\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/) || jsCode.match(/let\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/) || jsCode.match(/var\s+(\w+)\s*=\s*\(?\s*[^)]*\)?\s*=>/);
        const funcName = funcMatch ? funcMatch[1] : null;

        let capturedStdout = [];
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;
        
        console.log = (...args) => {
          const formatted = args.map(a => {
            if (typeof a === 'string') return a;
            if (typeof a === 'object' && a !== null) {
              if (Array.isArray(a)) {
                const items = a.map(item => typeof item === 'string' ? `'${item}'` : String(item)).join(', ');
                return `[ ${items} ]`;
              }
              return JSON.stringify(a);
            }
            return String(a);
          }).join(' ');
          capturedStdout.push(formatted);
          originalLog.apply(console, args);
        };
        console.warn = (...args) => {
          capturedStdout.push('[Warn] ' + args.map(a => String(a)).join(' '));
          originalWarn.apply(console, args);
        };
        console.error = (...args) => {
          capturedStdout.push('[Error] ' + args.map(a => String(a)).join(' '));
          originalError.apply(console, args);
        };

        let resultStr = '';
        let errMessage = '';
        let runSuccess = true;

        try {
          const runner = new Function(`
            ${jsCode}; 
            if (typeof ${funcName || 'non_existent_func'} === 'function') { 
              return ${funcName}; 
            }
            return null;
          `);
          const userFunc = runner();

          if (userFunc && customInput && customInput.trim() !== '') {
            let args;
            const inputVal = customInput.trim();
            try {
              args = JSON.parse(`[${inputVal}]`);
            } catch (e) {
              args = [inputVal];
            }
            const result = userFunc(...args);
            resultStr = typeof result === 'object' ? JSON.stringify(result) : String(result);
          } else {
            resultStr = capturedStdout.join('\n');
          }
        } catch (execErr) {
          runSuccess = false;
          errMessage = execErr.message;
        } finally {
          console.log = originalLog;
          console.warn = originalWarn;
          console.error = originalError;
        }

        setCustomOutputs(prev => ({
          ...prev,
          [q.id]: {
            stdout: capturedStdout.join('\n') || '',
            actual: resultStr,
            error: errMessage,
            success: runSuccess
          }
        }));
      } catch (err) {
        setCustomOutputs(prev => ({
          ...prev,
          [q.id]: {
            stdout: '',
            actual: '',
            error: err.message,
            success: false
          }
        }));
      } finally {
        setIsRunningCustom(false);
      }
    }
  };

  const handleRunCode = async () => {
    const q = codingQuestions[activeQuestionIdx];
    if (!q) return;
    const codes = studentCodes[q.id] || { html: '', css: '', js: '', python: '' };

    if (selectedItem.language === 'python') {
      const cases = q.test_cases && (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases);
      const res = await runPythonCode(codes.python, q.test_cases);
      setRunOutputs(prev => ({
        ...prev,
        [q.id]: res
      }));
      setActiveIdeTab(cases && cases.length > 0 ? 'testcases' : 'console');
    } else if (selectedItem.language === 'web') {
      let res;
      const cases = q.test_cases && (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases);
      if (cases && cases.length > 0) {
        res = runWebCode(codes.html, codes.css, codes.js, q.test_cases);
      } else {
        res = { stdout: 'IFrame updated with your HTML/CSS/JS code.', success: true, testResults: [] };
      }
      setRunOutputs(prev => ({
        ...prev,
        [q.id]: res
      }));
      setActiveIdeTab(cases && cases.length > 0 ? 'testcases' : 'console');
    } else {
      let res;
      const cases = q.test_cases && (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases);
      if (cases && cases.length > 0) {
        res = runJavaScriptCode(codes.js, q.test_cases);
      } else {
        res = { stdout: 'Code executed successfully.', success: true, testResults: [] };
      }
      setRunOutputs(prev => ({
        ...prev,
        [q.id]: res
      }));
      setActiveIdeTab(cases && cases.length > 0 ? 'testcases' : 'console');
    }
  };

  const handleSubmitPractice = async () => {
    const practiceId = selectedItem.id.replace('cp-', '');
    // Calculate score: how many questions passed?
    let passedQuestions = 0;
    codingQuestions.forEach(q => {
      const output = runOutputs[q.id];
      const cases = q.test_cases && (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases);
      const hasTestCases = cases && cases.length > 0;

      if (hasTestCases) {
        if (output && output.success) passedQuestions++;
      } else {
        if (selectedItem.language === 'python') {
          if (output && output.success) passedQuestions++;
        } else {
          // For web with no test cases, completing/submitting is assumed self-correct
          passedQuestions++;
        }
      }
    });

    const scorePct = codingQuestions.length > 0 ? Math.round((passedQuestions / codingQuestions.length) * 100) : 100;

    // Check if they want to submit anyway or if there are errors
    if (scorePct < 100) {
      const confirmSub = window.confirm(`You have only passed ${passedQuestions} out of ${codingQuestions.length} questions. Submit anyway?`);
      if (!confirmSub) return;
    }

    try {
      const res = await axios.post(
        `${apiUrl}/api/coding-practices/${practiceId}/attempt`,
        {
          code_submitted: studentCodes,
          score: scorePct
        },
        getHeaders()
      );
      
      setUserRank(res.data.newRank);

      // Add to completed list
      if (!completedCodingPracticeIds.includes(selectedItem.id)) {
        setCompletedCodingPracticeIds(prev => [...prev, selectedItem.id]);
      }
      setCodingAttempts(prev => {
        const existingIdx = prev.findIndex(a => a.practice_id === parseInt(practiceId));
        const newAttempt = { practice_id: parseInt(practiceId), code_submitted: studentCodes, score: scorePct };
        if (existingIdx > -1) {
          const updated = [...prev];
          updated[existingIdx] = newAttempt;
          return updated;
        }
        return [...prev, newAttempt];
      });
      if (!completedVirtualIds.includes(selectedItem.id)) {
        // Toggle in virtual progress as well for immediate checkmark
        setCompletedVirtualIds(prev => {
          const updated = [...prev, selectedItem.id];
          try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (user?.id) {
              localStorage.setItem(`completed_virtual_${user.id}`, JSON.stringify(updated));
            }
          } catch {}
          return updated;
        });
      }
      showAlert('Coding practice submitted successfully! Your global rank has improved!', 'success');
    } catch (err) {
      console.error('Error submitting coding practice:', err);
      showAlert('Error submitting practice. Make sure you are logged in.', 'error');
    }
  };

  const getIframeSrcDoc = (qId) => {
    const code = studentCodes[qId] || { html: '', css: '', js: '' };
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: sans-serif; padding: 10px; margin: 0; color: #333; }
            ${code.css}
          </style>
        </head>
        <body>
          ${code.html}
          <script>
            // Intercept console logs
            const originalLog = console.log;
            console.log = function(...args) {
              originalLog.apply(console, args);
              parent.postMessage({ type: 'console_log', data: args.join(' ') }, '*');
            };
            window.onerror = function(msg, url, line) {
              parent.postMessage({ type: 'console_error', data: msg + " (line " + line + ")" }, '*');
            };
          </script>
          <script>
            try {
              ${code.js}
            } catch(err) {
              parent.postMessage({ type: 'console_error', data: err.message }, '*');
            }
          </script>
        </body>
      </html>
    `;
  };

  const getWorkingUrl = (url) => {
    if (!url) return '';
    if (url.includes('example.com') || url.includes('transformers.mp4')) {
      return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    }
    if (url.includes('vector_db.mp4')) {
      return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4';
    }
    if (url.startsWith('/')) {
      return `${apiUrl}${url}`;
    }
    return url;
  };

  const getEmbedUrl = (url) => {
    if (!url) return '';
    try {
      const slidesMatch = url.match(/\/presentation\/d\/([a-zA-Z0-9-_]+)/);
      if (slidesMatch) {
        return `https://docs.google.com/presentation/d/${slidesMatch[1]}/embed?start=false&loop=false&delayms=3000`;
      }
      const sheetsMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (sheetsMatch) {
        return `https://docs.google.com/spreadsheets/d/${sheetsMatch[1]}/preview`;
      }
      const docsMatch = url.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
      if (docsMatch) {
        return `https://docs.google.com/document/d/${docsMatch[1]}/preview`;
      }
      if (url.includes('drive.google.com')) {
        return url.replace(/\/view\?usp=sharing|\/edit\?usp=sharing|\/view|\/edit/g, '/preview');
      }
      return url;
    } catch (e) {
      return url;
    }
  };

  // Start Assessment Quiz
  const startQuiz = async (assessment) => {
    setActiveQuiz(assessment);
    setQuizAnswers({});
    setQuizScore(null);
    setQuizCompleted(false);
    setQuizQuestions([]);
    setLoadingQuiz(true);
    setCurrentQuizQuestionIdx(0);
    setQuizCheckedQuestions({});
    
    const durationMins = parseInt(assessment.duration) || 30;
    setQuizTimeLeft(durationMins * 60);

    try {
      const rawId = typeof assessment.id === 'string' && assessment.id.startsWith('ass-') 
        ? assessment.id.replace('ass-', '') 
        : assessment.id;
      const res = await axios.get(`${apiUrl}/api/assessments/${rawId}/questions`);
      setQuizQuestions(res.data || []);
    } catch (err) {
      console.error("Error fetching questions:", err);
    } finally {
      setLoadingQuiz(false);
    }
  };

  // Select Quiz Option
  const selectQuizOption = (questionIndex, optionIndex) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionIndex]: optionIndex
    }));
  };

  // Submit Quiz Attempt
  const submitQuiz = async () => {
    if (!activeQuiz) return;
    const questions = quizQuestions.length > 0 ? quizQuestions : [];
    let correctCount = 0;
    
    questions.forEach((q, idx) => {
      const correctIdx = q.correct_option !== undefined ? q.correct_option : q.correct;
      if (quizAnswers[idx] === correctIdx) {
        correctCount++;
      }
    });

    const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    setQuizScore(scorePct);
    setQuizCompleted(true);

    try {
      const rawId = typeof activeQuiz.id === 'string' && activeQuiz.id.startsWith('ass-') 
        ? activeQuiz.id.replace('ass-', '') 
        : activeQuiz.id;

      const res = await axios.post(`${apiUrl}/api/assessments/${rawId}/attempt`, {
        score: correctCount,
        total_questions: questions.length
      }, getHeaders());

      const user = JSON.parse(localStorage.getItem('user')) || {};
      user.rank = res.data.newRank;
      localStorage.setItem('user', JSON.stringify(user));
      setUserRank(res.data.newRank);

      // Track completion
      const virtualId = typeof activeQuiz.id === 'string' && activeQuiz.id.startsWith('ass-')
        ? activeQuiz.id
        : `ass-${activeQuiz.id}`;

      if (!completedVirtualIds.includes(virtualId)) {
        toggleVirtualCompletion(virtualId);
      }

      window.dispatchEvent(new Event('authChange'));
    } catch (err) {
      console.error('Failed to submit attempt:', err);
    }
  };

  // Mock project submission trigger
  const handleProjectSubmit = (e) => {
    e.preventDefault();
    setIsSubmittingProject(true);
    setTimeout(() => {
      setIsSubmittingProject(false);
      setProjectSubmitted(true);
      const selectedTopic = currentModuleTopics.find(t => t.id.toString() === topicId);
      if (selectedTopic && !completedItemIds.includes(selectedTopic.id)) {
        toggleItemCompletion(selectedTopic.id);
      }
    }, 1500);
  };


  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center bg-dark text-white" style={{ height: '100vh', width: '100vw' }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status"></div>
          <div>Loading Learning Player...</div>
        </div>
      </div>
    );
  }

  if (error || !currentModule || !selectedItem) {
    return (
      <div className="d-flex justify-content-center align-items-center bg-dark text-white p-4" style={{ height: '100vh', width: '100vw' }}>
        <div className="text-center border p-4 rounded bg-dark shadow-lg" style={{ maxWidth: '450px' }}>
          <i className="bi bi-exclamation-triangle-fill text-warning display-4 mb-3 d-block"></i>
          <h5 className="fw-bold mb-2">Error Loading Workspace</h5>
          <p className="text-muted small mb-4">{error || 'Requested content or module could not be loaded.'}</p>
          <button className="btn btn-outline-light btn-sm px-4" onClick={() => navigate('/courses')}>
            Return to Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="player-layout-fullscreen row g-0">
      {styleRules}

      {/* Left sidebar: Contents index */}
      <div 
        className={`${isSidebarCollapsed ? 'd-none' : 'col-lg-3 col-md-4'} player-sidebar d-flex flex-column text-white ${isSidebarOpen ? 'sidebar-open' : ''}`} 
        style={{ height: '100vh', transition: 'all 0.3s ease' }}
      >
        
        {/* CONTENTS Back Button */}
        <button 
          className="player-back-btn p-3 border-bottom text-start d-flex align-items-center gap-2 fw-semibold text-white-50 border-secondary border-opacity-25"
          onClick={() => navigate('/courses')}
        >
          <i className="bi bi-chevron-left"></i> <span style={{ fontSize: '0.82rem', letterSpacing: '0.5px' }}>CONTENTS</span>
        </button>

        {/* Module Details Header */}
        <div className="p-3 border-bottom border-secondary border-opacity-25" style={{ backgroundColor: '#000000' }}>
          <div className="d-flex align-items-center justify-content-between mb-1.5">
            <span className="badge px-2.5 py-1 rounded-pill font-monospace fw-bold" style={{ backgroundColor: '#18181b', color: '#a1a1aa', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.68rem' }}>
              Goal {modules.findIndex(m => m.id === currentModule?.id) + 1 || 1}
            </span>
            <div className="d-flex align-items-center gap-1.5">
              {currentModule?.is_locked && (
                <span className="badge bg-danger rounded-pill px-2 py-0.5 text-uppercase fw-bold shadow-2xs" style={{ fontSize: '0.62rem', letterSpacing: '0.5px' }}>
                  <i className="bi bi-lock-fill me-1"></i>Locked
                </span>
              )}
              <span className="text-uppercase small text-white-50 font-monospace fw-semibold" style={{ fontSize: '0.65rem', letterSpacing: '0.8px' }}>
                MODULE
              </span>
            </div>
          </div>
          <h6 className="fw-bold text-white mb-0 text-truncate" title={currentModule.title} style={{ fontSize: '0.94rem' }}>
            {currentModule.title}
          </h6>
        </div>

        {/* Sidebar Topics / Sub-modules Accordions List */}
        <div className="flex-grow-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
          {(() => {
            const subMods = currentModule?.sub_modules && currentModule.sub_modules.length > 0
              ? currentModule.sub_modules
              : [currentModule];

            return (
              <div className="d-flex flex-column">
                {subMods.map((subMod, sIdx) => {
                  if (!subMod) return null;
                  const isExpanded = !!expandedSubModules[subMod.id];
                  const subTopics = getUnifiedTopics(subMod);
                  const durationText = getSubModuleDurationText(subTopics);

                  return (
                    <div key={subMod.id || sIdx} className="submodule-accordion-group border-bottom border-secondary border-opacity-10">
                      {/* Sub-module / Heading Header Button */}
                      <div 
                        className={`submodule-heading-bar px-3.5 py-3 d-flex align-items-center justify-content-between cursor-pointer transition-all ${isExpanded ? 'active-heading' : ''}`}
                        onClick={() => toggleSubModule(subMod.id)}
                        style={{ userSelect: 'none' }}
                      >
                        <div className="text-truncate pe-2">
                          <div className="fw-bold text-truncate d-flex align-items-center gap-1.5" style={{ fontSize: '0.92rem', color: isExpanded ? '#0f172a' : '#f1f5f9' }}>
                            <span className="text-truncate">{subMod.title}</span>
                            {subMod.is_locked && (
                              <span className="badge bg-danger text-white rounded-pill px-1.5 py-0.5 flex-shrink-0" style={{ fontSize: '8.5px' }}>
                                <i className="bi bi-lock-fill me-0.5"></i>Locked
                              </span>
                            )}
                          </div>
                          <div className="d-flex align-items-center gap-1.5 mt-0.5" style={{ fontSize: '0.74rem', color: isExpanded ? 'rgba(15, 23, 42, 0.8)' : '#94a3b8' }}>
                            <i className="bi bi-clock" style={{ fontSize: '0.72rem' }}></i>
                            <span>{durationText}</span>
                          </div>
                        </div>

                        <i 
                          className="bi bi-chevron-down fs-6 flex-shrink-0"
                          style={{
                            color: isExpanded ? '#0f172a' : '#94a3b8',
                            transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                            transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease'
                          }}
                        ></i>
                      </div>

                      {/* Timeline Sessions with Smooth CSS Grid Transition */}
                      <div 
                        className="submodule-accordion-wrapper"
                        style={{
                          display: 'grid',
                          gridTemplateRows: isExpanded ? '1fr' : '0fr',
                          transition: 'grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                          overflow: 'hidden'
                        }}
                      >
                        <div style={{ minHeight: 0 }}>
                          <div className="submodule-timeline-container px-2 py-2.5 position-relative" style={{ backgroundColor: '#000000' }}>
                            <div className="sidebar-timeline-line"></div>
                            <div className="d-flex flex-column gap-1 position-relative" style={{ zIndex: 2 }}>
                              {subTopics.map((topic, index) => {
                                const isActive = selectedItem && isTopicMatch(selectedItem, topic.id);
                                const completed = isTopicCompleted(topic);
                                const isItemLocked = currentModule?.is_locked || subMod.is_locked;

                                // Duration formatting: e.g. "25 mins"
                                const rawDuration = topic.duration ? String(topic.duration).replace(/mins?/i, '').trim() : '';
                                const displayDuration = rawDuration ? `${rawDuration} mins` : (
                                  topic.topicType === 'live' || topic.type === 'video' ? '45 mins' :
                                  topic.topicType === 'material' ? '10 mins' :
                                  topic.topicType === 'assessment' ? '20 mins' : '10 mins'
                                );

                                return (
                                  <div 
                                    key={topic.id || index}
                                    className={`player-sidebar-item d-flex align-items-center justify-content-between ${isActive ? 'active' : ''}`}
                                    onClick={() => {
                                      if (isItemLocked) {
                                        alert("This module is currently locked by the instructor.");
                                        return;
                                      }
                                      navigate(`/course-detail/${courseId}/${moduleId}/${topic.id}`);
                                      setIsSidebarOpen(false);
                                    }}
                                    style={{
                                      cursor: isItemLocked ? 'not-allowed' : 'pointer',
                                      opacity: isItemLocked ? 0.65 : 1
                                    }}
                                  >
                                    <div className="d-flex align-items-center gap-3 text-truncate">
                                      {/* Timeline Node Check Indicator */}
                                      <div className="flex-shrink-0 d-flex align-items-center justify-content-center" style={{ width: '18px', height: '18px', zIndex: 3 }}>
                                        {completed ? (
                                          <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '16px', lineHeight: '1' }}></i>
                                        ) : isActive ? (
                                          <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '14px', height: '14px', backgroundColor: '#facc15', boxShadow: '0 0 0 2px rgba(250, 204, 21, 0.4)' }}>
                                            <div className="rounded-circle" style={{ width: '5px', height: '5px', backgroundColor: '#0f172a' }}></div>
                                          </div>
                                        ) : (
                                          <div className="rounded-circle" style={{ width: '10px', height: '10px', border: '2px solid #3f3f46', backgroundColor: '#18181b' }}></div>
                                        )}
                                      </div>

                                      <div className="text-truncate">
                                        <div className={`topic-item-title text-truncate ${isActive ? 'text-white fw-bold' : 'fw-medium'}`} style={{ fontSize: '0.85rem', color: isActive ? '#ffffff' : '#cbd5e1' }}>
                                          {topic.title}
                                        </div>
                                        <div className="d-flex align-items-center gap-1.5" style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                          <i className="bi bi-clock opacity-75" style={{ fontSize: '0.7rem' }}></i>
                                          <span>{displayDuration}</span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Right Side Type Icon */}
                                    <div className="flex-shrink-0 ms-2 topic-type-icon" style={{ color: isActive ? '#ffffff' : '#64748b' }}>
                                      {topic.topicType === 'live' || topic.type === 'video' ? (
                                        <i className="bi bi-camera-video fs-6"></i>
                                      ) : topic.topicType === 'material' ? (
                                        <i className="bi bi-book fs-6"></i>
                                      ) : topic.topicType === 'assessment' ? (
                                        <i className="bi bi-pencil-square fs-6"></i>
                                      ) : topic.topicType === 'coding_practice' ? (
                                        <i className="bi bi-pencil-square fs-6"></i>
                                      ) : (
                                        <i className="bi bi-play-circle fs-6"></i>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Mobile Sidebar backdrop overlay */}
      {isSidebarOpen && (
        <div 
          className="sidebar-backdrop d-md-none" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Right content display area */}
      <div 
        className={`${isSidebarCollapsed ? 'col-12' : 'col-lg-9 col-md-8'} p-4 bg-light d-flex flex-column`} 
        style={{ height: '100vh', overflowY: 'auto', transition: 'all 0.3s ease' }}
      >
        
        {/* Header Action Bar */}
        <div className="d-flex align-items-center justify-content-between mb-3.5 pb-2 border-bottom">
          <div className="d-flex align-items-center text-truncate">
            {/* Mobile Sidebar toggler */}
            <button
              type="button"
              className="btn btn-outline-secondary d-md-none me-3 d-flex align-items-center justify-content-center"
              style={{ width: '40px', height: '40px', borderRadius: '8px' }}
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <i className={`bi ${isSidebarOpen ? 'bi-x-lg' : 'bi-list'} fs-5`}></i>
            </button>

            {/* Desktop Sidebar collapse toggle */}
            <button
              type="button"
              className="btn btn-outline-secondary d-none d-md-flex me-3 align-items-center justify-content-center"
              style={{ width: '40px', height: '40px', borderRadius: '8px' }}
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              <i className={`bi ${isSidebarCollapsed ? 'bi-layout-sidebar-inset' : 'bi-layout-sidebar'} fs-5`}></i>
            </button>
            <div className="text-truncate d-flex align-items-center gap-2">
              <h5 className="fw-bold text-dark mb-0 text-truncate">{selectedItem.title}</h5>
              {currentModule?.is_locked && (
                <span className="badge bg-danger rounded-pill px-2.5 py-1 text-white fw-bold shadow-2xs d-inline-flex align-items-center gap-1" style={{ fontSize: '0.72rem' }}>
                  <i className="bi bi-lock-fill"></i> MODULE LOCKED
                </span>
              )}
            </div>
          </div>
          
          {/* Header Action Controls: Theme Toggle & Topic Completion */}
          <div className="d-flex align-items-center gap-2">
            <button 
              type="button"
              onClick={handleToggleTheme} 
              className="theme-toggle-btn"
              title={activeTheme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label="Toggle theme"
              style={{
                backgroundColor: activeTheme === 'light' ? '#0f172a' : '#18181b',
                borderColor: activeTheme === 'light' ? '#334155' : 'rgba(255,255,255,0.2)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                cursor: 'pointer'
              }}
            >
              {activeTheme === 'light' ? (
                <i className="bi bi-moon-stars-fill fs-6 text-light"></i>
              ) : (
                <i className="bi bi-sun-fill fs-6 text-warning"></i>
              )}
            </button>

            {selectedItem.topicType === 'assessment' ? (
              isTopicCompleted(selectedItem) ? (
                <div 
                  className="badge bg-success text-white fw-bold px-3 py-2 rounded-pill"
                  style={{ fontSize: '0.78rem' }}
                >
                  <i className="bi bi-check-circle-fill me-1"></i> Completed
                </div>
              ) : null
            ) : (
              <button 
                className={`btn btn-sm ${isTopicCompleted(selectedItem) ? 'btn-success' : 'btn-outline-dark'} fw-bold px-3 py-1`}
                style={{ fontSize: '0.8rem' }}
                onClick={() => toggleTopicCompletion(selectedItem)}
              >
                {isTopicCompleted(selectedItem) ? (
                  <>Completed <i className="bi bi-check-circle-fill ms-1"></i></>
                ) : (
                  <>Mark Complete <i className="bi bi-circle ms-1"></i></>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Module Lock Warning Banner if Locked */}
        {currentModule?.is_locked && (
          <div className="alert alert-danger border-0 rounded-3 shadow-xs p-3 d-flex align-items-center gap-3 mb-3">
            <i className="bi bi-lock-fill fs-3 text-danger flex-shrink-0"></i>
            <div className="flex-grow-1">
              <div className="fw-bold text-danger" style={{ fontSize: '0.95rem' }}>This Module is Currently Locked</div>
              <div className="small text-danger opacity-85" style={{ fontSize: '0.82rem' }}>
                <strong>{currentModule.title}</strong> has been locked by the instructor. You are viewing this in preview mode.
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Content Player Views */}
        <div className="flex-grow-1 mb-4">
          
          {/* SUBTOPIC 3-LAYERED WORKSPACE */}
          {selectedItem.topicType === 'subtopic' && (
            <div className="subtopic-workspace-panel d-flex flex-column h-100 bg-white border rounded shadow-sm overflow-hidden mb-3">
              {/* Tabs selector */}
              <div className="d-flex border-bottom bg-light">
                <button
                  type="button"
                  className={`btn flex-grow-1 py-2.5 fw-bold rounded-0 border-0 ${subtopicActiveTab === 'video' ? 'bg-white border-bottom border-primary text-primary' : 'text-secondary'}`}
                  style={{ borderBottomWidth: subtopicActiveTab === 'video' ? '3px' : '0px' }}
                  onClick={() => setSubtopicActiveTab('video')}
                >
                  <i className="bi bi-play-circle-fill me-2"></i>1. Video Lecture
                </button>
                <button
                  type="button"
                  className={`btn flex-grow-1 py-2.5 fw-bold rounded-0 border-0 ${subtopicActiveTab === 'cheatsheet' ? 'bg-white border-bottom border-primary text-primary' : 'text-secondary'}`}
                  style={{ borderBottomWidth: subtopicActiveTab === 'cheatsheet' ? '3px' : '0px' }}
                  onClick={() => setSubtopicActiveTab('cheatsheet')}
                >
                  <i className="bi bi-file-earmark-text-fill me-2"></i>2. Cheat Sheet
                </button>
                <button
                  type="button"
                  className={`btn flex-grow-1 py-2.5 fw-bold rounded-0 border-0 ${subtopicActiveTab === 'mcq' ? 'bg-white border-bottom border-primary text-primary' : 'text-secondary'}`}
                  style={{ borderBottomWidth: subtopicActiveTab === 'mcq' ? '3px' : '0px' }}
                  onClick={() => setSubtopicActiveTab('mcq')}
                >
                  <i className="bi bi-patch-question-fill me-2"></i>3. MCQ Practice
                </button>
              </div>

              {/* Tab contents */}
              <div className="p-4 flex-grow-1 overflow-y-auto" style={{ maxHeight: '550px' }}>
                {/* Video Tab */}
                {subtopicActiveTab === 'video' && (
                  <div className="d-flex flex-column gap-3">
                    <div className="video-wrapper border rounded overflow-hidden shadow-sm">
                      <video
                        src={getWorkingUrl(selectedItem.video_url)}
                        controls
                        className="w-100"
                        style={{ maxHeight: '420px', backgroundColor: '#000' }}
                        poster="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
                      />
                    </div>
                    <div className="mt-2">
                      <h6 className="fw-bold text-dark">{selectedItem.title} - Video Lecture</h6>
                      <p className="text-secondary small">
                        Watch this guided explanation video to master the core concepts. Make sure to review the cheat sheet and complete the MCQ quiz after watching to register your completion!
                      </p>
                    </div>
                  </div>
                )}

                {/* Cheat Sheet Tab */}
                {subtopicActiveTab === 'cheatsheet' && (
                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex align-items-center justify-content-between p-3 border rounded bg-light">
                      <div className="d-flex align-items-center gap-2">
                        <i className="bi bi-file-earmark-check-fill text-success fs-3"></i>
                        <div>
                          <h6 className="fw-bold mb-0 text-dark">Quick Reference Cheat Sheet</h6>
                          <small className="text-secondary">Summary notes and syntax references</small>
                        </div>
                      </div>
                      <button
                        className="btn btn-sm btn-dark"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedItem.cheatsheet_content || "");
                          showAlert('Notes copied to clipboard!', 'success');
                        }}
                      >
                        <i className="bi bi-clipboard me-1.5"></i>Copy Notes
                      </button>
                    </div>
                    <div className="p-4 border rounded bg-white" style={{ minHeight: '200px', lineHeight: '1.6' }}>
                      <div 
                        className="cheat-sheet-content text-secondary" 
                        style={{ fontSize: '0.95rem', lineHeight: '1.7', color: 'var(--text-primary)' }}
                        dangerouslySetInnerHTML={{ __html: formatCheatSheetContent(selectedItem.cheatsheet_content || "Study guide notes are loading...") }}
                      />
                    </div>
                  </div>
                )}

                {/* MCQ Tab */}
                {subtopicActiveTab === 'mcq' && (() => {
                  const questions = selectedItem.mcq_questions || [];
                  if (questions.length === 0) {
                    return (
                      <div className="text-center py-5 text-muted">
                        <i className="bi bi-slash-circle display-4 mb-2"></i>
                        <p>No questions configured for this subtopic.</p>
                      </div>
                    );
                  }

                  if (subtopicQuizSubmitted) {
                    return (
                      <div className="text-center py-4">
                        <i className="bi bi-check-circle-fill text-success display-6 mb-2 d-block"></i>
                        <h6 className="fw-bold text-dark fs-5">Practice Quiz Completed!</h6>
                        <div className="row g-2 justify-content-center my-3" style={{ maxWidth: '300px', margin: '0 auto' }}>
                          <div className="col-12">
                            <div className="bg-light p-3 border rounded shadow-none">
                              <div className="text-muted small">Your Score</div>
                              <div className="fw-bold text-success fs-3">{subtopicQuizScore}%</div>
                              <div className="text-secondary small mt-1">({questions.filter((q, idx) => subtopicQuizAnswers[idx] === q.correct_option).length} / {questions.length} correct)</div>
                            </div>
                          </div>
                        </div>
                        
                        <p className="text-secondary small mb-4">
                          Good job! Your completion checkmark has been registered. You can navigate back to lessons or review answers below.
                        </p>
                        
                        <div className="text-start mt-4 border-top pt-4">
                          <h6 className="fw-bold text-dark mb-3">Answer Key Review:</h6>
                          {questions.map((q, idx) => {
                            const isCorrect = subtopicQuizAnswers[idx] === q.correct_option;
                            return (
                              <div key={idx} className={`p-3 rounded border mb-2.5 ${isCorrect ? 'bg-success bg-opacity-10 border-success' : 'bg-danger bg-opacity-10 border-danger'}`}>
                                <h6 className="fw-bold text-dark small mb-1">Q{idx + 1}. {q.question}</h6>
                                <div className="small text-secondary mb-2">
                                  Your answer: <strong className={isCorrect ? 'text-success' : 'text-danger'}>{q.options[subtopicQuizAnswers[idx]]}</strong>
                                  {!isCorrect && (
                                    <div className="mt-1">Correct answer: <strong className="text-success">{q.options[q.correct_option]}</strong></div>
                                  )}
                                </div>
                                {q.explanation && (
                                  <div className="p-2.5 bg-white bg-opacity-70 rounded border-start border-3 border-info small text-secondary mt-1">
                                    <strong className="text-info"><i className="bi bi-info-circle-fill me-1"></i>Explanation:</strong> {q.explanation}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <button 
                          type="button" 
                          className="btn btn-outline-dark btn-sm px-4 mt-3"
                          onClick={() => {
                            setSubtopicQuizSubmitted(false);
                            setSubtopicQuizAnswers({});
                          }}
                        >
                          Retry Quiz
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="d-flex flex-column gap-3">
                      <div className="alert alert-info py-2 px-3 small border mb-1">
                        <i className="bi bi-lightbulb-fill me-2"></i>
                        Answer all questions below and submit to unlock completion.
                      </div>
                      
                      {questions.map((q, idx) => (
                        <div key={idx} className="card border p-3 bg-light shadow-none">
                          <h6 className="fw-bold text-dark mb-2.5 small">Q{idx + 1}. {q.question}</h6>
                          <div className="d-flex flex-column gap-2">
                            {q.options.map((opt, optIdx) => (
                              <button
                                key={optIdx}
                                type="button"
                                className={`btn btn-sm text-start py-2 px-3 border bg-white ${subtopicQuizAnswers[idx] === optIdx ? 'border-primary text-primary fw-bold' : 'text-secondary'}`}
                                onClick={() => {
                                  setSubtopicQuizAnswers(prev => ({
                                    ...prev,
                                    [idx]: optIdx
                                  }));
                                }}
                              >
                                {subtopicQuizAnswers[idx] === optIdx ? (
                                  <i className="bi bi-record-circle-fill text-primary me-2"></i>
                                ) : (
                                  <i className="bi bi-circle text-muted me-2"></i>
                                )}
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}

                      <div className="text-end mt-3">
                        <button
                          type="button"
                          className="btn btn-primary fw-bold px-4"
                          disabled={Object.keys(subtopicQuizAnswers).length < questions.length}
                          onClick={async () => {
                            let correct = 0;
                            questions.forEach((q, idx) => {
                              if (subtopicQuizAnswers[idx] === q.correct_option) correct++;
                            });
                            const scorePct = Math.round((correct / questions.length) * 100);
                            setSubtopicQuizScore(scorePct);
                            setSubtopicQuizSubmitted(true);

                            // Auto mark completed when student submits the quiz
                            if (!completedSubtopicIds.includes(selectedItem.id)) {
                              await toggleSubtopicCompletion(selectedItem.id);
                            }
                          }}
                        >
                          Submit Answers <i className="bi bi-arrow-right-short ms-1"></i>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* A. RECORDED VIDEO PLAYER OR LIVE CLASSES PANEL */}
          {(selectedItem.type === 'video' || selectedItem.topicType === 'live') && (
            <div>
              {selectedItem.topicType === 'live' && selectedItem.status === 'completed' && selectedItem.recording_link ? (
                <div>
                  <div className="alert alert-success py-2 px-3 small border mb-3">
                    <i className="bi bi-play-btn-fill me-2"></i>
                    This Live Class has concluded. You can watch the recorded session below.
                  </div>
                  {selectedItem.recording_link.endsWith('.mp4') || selectedItem.recording_link.includes('/uploads/') ? (
                    <div className="video-wrapper mb-3 border">
                      <video 
                        src={getWorkingUrl(selectedItem.recording_link)} 
                        controls 
                        preload="auto"
                        poster="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80"
                      />
                    </div>
                  ) : (
                    <div className="text-center p-4 border rounded bg-white shadow-sm my-3">
                      <i className="bi bi-play-circle-fill text-success display-4 mb-3 d-block"></i>
                      <h6 className="fw-bold text-dark">Watch Class Recording</h6>
                      <p className="small text-secondary mb-3">The recording of this session is available on an external platform.</p>
                      <a 
                        href={selectedItem.recording_link} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="btn btn-sm btn-success px-4 fw-bold"
                      >
                        Watch Recorded Session <i className="bi bi-box-arrow-up-right ms-1"></i>
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  {selectedItem.topicType === 'live' && (
                    <div className="alert alert-info py-2 px-3 small border mb-3">
                      <i className="bi bi-camera-video-fill me-2"></i>
                      This is a Virtual Live Class session. You can launch the virtual workspace room below.
                    </div>
                  )}
                  
                  {selectedItem.url && !selectedItem.url.includes('meet.google.com') && !selectedItem.url.includes('zoom.us') && !selectedItem.url.includes('teams.live.com') ? (
                    <div className="video-wrapper mb-3 border">
                      <video 
                        src={getWorkingUrl(selectedItem.url)} 
                        controls 
                        preload="auto"
                        poster="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80"
                      />
                    </div>
                  ) : (() => {
                    const zoomInfo = parseZoomUrl(selectedItem.url);
                    if (zoomInfo) {
                      const embedUrl = `https://zoom.us/wc/${zoomInfo.meetingId}/join?pwd=${zoomInfo.password}`;
                      return (
                        <div className="border rounded shadow-sm overflow-hidden mb-3 bg-light" style={{ height: '600px', position: 'relative' }}>
                          <iframe 
                            src={embedUrl} 
                            allow="microphone; camera; display-capture; fullscreen" 
                            style={{ width: '100%', height: '100%', border: 'none' }}
                            title="Zoom Live Meeting"
                          />
                        </div>
                      );
                    }
                    return (
                      <div className="text-center p-5 border rounded bg-white shadow-sm my-3">
                        <i className="bi bi-camera-video-fill text-primary display-3 mb-3 d-block"></i>
                        <h6 className="fw-bold text-dark fs-5">Live Class External Session</h6>
                        <p className="small text-secondary mb-4">Google Meet / Teams / External URL. The meeting will launch in a new tab. Please keep this portal tab open in the background to verify attendance check-in!</p>
                        <a 
                          href={selectedItem.url || 'https://meet.google.com'} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="btn btn-primary rounded-pill px-5 py-2.5 fw-bold text-white shadow-sm"
                        >
                          Join Meeting on Provider ↗
                        </a>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* B. PPT & CHEAT SHEETS READERS */}
          {selectedItem.topicType === 'material' && (
            <div className="d-flex flex-column gap-3 mb-4">
              <div className="bg-white p-4 rounded-4 border-0 shadow-sm" style={{ minHeight: '350px', boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
                <div className="cheat-sheet-content" style={{ fontSize: '1.05rem', lineHeight: '1.7', color: 'var(--text-primary)' }}>
                  {selectedItem.content ? (
                    <div dangerouslySetInnerHTML={{ __html: formatCheatSheetContent(selectedItem.content) }} />
                  ) : selectedItem.url ? (
                    <div className="text-center py-4">
                      <p className="text-muted">This cheat sheet is uploaded as a file.</p>
                      <a href={`${API_URL}${selectedItem.url}`} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm fw-bold">
                        <i className="bi bi-download me-1.5"></i> Download Attachment
                      </a>
                    </div>
                  ) : (
                    <p className="text-muted italic">No content available for this cheat sheet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {selectedItem.type === 'practice' && (
            <div className="bg-white p-3 rounded mb-3 border shadow-sm">
              <h6 className="fw-bold text-dark mb-2"><i className="bi bi-book me-2"></i>Study Outline & Guide</h6>
              <div className="doc-scroll-area">
                <p className="fw-semibold text-secondary mb-3">{lessonDetails.description}</p>
                {lessonDetails.readings.map((reading, rIdx) => (
                  <div key={rIdx} className="mb-3">
                    <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '0.85rem' }}>{reading.section}</h6>
                    <p className="text-secondary small">{reading.text}</p>
                  </div>
                ))}
                <div className="mb-2">
                  <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '0.85rem' }}>Code Implementation Example</h6>
                  <div className="code-box position-relative">
                    <button 
                      className="btn btn-dark btn-sm position-absolute top-0 end-0 m-1 py-0.5 px-2"
                      style={{ fontSize: '0.65rem' }}
                      onClick={() => {
                        navigator.clipboard.writeText(lessonDetails.code);
                        showAlert('Code copied to clipboard!', 'success');
                      }}
                    >
                      <i className="bi bi-clipboard me-1"></i>Copy
                    </button>
                    <pre className="mb-0"><code>{lessonDetails.code}</code></pre>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* C. HANDS-ON PROJECTS */}
          {selectedItem.type === 'project' && (
            <div className="bg-white p-3 rounded mb-3 border shadow-sm">
              <h6 className="fw-bold text-dark mb-2"><i className="bi bi-briefcase me-2"></i>Project Workspace</h6>
              <div className="doc-scroll-area">
                <p className="fw-semibold text-secondary mb-2">{lessonDetails.description}</p>
                
                <div className="card p-2.5 mb-3 border bg-light">
                  <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '0.82rem' }}>Task Checklist:</h6>
                  <ul className="small text-secondary ps-3 mb-0">
                    <li>Download starter reference code slides from resources tab.</li>
                    <li>Build your code and compress to zip format.</li>
                    <li>Submit below for review and rank updates.</li>
                  </ul>
                </div>

                {!projectSubmitted ? (
                  <form onSubmit={handleProjectSubmit}>
                    <div className="project-dropzone mb-3" onClick={() => document.getElementById('player-project-file').click()}>
                      <i className="bi bi-cloud-arrow-up text-primary fs-2"></i>
                      <h6 className="fw-bold text-dark mt-2 mb-1" style={{ fontSize: '0.85rem' }}>Drag starter code zip here</h6>
                      <p className="text-muted small mb-3">Supporting files: .zip, .rar, .tar.gz (Max 25MB)</p>
                      <input type="file" id="player-project-file" className="d-none" required onChange={handleProjectSubmit} />
                      <button 
                        type="button" 
                        className="btn btn-sm btn-dark fw-bold px-4"
                        disabled={isSubmittingProject}
                      >
                        Choose File
                      </button>
                    </div>

                    {isSubmittingProject && (
                      <div className="text-center">
                        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
                        <div className="small text-muted">Uploading and checking structure...</div>
                      </div>
                    )}
                  </form>
                ) : (
                  <div className="alert alert-success text-center py-3 mb-0 border">
                    <i className="bi bi-check-circle-fill text-success fs-3"></i>
                    <h6 className="fw-bold text-dark mt-2 mb-1">Project Submitted Successfully!</h6>
                    <p className="small text-secondary mb-0">Our instructors are evaluating your submission. Your completion check has been registered.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* D. QUIZ ASSESSMENTS INLINE SIMULATOR */}
          {selectedItem.topicType === 'assessment' && (
            <div className="p-4 rounded mb-3 border shadow-sm mx-auto" style={{ maxWidth: '900px', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
              <h6 className="fw-bold mb-3" style={{ color: 'var(--text-primary)' }}><i className="bi bi-clipboard-check me-2"></i>Assessment Quiz Simulator</h6>
              
              {!activeQuiz ? (
                <div className="p-4 rounded border" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}>
                  <div className="row g-4 align-items-center">
                    {/* Left Column: Start Simulator Action */}
                    <div className="col-lg-6 border-end border-secondary border-opacity-15 pe-lg-4 text-center">
                      <div className="rounded-circle p-3 d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '60px', height: '60px', backgroundColor: 'rgba(234, 179, 8, 0.15)', color: '#eab308' }}>
                        <i className="bi bi-question-diamond-fill fs-3"></i>
                      </div>
                      <h5 className="fw-bold mb-1" style={{ color: 'var(--text-primary)' }}>{selectedItem.title}</h5>
                      <span className="badge mb-3 px-2.5 py-1 rounded-pill fw-semibold" style={{ fontSize: '10px', backgroundColor: 'rgba(234, 179, 8, 0.15)', color: '#eab308', border: '1px solid rgba(234, 179, 8, 0.45)' }}>MCQ ASSESSMENT CHECKPOINT</span>
                      
                      <div className="d-flex justify-content-center gap-4 mb-4">
                        <div className="text-center">
                          <span className="small text-muted d-block" style={{ fontSize: '11px' }}>Questions</span>
                          <span className="fw-bold fs-6" style={{ color: 'var(--text-primary)' }}>{selectedItem.questions} MCQs</span>
                        </div>
                        <div className="border-start" style={{ height: '35px', borderColor: 'var(--card-border)' }}></div>
                        <div className="text-center">
                          <span className="small text-muted d-block" style={{ fontSize: '11px' }}>Time Limit</span>
                          <span className="fw-bold fs-6" style={{ color: 'var(--text-primary)' }}>{selectedItem.duration} Mins</span>
                        </div>
                      </div>

                      <button 
                        className="btn btn-sm w-100 py-2.5 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                        style={{ backgroundColor: '#eab308', borderColor: '#eab308', color: '#000000', fontWeight: '700' }}
                        onClick={() => startQuiz(selectedItem)}
                      >
                        Start Assessment Simulator <i className="bi bi-arrow-right-circle fs-6"></i>
                      </button>
                    </div>

                    {/* Right Column: Simulator Guidelines */}
                    <div className="col-lg-6 ps-lg-4">
                      <h6 className="fw-bold mb-3 d-flex align-items-center gap-1.5" style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                        <i className="bi bi-shield-exclamation text-warning"></i> Simulator Guidelines & Rules
                      </h6>
                      <ul className="list-unstyled mb-0 d-flex flex-column gap-3 small text-secondary">
                        <li className="d-flex align-items-start gap-2.5">
                          <div className="rounded p-1 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <i className="bi bi-clock-history text-secondary fs-6"></i>
                          </div>
                          <div>
                            <strong className="d-block" style={{ color: 'var(--text-primary)' }}>Automatic Submission</strong>
                            If the timer runs out, your active selections will be submitted automatically.
                          </div>
                        </li>
                        <li className="d-flex align-items-start gap-2.5">
                          <div className="rounded p-1 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <i className="bi bi-check2-circle text-success fs-6"></i>
                          </div>
                          <div>
                            <strong className="d-block" style={{ color: 'var(--text-primary)' }}>Passing Score</strong>
                            Aim for at least 70% correct answers to pass the module checkpoint.
                          </div>
                        </li>
                        <li className="d-flex align-items-start gap-2.5">
                          <div className="rounded p-1 border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <i className="bi bi-arrow-repeat text-info fs-6"></i>
                          </div>
                          <div>
                            <strong className="d-block" style={{ color: 'var(--text-primary)' }}>Retake Policy</strong>
                            You can retake this simulator as many times as needed to master the concepts.
                          </div>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  {!quizCompleted ? (
                    <div>
                      {loadingQuiz ? (
                        <div className="d-flex justify-content-center align-items-center py-4">
                          <div className="spinner-border text-primary text-sm" role="status"></div>
                        </div>
                      ) : quizQuestions.length === 0 ? (
                        <div className="text-center py-3">
                          <p className="text-muted small mb-2">No configured questions found for this quiz in the database.</p>
                          <button className="btn btn-sm btn-outline-dark" onClick={() => setActiveQuiz(null)}>Cancel</button>
                        </div>
                      ) : (
                        <div>
                          {/* Top bar with progress and timer */}
                          <div className="d-flex justify-content-between align-items-center mb-3 p-2.5 rounded border" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <span className="small fw-semibold text-secondary">
                              Question {currentQuizQuestionIdx + 1} of {quizQuestions.length}
                            </span>
                            <div className={`d-flex align-items-center gap-1.5 fw-bold small ${quizTimeLeft < 60 ? 'text-danger text-blink' : ''}`} style={{ color: quizTimeLeft < 60 ? undefined : 'var(--text-primary)' }}>
                              <i className="bi bi-stopwatch-fill fs-6"></i>
                              <span>{formatTime(quizTimeLeft)}</span>
                            </div>
                          </div>

                          {/* Render the single current question */}
                          {(() => {
                            const q = quizQuestions[currentQuizQuestionIdx];
                            const opts = Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                            const isChecked = !!quizCheckedQuestions[currentQuizQuestionIdx];
                            const selectedOpt = quizAnswers[currentQuizQuestionIdx];
                            
                            return (
                              <div className="card border p-3.5 mb-3 shadow-none" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                                <h6 className="fw-bold mb-3" style={{ color: 'var(--text-primary)' }}>Q{currentQuizQuestionIdx + 1}. {q.question}</h6>
                                <div className="d-flex flex-column gap-2 mb-3">
                                  {opts.map((opt, optIdx) => {
                                    const isCorrect = q.correct_option === optIdx;
                                    const isSelected = selectedOpt === optIdx;
                                    
                                    let optStyle = {
                                      backgroundColor: 'var(--bg-color)',
                                      borderColor: 'var(--card-border)',
                                      color: 'var(--text-primary)'
                                    };
                                    let icon = <i className="bi bi-circle text-muted me-2"></i>;
                                    
                                    if (isChecked) {
                                      if (isCorrect) {
                                        optStyle = {
                                          backgroundColor: 'rgba(34, 197, 94, 0.15)',
                                          borderColor: '#22c55e',
                                          color: '#22c55e',
                                          fontWeight: 'bold'
                                        };
                                        icon = <i className="bi bi-check-circle-fill text-success me-2"></i>;
                                      } else if (isSelected) {
                                        optStyle = {
                                          backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                          borderColor: '#ef4444',
                                          color: '#ef4444',
                                          fontWeight: 'bold'
                                        };
                                        icon = <i className="bi bi-x-circle-fill text-danger me-2"></i>;
                                      } else {
                                        optStyle = {
                                          backgroundColor: 'var(--bg-color)',
                                          borderColor: 'var(--card-border)',
                                          color: 'var(--text-muted)',
                                          opacity: 0.6
                                        };
                                      }
                                    } else if (isSelected) {
                                      optStyle = {
                                        backgroundColor: 'rgba(234, 179, 8, 0.12)',
                                        borderColor: '#eab308',
                                        color: '#eab308',
                                        fontWeight: 'bold'
                                      };
                                      icon = <i className="bi bi-record-circle-fill text-warning me-2"></i>;
                                    }
                                    
                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        className="btn btn-sm text-start py-2.5 px-3 border transition-all"
                                        style={optStyle}
                                        disabled={isChecked}
                                        onClick={() => {
                                          setQuizAnswers(prev => ({
                                            ...prev,
                                            [currentQuizQuestionIdx]: optIdx
                                          }));
                                        }}
                                      >
                                        {icon}
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Explanation below options */}
                                {isChecked && q.explanation && (
                                  <div className="p-3 rounded border-start border-3 border-info small mb-3 text-start" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                                    <strong className="text-info d-block mb-1"><i className="bi bi-info-circle-fill me-1"></i>Explanation:</strong>
                                    {q.explanation}
                                  </div>
                                )}

                                {/* Action Buttons */}
                                <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top" style={{ borderColor: 'var(--card-border)' }}>
                                  <div>
                                    {!isChecked ? (
                                      <button
                                        type="button"
                                        className="btn btn-sm fw-bold px-4"
                                        style={{ backgroundColor: '#eab308', borderColor: '#eab308', color: '#000000', fontWeight: '700' }}
                                        disabled={selectedOpt === undefined}
                                        onClick={() => {
                                          setQuizCheckedQuestions(prev => ({
                                            ...prev,
                                            [currentQuizQuestionIdx]: true
                                          }));
                                        }}
                                      >
                                        Check Answer
                                      </button>
                                    ) : (
                                      <span className="small text-muted fw-semibold">
                                        {selectedOpt === q.correct_option ? (
                                          <span className="text-success"><i className="bi bi-check-lg me-1"></i>Correct!</span>
                                        ) : (
                                          <span className="text-danger"><i className="bi bi-x-lg me-1"></i>Incorrect</span>
                                        )}
                                      </span>
                                    )}
                                  </div>

                                  <div className="d-flex gap-2">
                                    {currentQuizQuestionIdx > 0 && (
                                      <button
                                        type="button"
                                        className="btn btn-outline-secondary btn-sm fw-bold"
                                        onClick={() => setCurrentQuizQuestionIdx(prev => prev - 1)}
                                      >
                                        Previous
                                      </button>
                                    )}
                                    
                                    {currentQuizQuestionIdx < quizQuestions.length - 1 ? (
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-sm fw-bold"
                                        disabled={!isChecked}
                                        onClick={() => setCurrentQuizQuestionIdx(prev => prev + 1)}
                                      >
                                        Next Question <i className="bi bi-arrow-right ms-1"></i>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="btn btn-success btn-sm fw-bold px-4"
                                        disabled={!isChecked}
                                        onClick={submitQuiz}
                                      >
                                        Submit Test <i className="bi bi-check2-circle ms-1"></i>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <i className="bi bi-check-circle-fill text-success display-6 mb-2 d-block"></i>
                      <h6 className="fw-bold" style={{ color: 'var(--text-primary)' }}>Test Completed!</h6>
                      <div className="row g-2 justify-content-center my-3" style={{ maxWidth: '300px', margin: '0 auto' }}>
                        <div className="col-6">
                          <div className="p-2 border rounded" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <div className="text-muted small" style={{ fontSize: '0.65rem' }}>Your Score</div>
                            <div className="fw-bold text-success" style={{ fontSize: '1.1rem' }}>{quizScore}%</div>
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="p-2 border rounded" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <div className="text-muted small" style={{ fontSize: '0.65rem' }}>New Leaderboard</div>
                            <div className="fw-bold" style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>#{userRank}</div>
                          </div>
                        </div>
                      </div>

                      <div className="text-start mt-4 border-top pt-4" style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '6px', borderColor: 'var(--card-border)' }}>
                        <h6 className="fw-bold mb-3" style={{ color: 'var(--text-primary)' }}>Answer Key & Explanations Review:</h6>
                        {quizQuestions.map((q, idx) => {
                          const isCorrect = quizAnswers[idx] === q.correct_option;
                          const opts = Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                          return (
                            <div key={idx} className={`p-3 rounded border mb-2.5 ${isCorrect ? 'bg-success bg-opacity-10 border-success' : 'bg-danger bg-opacity-10 border-danger'}`}>
                              <h6 className="fw-bold small mb-1.5" style={{ color: 'var(--text-primary)' }}>Q{idx + 1}. {q.question}</h6>
                              <div className="small text-secondary mb-2">
                                Your answer: <strong className={isCorrect ? 'text-success' : 'text-danger'}>{opts[quizAnswers[idx]] || 'Unanswered'}</strong>
                                {!isCorrect && (
                                  <div className="mt-1">Correct answer: <strong className="text-success">{opts[q.correct_option]}</strong></div>
                                )}
                              </div>
                              {q.explanation && (
                                <div className="p-2.5 rounded border-start border-3 border-info small text-secondary mt-1" style={{ backgroundColor: 'var(--bg-card)' }}>
                                  <strong className="text-info"><i className="bi bi-info-circle-fill me-1"></i>Explanation:</strong> {q.explanation}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <button className="btn btn-dark btn-sm px-4 mt-3" onClick={() => setActiveQuiz(null)}>
                        Finish Simulator
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* E. CODING PRACTICE PLAYGROUND */}
          {selectedItem.topicType === 'coding_practice' && (
            <div className="bg-white p-3 rounded mb-3 border shadow-sm" style={{ minHeight: '600px' }}>

              {loadingCodingQuestions ? (
                <div className="d-flex justify-content-center align-items-center py-5">
                  <div className="spinner-border text-success" role="status">
                    <span className="visually-hidden">Loading questions...</span>
                  </div>
                </div>
              ) : codingQuestions.length === 0 ? (
                <div className="alert alert-warning text-center">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  No questions configured for this coding practice yet.
                </div>
              ) : (
                <div className="d-flex flex-column h-100">
                  {!selectedCodingQuestion ? (
                    /* NextWave-Style Row-by-Row Questions List */
                    <div className="d-flex flex-column gap-3 py-2">
                      {codingQuestions.map((q, idx) => {
                        const parsedCases = q.test_cases ? (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases) : [];
                        const totalCases = Array.isArray(parsedCases) && parsedCases.length > 0 ? parsedCases.length : 5;
                        const output = runOutputs[q.id];
                        const isPracticeCompleted = completedCodingPracticeIds.includes(selectedItem.id) || completedVirtualIds.includes(selectedItem.id);
                        
                        let passedCount = 0;
                        let isSolved = false;
                        if (output) {
                          if (output.testResults && output.testResults.length > 0) {
                            passedCount = output.testResults.filter(r => r.success).length;
                            isSolved = output.success || (passedCount === output.testResults.length);
                          } else if (output.success) {
                            passedCount = totalCases;
                            isSolved = true;
                          }
                        } else if (isPracticeCompleted) {
                          passedCount = totalCases;
                          isSolved = true;
                        }

                        const maxPoints = q.points || (idx === 1 ? 20 : 10);
                        const score = isSolved ? maxPoints : (output && output.testResults && output.testResults.length > 0 ? Math.round((passedCount / totalCases) * maxPoints) : 0);
                        
                        const attemptNumerator = output || isPracticeCompleted ? passedCount : '-';
                        const attemptDenominator = output || isPracticeCompleted ? totalCases : '-';
                        const attemptBadgeText = output || isPracticeCompleted ? `${passedCount}/${totalCases}` : '-/-';

                        const scoreNumerator = output || isPracticeCompleted ? score : '-';
                        const scoreDenominator = output || isPracticeCompleted ? maxPoints : '-';
                        const scoreBadgeText = output || isPracticeCompleted ? `${score}/${maxPoints}` : '-/-';

                        const difficulty = q.difficulty ? (q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1)) : (idx === 0 ? '-' : 'Easy');

                        return (
                          <div
                            key={q.id || idx}
                            className="card border rounded-3 p-3.5 cursor-pointer"
                            style={{
                              cursor: 'pointer',
                              transition: 'all 0.25s ease',
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--card-border)',
                              boxShadow: '0 4px 16px var(--shadow-color)'
                            }}
                            onClick={() => {
                              setActiveQuestionIdx(idx);
                              setSelectedCodingQuestion(q);
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = 'var(--primary-color)';
                              e.currentTarget.style.boxShadow = '0 8px 24px rgba(250, 204, 21, 0.2)';
                              e.currentTarget.style.transform = 'translateY(-2px)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = 'var(--card-border)';
                              e.currentTarget.style.boxShadow = '0 4px 16px var(--shadow-color)';
                              e.currentTarget.style.transform = 'translateY(0)';
                            }}
                          >
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                              {/* Title */}
                              <div style={{ flex: '1 1 200px', minWidth: '180px' }}>
                                <span className="fw-bold text-dark fs-6 d-block">
                                  {q.title}
                                </span>
                              </div>

                              {/* Difficulty */}
                              <div style={{ width: '80px', textAlign: 'center' }}>
                                <span className="fw-semibold" style={{ color: difficulty === 'Easy' ? '#10b981' : difficulty === 'Medium' ? '#f59e0b' : difficulty === 'Hard' ? '#ef4444' : '#64748b', fontSize: '0.9rem' }}>
                                  {difficulty}
                                </span>
                              </div>

                              {/* Latest Attempt */}
                              <div className="d-flex flex-column align-items-center" style={{ minWidth: '130px' }}>
                                <div className="d-flex align-items-baseline">
                                  <span className="fw-bold text-dark fs-5">{attemptNumerator}</span>
                                  {attemptDenominator !== '-' && <sup className="text-secondary fw-semibold ms-0.5" style={{ fontSize: '0.72rem' }}>/{attemptDenominator}</sup>}
                                </div>
                                <div style={{ width: '54px', height: '2.5px', background: '#7c3aed', borderRadius: '2px', margin: '2px 0 4px 0' }}></div>
                                <span className="badge rounded-1 px-2 py-0.5" style={{ background: 'var(--bg-color)', color: 'var(--text-secondary)', border: '1px solid var(--card-border)', fontSize: '0.72rem', fontWeight: '500' }}>
                                  Latest Attempt : {attemptBadgeText}
                                </span>
                              </div>

                              {/* Latest Score */}
                              <div className="d-flex flex-column align-items-center" style={{ minWidth: '130px' }}>
                                <div className="d-flex align-items-baseline">
                                  <span className="fw-bold text-dark fs-5">{scoreNumerator}</span>
                                  {scoreDenominator !== '-' && <sup className="text-secondary fw-semibold ms-0.5" style={{ fontSize: '0.72rem' }}>/{scoreDenominator}</sup>}
                                </div>
                                <div style={{ width: '54px', height: '2.5px', background: '#7c3aed', borderRadius: '2px', margin: '2px 0 4px 0' }}></div>
                                <span className="badge rounded-1 px-2 py-0.5" style={{ background: 'var(--bg-color)', color: 'var(--text-secondary)', border: '1px solid var(--card-border)', fontSize: '0.72rem', fontWeight: '500' }}>
                                  Latest Score : {scoreBadgeText}
                                </span>
                              </div>

                              {/* Status */}
                              <div className="d-flex align-items-center gap-1.5" style={{ minWidth: '100px', justifyContent: 'center' }}>
                                <span style={{ fontSize: '10px', color: isSolved ? '#10b981' : '#94a3b8' }}>●</span>
                                <span className="fw-bold font-monospace" style={{ fontSize: '0.78rem', color: isSolved ? '#334155' : '#64748b', letterSpacing: '0.5px' }}>
                                  {isSolved ? 'SOLVED' : 'UNSOLVED'}
                                </span>
                              </div>

                              {/* Arrow Action */}
                              <div className="d-flex align-items-center justify-content-end" style={{ width: '40px' }}>
                                <div 
                                  className="d-flex align-items-center justify-content-center rounded-circle"
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    border: '1.5px solid #7c3aed',
                                    color: '#7c3aed',
                                    background: 'transparent',
                                    transition: 'all 0.2s ease'
                                  }}
                                >
                                  <i className="bi bi-arrow-right fw-bold" style={{ fontSize: '1rem' }}></i>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Active Question Workspace */
                    <div className="d-flex flex-column h-100">
                      {/* Top Bar inside Workspace */}
                      <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-dark d-flex align-items-center gap-2 px-3 py-1.5 fw-semibold rounded-2 shadow-2xs"
                          onClick={() => setSelectedCodingQuestion(null)}
                        >
                          <i className="bi bi-arrow-left"></i> All Questions
                        </button>
                      </div>

                      {(() => {
                        const q = codingQuestions[activeQuestionIdx] || selectedCodingQuestion;
                        if (!q) return null;
                        const codes = studentCodes[q.id] || { html: '', css: '', js: '', python: '', java: '' };
                        const output = runOutputs[q.id] || { stdout: '', success: null, testResults: [] };
                        const langLower = (selectedItem.language || '').toLowerCase();
                        const isJsLang = langLower === 'javascript' || langLower === 'js';
                        const isJavaLang = langLower === 'java';
                        const isPythonLang = langLower === 'python';

                    return (
                      <div className="row g-4" style={{ minHeight: '740px' }}>
                        {/* Left Pane: Full-Height Problem Description */}
                        <div className="col-lg-6 col-12 d-flex flex-column">
                          <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 h-100 d-flex flex-column problem-description-card" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                            <div className="card-header bg-dark text-white py-2.5 px-3 rounded-top-3 d-flex justify-content-between align-items-center">
                              <span className="fw-bold small d-flex align-items-center">
                                <i className="bi bi-file-earmark-text me-2 text-info"></i>Problem Description
                              </span>
                              <span className="badge bg-success fw-bold px-2.5 py-1">
                                Question {activeQuestionIdx + 1}
                              </span>
                            </div>
                            <div className="card-body p-3 overflow-auto flex-grow-1 problem-description-body" style={{ maxHeight: '680px', color: 'var(--text-primary)' }}>
                              <h5 className="fw-bold mb-3 text-dark">{q.title}</h5>
                              <div className="text-secondary small mb-0 problem-desc-html" style={{ lineHeight: '1.6', fontSize: '0.86rem', color: 'inherit' }} dangerouslySetInnerHTML={{ __html: q.description }} />

                              {/* Target Design Reference Mockup Image */}
                              {q.reference_image && (
                                <div className="mt-3 p-3 rounded-3 border bg-light shadow-xs" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}>
                                  <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="fw-bold small text-dark d-flex align-items-center">
                                      <i className="bi bi-image-fill text-primary me-1.5 fs-6"></i>Target Design Mockup
                                    </span>
                                    <span className="badge bg-primary-subtle text-primary fw-bold" style={{ fontSize: '9px' }}>Reference Design</span>
                                  </div>
                                  <div className="text-center overflow-hidden rounded border p-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)' }}>
                                    <a href={q.reference_image} target="_blank" rel="noreferrer" title="Click to view full resolution mockup in new tab">
                                      <img 
                                        src={q.reference_image} 
                                        alt="Target Design Reference" 
                                        className="img-fluid rounded shadow-sm"
                                        style={{ maxHeight: '350px', objectFit: 'contain' }}
                                      />
                                    </a>
                                    <div className="mt-1.5 text-secondary font-monospace" style={{ fontSize: '10px' }}>
                                      <i className="bi bi-zoom-in me-1"></i>Click image to view full resolution
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Input/Output Formats & Constraints */}
                              {q.input_format && (
                                <div className="mt-4">
                                  <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Input Format:</strong>
                                  <div className="p-2 rounded border small font-monospace problem-example-box" style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                                    {q.input_format}
                                  </div>
                                </div>
                              )}
                              {q.output_format && (
                                <div className="mt-3">
                                  <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Output Format:</strong>
                                  <div className="p-2 rounded border small font-monospace problem-example-box" style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                                    {q.output_format}
                                  </div>
                                </div>
                              )}
                              {q.constraints && (
                                <div className="mt-3">
                                  <strong className="text-dark small d-block mb-1 font-monospace" style={{ fontSize: '0.76rem' }}>Constraints:</strong>
                                  <div className="p-2 rounded border small font-monospace problem-example-box" style={{ fontSize: '0.78rem', backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                                    {q.constraints}
                                  </div>
                                </div>
                              )}

                              {/* Example Cases */}
                              {(() => {
                                const parsedExamples = typeof q.examples === 'string' ? JSON.parse(q.examples) : (q.examples || []);
                                if (parsedExamples.length === 0) return null;
                                return (
                                  <div className="mt-4 border-top pt-3" style={{ borderColor: 'var(--card-border)' }}>
                                    <strong className="text-dark small d-block mb-2.5 font-monospace" style={{ fontSize: '0.8rem' }}>Example Cases:</strong>
                                    <div className="d-flex flex-column gap-3">
                                      {parsedExamples.map((ex, exIdx) => (
                                        <div key={exIdx} className="p-3 rounded border small problem-example-box" style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)', color: 'var(--text-secondary)' }}>
                                          <div className="mb-2">
                                            <span className="fw-bold text-dark font-monospace" style={{ fontSize: '0.74rem' }}>Example {exIdx + 1}:</span>
                                          </div>
                                          <div className="font-monospace text-dark" style={{ fontSize: '0.74rem', lineHeight: '1.6' }}>
                                            <div className="mb-2">
                                              <strong className="d-block text-secondary small mb-1">Input:</strong>
                                              <pre className="m-0 p-2 rounded border font-monospace problem-example-pre" style={{ whiteSpace: 'pre-wrap', fontSize: '0.76rem', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', color: 'var(--text-primary)' }}>{ex.input || '(empty)'}</pre>
                                            </div>
                                            <div className="mb-2">
                                              <strong className="d-block text-secondary small mb-1">Output:</strong>
                                              <pre className="m-0 p-2 rounded border font-monospace problem-example-pre" style={{ whiteSpace: 'pre-wrap', fontSize: '0.76rem', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', color: 'var(--text-primary)' }}>{ex.output}</pre>
                                            </div>
                                            {ex.explanation && (
                                              <div className="mt-2 text-secondary">
                                                <strong>Explanation:</strong> <span style={{ whiteSpace: 'pre-wrap' }}>{ex.explanation}</span>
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

                        {/* Right Pane: Code Editor & Test Cases Console */}
                        <div className="col-lg-6 col-12 d-flex flex-column gap-3">
                          {/* Code Editor */}
                          <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 overflow-hidden d-flex flex-column" style={{ height: langLower === 'web' ? '820px' : '420px' }}>
                            {langLower === 'web' ? (
                              <div className="d-flex flex-column h-100 flex-grow-1">
                                {/* Web IDE Tabs */}
                                <div className="bg-dark text-light py-1.5 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="btn-group btn-group-sm">
                                      {['html', 'css', 'js'].map(lang => (
                                        <button
                                          key={lang}
                                          className={`btn btn-sm ${subtopicActiveTab === lang ? 'btn-secondary fw-bold text-white' : 'btn-dark text-white text-opacity-50'}`}
                                          onClick={() => setSubtopicActiveTab(lang)}
                                        >
                                          {lang.toUpperCase()}
                                        </button>
                                      ))}
                                    </div>
                                    <span className="small text-white text-opacity-50 font-monospace ms-2" style={{ fontSize: '0.7rem' }}>
                                      {subtopicActiveTab === 'html' ? 'index.html' : subtopicActiveTab === 'css' ? 'style.css' : 'script.js'}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex-grow-1" style={{ height: '380px' }}>
                                  <Editor
                                    height="100%"
                                    language={subtopicActiveTab === 'js' ? 'javascript' : subtopicActiveTab}
                                    theme={editorTheme}
                                    value={codes[subtopicActiveTab] || ''}
                                    onChange={(val) => {
                                      setStudentCodes(prev => ({
                                        ...prev,
                                        [q.id]: {
                                          ...codes,
                                          [subtopicActiveTab]: val || ''
                                        }
                                      }));
                                    }}
                                    options={{
                                      minimap: { enabled: false },
                                      fontSize: 14,
                                      automaticLayout: true,
                                      wordWrap: 'on',
                                      scrollBeyondLastLine: false,
                                      padding: { top: 10 }
                                    }}
                                  />
                                </div>

                                {/* IFrame Preview */}
                                <div className="p-2 bg-light border-bottom d-flex align-items-center justify-content-between">
                                  <span className="small fw-bold text-secondary d-flex align-items-center" style={{ fontSize: '0.76rem' }}>
                                    <i className="bi bi-eye me-1.5 text-primary"></i>Live Render Preview
                                  </span>
                                  <button 
                                    type="button"
                                    className="btn btn-sm btn-link text-decoration-none text-muted p-0"
                                    onClick={() => setIsFullscreenResponsiveModal(true)}
                                    title="Fullscreen Preview"
                                  >
                                    <i className="bi bi-arrows-angle-expand fs-6"></i>
                                  </button>
                                </div>
                                <div className="bg-white overflow-hidden shadow-inner flex-grow-1" style={{ height: '380px' }}>
                                  <iframe
                                    srcDoc={getIframeSrcDoc(q.id)}
                                    title="Web Preview"
                                    className="w-100 h-100 border-0"
                                    sandbox="allow-scripts"
                                  />
                                </div>

                                {/* Fullscreen Responsive Tester Overlay Modal */}
                                {isFullscreenResponsiveModal && (
                                  <div className="modal-backdrop-custom d-flex flex-column position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-75" style={{ zIndex: 9999, backdropFilter: 'blur(4px)' }}>
                                    <div className="bg-dark text-white p-3 d-flex justify-content-between align-items-center border-bottom border-secondary border-opacity-30">
                                      <div className="d-flex align-items-center gap-3">
                                        <h6 className="fw-bold mb-0 text-info d-flex align-items-center gap-2">
                                          <i className="bi bi-aspect-ratio-fill"></i> Responsive Viewport Tester
                                        </h6>
                                        <span className="badge bg-secondary font-monospace" style={{ fontSize: '11px' }}>
                                          {previewViewportDevice === 'mobile' ? 'Mobile Viewport (375px)' : previewViewportDevice === 'tablet' ? 'Tablet Viewport (768px)' : previewViewportDevice === 'laptop' ? 'Laptop Viewport (1024px)' : 'Full Viewport (100%)'}
                                        </span>
                                      </div>

                                      <div className="d-flex align-items-center gap-2">
                                        <div className="btn-group border border-secondary rounded overflow-hidden">
                                          <button 
                                            type="button"
                                            className={`btn btn-sm ${previewViewportDevice === 'mobile' ? 'btn-primary' : 'btn-dark text-white-50'}`}
                                            onClick={() => setPreviewViewportDevice('mobile')}
                                          >
                                            <i className="bi bi-phone me-1.5"></i>Mobile (375px)
                                          </button>
                                          <button 
                                            type="button"
                                            className={`btn btn-sm ${previewViewportDevice === 'tablet' ? 'btn-primary' : 'btn-dark text-white-50'}`}
                                            onClick={() => setPreviewViewportDevice('tablet')}
                                          >
                                            <i className="bi bi-tablet me-1.5"></i>Tablet (768px)
                                          </button>
                                          <button 
                                            type="button"
                                            className={`btn btn-sm ${previewViewportDevice === 'laptop' ? 'btn-primary' : 'btn-dark text-white-50'}`}
                                            onClick={() => setPreviewViewportDevice('laptop')}
                                          >
                                            <i className="bi bi-laptop me-1.5"></i>Laptop (1024px)
                                          </button>
                                          <button 
                                            type="button"
                                            className={`btn btn-sm ${previewViewportDevice === 'full' ? 'btn-primary' : 'btn-dark text-white-50'}`}
                                            onClick={() => setPreviewViewportDevice('full')}
                                          >
                                            <i className="bi bi-display me-1.5"></i>Full (100%)
                                          </button>
                                        </div>

                                        <button 
                                          type="button"
                                          className="btn btn-outline-light btn-sm ms-3"
                                          onClick={() => setIsFullscreenResponsiveModal(false)}
                                        >
                                          <i className="bi bi-x-lg me-1"></i> Close
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex-grow-1 p-4 d-flex justify-content-center align-items-center overflow-auto" style={{ backgroundColor: '#0f172a' }}>
                                      <div 
                                        className="h-100 bg-white shadow-2xl rounded overflow-hidden transition-all position-relative border border-secondary border-opacity-40"
                                        style={{
                                          width: previewViewportDevice === 'mobile' ? '375px' : previewViewportDevice === 'tablet' ? '768px' : previewViewportDevice === 'laptop' ? '1024px' : '100%',
                                          maxWidth: '100%'
                                        }}
                                      >
                                        <iframe
                                          srcDoc={getIframeSrcDoc(q.id)}
                                          title="Fullscreen Web Preview"
                                          className="w-100 h-100 border-0"
                                          sandbox="allow-scripts"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="d-flex flex-column h-100 flex-grow-1">
                                <div className="bg-dark text-light py-1.5 px-3 border-bottom border-secondary d-flex justify-content-between align-items-center">
                                  <span className="small font-monospace text-white text-opacity-80" style={{ fontSize: '0.74rem' }}>
                                    <i className={`bi ${isJsLang ? 'bi-filetype-js text-warning' : (isJavaLang ? 'bi-filetype-java text-danger' : 'bi-filetype-py text-warning')} me-1.5`}></i>
                                    {isJsLang ? 'solution.js' : (isJavaLang ? 'Main.java' : 'solution.py')}
                                  </span>
                                  <div className="d-flex align-items-center gap-2">
                                    {isPythonLang && isPyodideLoading && (
                                      <div className="d-flex align-items-center gap-1.5 me-1">
                                        <span className="spinner-border spinner-border-sm text-warning" role="status" style={{ width: '12px', height: '12px' }}></span>
                                        <span className="small text-warning" style={{ fontSize: '0.7rem' }}>Runtime Loading...</span>
                                      </div>
                                    )}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-success text-white fw-bold rounded-pill px-2.5 py-0.5 shadow-2xs d-inline-flex align-items-center gap-1 hover-shadow"
                                      style={{ fontSize: '0.74rem' }}
                                      onClick={handleRunCode}
                                      disabled={isRunningCode}
                                    >
                                      {isRunningCode ? (
                                        <><span className="spinner-border spinner-border-sm" role="status" style={{ width: '10px', height: '10px' }}></span> Running...</>
                                      ) : (
                                        <><i className="bi bi-play-fill fs-6"></i> Run Code</>
                                      )}
                                    </button>
                                  </div>
                                </div>

                                <div className="flex-grow-1" style={{ height: '360px' }}>
                                  <Editor
                                    height="100%"
                                    language={isJsLang ? 'javascript' : (isJavaLang ? 'java' : 'python')}
                                    theme={editorTheme}
                                    value={(isJsLang ? codes.js : (isJavaLang ? codes.java : codes.python)) || ''}
                                    onChange={(val) => {
                                      setStudentCodes(prev => ({
                                        ...prev,
                                        [q.id]: {
                                          ...codes,
                                          [isJsLang ? 'js' : (isJavaLang ? 'java' : 'python')]: val || ''
                                        }
                                      }));
                                    }}
                                    options={{
                                      minimap: { enabled: false },
                                      fontSize: 14,
                                      automaticLayout: true,
                                      wordWrap: 'on',
                                      scrollBeyondLastLine: false,
                                      padding: { top: 10 }
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Test Cases Console & Custom Test (HackerRank Layout) */}
                          <div className="card shadow-sm border border-secondary border-opacity-10 rounded-3 flex-grow-1 d-flex flex-column" style={{ minHeight: '280px', maxHeight: '340px' }}>
                            <div className="card-header bg-dark text-white p-0 rounded-top-3 border-bottom border-secondary border-opacity-20">
                              <div className="nav nav-tabs border-0" id="ide-left-tabs" role="tablist">
                                <button
                                  className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeIdeTab === 'testcases' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                                  onClick={() => setActiveIdeTab('testcases')}
                                  type="button"
                                >
                                  <i className="bi bi-shield-check me-1.5 text-warning"></i>Test Cases
                                </button>
                                <button
                                  className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeIdeTab === 'console' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                                  onClick={() => setActiveIdeTab('console')}
                                  type="button"
                                >
                                  <i className="bi bi-terminal me-1.5 text-info"></i>Console Output
                                </button>
                                <button
                                  className={`nav-link text-white border-0 py-2 px-3 fw-bold rounded-top-3 ${activeIdeTab === 'customtest' ? 'bg-secondary bg-opacity-20 text-info border-bottom border-2 border-info' : 'text-white text-opacity-50'}`}
                                  onClick={() => setActiveIdeTab('customtest')}
                                  type="button"
                                >
                                  <i className="bi bi-play-circle me-1.5 text-success"></i>Custom Test
                                </button>
                              </div>
                            </div>
                            
                            <div className="card-body p-3 flex-grow-1 overflow-auto d-flex flex-column" style={{ maxHeight: '280px' }}>
                              {activeIdeTab === 'testcases' && (
                                <div className="d-flex flex-column gap-2 flex-grow-1">
                                  {q.test_cases && (typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases).length > 0 ? (
                                    <>
                                      {output.testResults && output.testResults.length > 0 ? (
                                        <div className="d-flex flex-column gap-3">
                                          {output.testResults.map((tr, idx) => (
                                            <div key={idx} className="card border rounded-3 shadow-sm" style={{ borderColor: tr.success ? 'rgba(25, 135, 84, 0.2)' : 'rgba(220, 53, 69, 0.2)' }}>
                                              <div className={`card-header d-flex justify-content-between align-items-center py-2 px-3 rounded-top-3 ${tr.success ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                                                <span className="fw-bold small d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                                  <i className={`bi ${tr.success ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-2`}></i>
                                                  Test Case #{idx + 1}
                                                </span>
                                                <span className={`badge ${tr.success ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '0.7rem' }}>
                                                  {tr.success ? 'Passed' : 'Failed'}
                                                </span>
                                              </div>
                                              <div className="card-body p-3 bg-white rounded-bottom-3">
                                                <div className="d-flex flex-column gap-2.5">
                                                  <div>
                                                    <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Input (ip):</span>
                                                    <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.input}</pre>
                                                  </div>
                                                  <div className="row g-2">
                                                    <div className="col-md-6 col-12">
                                                      <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Expected Output (op):</span>
                                                      <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.expected}</pre>
                                                    </div>
                                                    <div className="col-md-6 col-12">
                                                      <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Actual Output:</span>
                                                      <pre className={`p-2 rounded border font-monospace mb-0 small ${tr.success ? 'bg-success bg-opacity-10 text-success border-success border-opacity-30' : 'bg-danger bg-opacity-10 text-danger border-danger border-opacity-30'}`} style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tr.actual}</pre>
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
                                            const cases = typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : q.test_cases;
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
                                                      <pre className="bg-light p-2 rounded border font-monospace text-dark mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>{tc.input}</pre>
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
                                            <span>Click <strong>Run Code</strong> to validate your logic against the test cases.</span>
                                          </div>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <div className="text-center py-5 my-auto text-muted border rounded bg-light bg-opacity-40">
                                      <i className="bi bi-shield-fill-check display-6 text-muted text-opacity-40 mb-2"></i>
                                      <p className="small mb-0">Web coding practice sandbox. Edit code and view live rendering below the editor.</p>
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {activeIdeTab === 'console' && (
                                <div className="d-flex flex-column flex-grow-1 font-monospace bg-dark text-white rounded-3 p-3 position-relative" style={{ minHeight: '200px', fontSize: '0.82rem' }}>
                                  <div className="position-absolute top-0 end-0 mt-2 me-2" style={{ zIndex: 5 }}>
                                    <button 
                                      type="button" 
                                      className="btn btn-sm btn-outline-secondary py-0.5 px-2 border-0 text-white text-opacity-50"
                                      onClick={() => {
                                        setRunOutputs(prev => ({
                                          ...prev,
                                          [q.id]: { ...output, stdout: '' }
                                        }));
                                      }}
                                    >
                                      Clear
                                    </button>
                                  </div>
                                  <div className="flex-grow-1 overflow-auto pe-2" style={{ maxHeight: '280px' }}>
                                    <pre className="mb-0 text-white" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                                      {selectedItem.language === 'python' && isPyodideLoading ? '> Initializing Python environment...\n' : ''}
                                      {selectedItem.language === 'python' && pyodideLoaded && !output.stdout ? '> Python environment ready. Write code and click Run.\n' : ''}
                                      {output.stdout ? `> ${output.stdout}` : ''}
                                    </pre>
                                  </div>
                                </div>
                              )}

                              {activeIdeTab === 'customtest' && (
                                <div className="d-flex flex-column gap-3 flex-grow-1">
                                  <div>
                                    <label htmlFor="custom-test-input" className="form-label fw-bold text-dark mb-1 small">
                                      Custom Input (ip)
                                    </label>
                                    <span className="text-secondary d-block mb-2 small" style={{ fontSize: '0.75rem' }}>
                                      {selectedItem.language === 'python'
                                        ? "Provide comma-separated arguments for your function, or a call expression. E.g., 5 or [1, 2], 3"
                                        : "Provide comma-separated arguments for your function. E.g., 5 or [1, 2], 3"}
                                    </span>
                                    <textarea
                                      id="custom-test-input"
                                      className="form-control font-monospace bg-light border-secondary border-opacity-20 text-dark p-2.5 small"
                                      rows="3"
                                      placeholder="e.g. 5"
                                      value={customInput}
                                      onChange={(e) => setCustomInput(e.target.value)}
                                      style={{ fontSize: '0.85rem', resize: 'none' }}
                                    />
                                  </div>

                                  <div className="d-flex justify-content-between align-items-center">
                                    <button
                                      type="button"
                                      className="btn btn-dark fw-bold d-flex align-items-center gap-2 px-3 py-1.5 small"
                                      onClick={runCustomInput}
                                      disabled={isRunningCustom}
                                    >
                                      {isRunningCustom ? (
                                        <>
                                          <span className="spinner-border spinner-border-sm" role="status"></span>
                                          Running Custom Test...
                                        </>
                                      ) : (
                                        <>
                                          <i className="bi bi-play-circle-fill text-success"></i>
                                          Run Custom Test
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {customOutputs[q.id] && (
                                    <div className="d-flex flex-column gap-3 mt-1 border-top pt-3">
                                      <div className={`card border rounded-3 shadow-sm ${customOutputs[q.id].success ? 'border-success border-opacity-20' : 'border-danger border-opacity-20'}`}>
                                        <div className={`card-header d-flex justify-content-between align-items-center py-2 px-3 rounded-top-3 ${customOutputs[q.id].success ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`}>
                                          <span className="fw-bold small d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                            <i className={`bi ${customOutputs[q.id].success ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-2`}></i>
                                            Execution Result
                                          </span>
                                          <span className={`badge ${customOutputs[q.id].success ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '0.7rem' }}>
                                            {customOutputs[q.id].success ? 'Success' : 'Error'}
                                          </span>
                                        </div>
                                        <div className="card-body p-3 bg-white rounded-bottom-3">
                                          <div className="d-flex flex-column gap-2.5">
                                            {customOutputs[q.id].actual !== undefined && customOutputs[q.id].actual !== null && (
                                              <div>
                                                <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Return Value (op):</span>
                                                <pre className={`p-2 rounded border font-monospace mb-0 small ${customOutputs[q.id].success ? 'bg-success bg-opacity-10 text-success border-success border-opacity-30' : 'bg-danger bg-opacity-10 text-danger border-danger border-opacity-30'}`} style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
                                                  {customOutputs[q.id].actual}
                                                </pre>
                                              </div>
                                            )}

                                            {customOutputs[q.id].stdout && (
                                              <div>
                                                <span className="text-secondary small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Standard Output (Console):</span>
                                                <pre className="bg-dark text-white p-2.5 rounded border font-monospace mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>
                                                  {customOutputs[q.id].stdout}
                                                </pre>
                                              </div>
                                            )}

                                            {customOutputs[q.id].error && (
                                              <div>
                                                <span className="text-danger small d-block mb-1 font-monospace" style={{ fontSize: '0.72rem' }}>Traceback / Error:</span>
                                                <pre className="bg-danger bg-opacity-10 text-danger p-2.5 rounded border border-danger border-opacity-20 font-monospace mb-0 small" style={{ fontSize: '0.78rem', whiteSpace: 'pre-wrap' }}>
                                                  {customOutputs[q.id].error}
                                                </pre>
                                              </div>
                                            )}
                                          </div>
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
                            {/* Submit Practice Button */}
                            <button
                              type="button"
                              className="btn btn-success fw-bold px-4 py-2 d-flex align-items-center gap-2 shadow-sm"
                              onClick={handleSubmitPractice}
                            >
                              <i className="bi bi-send-fill"></i>Submit Practice
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Sub tabs: notepad & resources */}
        {selectedItem.topicType !== 'assessment' && (
          <>
            <div className="player-tabs mt-auto">
              <button 
                className={`player-tab-btn ${activePlayerTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActivePlayerTab('overview')}
              >
                Lesson Overview
              </button>
              <button 
                className={`player-tab-btn ${activePlayerTab === 'notes' ? 'active' : ''}`}
                onClick={() => setActivePlayerTab('notes')}
              >
                Notepad Notes
              </button>
              <button 
                className={`player-tab-btn ${activePlayerTab === 'resources' ? 'active' : ''}`}
                onClick={() => setActivePlayerTab('resources')}
              >
                Lesson Resources
              </button>
            </div>

            <div className="mt-3">
              {activePlayerTab === 'overview' && (
                <p className="small text-secondary mb-0">{lessonDetails.description}</p>
              )}
              {activePlayerTab === 'notes' && (
                <div>
                  <textarea
                    className="notes-textarea"
                    placeholder="Type your notes here..."
                    value={lessonNotes[selectedItem.id] !== undefined ? lessonNotes[selectedItem.id] : lessonDetails.notes}
                    onChange={(e) => {
                      setLessonNotes(prev => ({
                        ...prev,
                        [selectedItem.id]: e.target.value
                      }));
                    }}
                  />
                  <div className="text-end mt-1">
                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>Saved locally during session</span>
                  </div>
                </div>
              )}
              {activePlayerTab === 'resources' && (
                <div className="d-flex flex-column gap-3">
                  {/* PPT Slides Resource (from Google Slides / Sheets) */}
                  {selectedItem.ppt_link && (
                    <div className="d-flex flex-column gap-3">
                      <div className="d-flex align-items-center justify-content-between p-3 rounded border bg-white shadow-sm">
                        <div className="d-flex align-items-center gap-3">
                          <div className="p-2 bg-success bg-opacity-10 text-success rounded d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                            <i className="bi bi-file-earmark-slides-fill fs-5"></i>
                          </div>
                          <div>
                            <div className="fw-bold small text-dark">Class Presentation Slides (PPT)</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>Source: Google Sheets/Slides Reference</div>
                          </div>
                        </div>
                        <a 
                          href={selectedItem.ppt_link} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn btn-sm btn-outline-success fw-bold px-3 py-1.5 rounded-pill d-inline-flex align-items-center gap-1.5"
                        >
                          <i className="bi bi-box-arrow-up-right"></i>Open in New Tab
                        </a>
                      </div>

                      {/* Embedded Slides Iframe Preview */}
                      <div className="border rounded shadow-sm overflow-hidden bg-white" style={{ height: '580px' }}>
                        <iframe
                          src={getEmbedUrl(selectedItem.ppt_link)}
                          title="Class Presentation Slides Preview"
                          width="100%"
                          height="100%"
                          className="border-0"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}

                  {/* Standard Attachment File Resource */}
                  {selectedItem.url && selectedItem.type !== 'live' ? (
                    <div className="d-flex align-items-center justify-content-between p-3 rounded border bg-white shadow-sm">
                      <div className="d-flex align-items-center gap-3">
                        <div className="p-2 bg-primary bg-opacity-10 text-primary rounded d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                          <i className="bi bi-file-earmark-arrow-down-fill fs-5"></i>
                        </div>
                        <div>
                          <div className="fw-bold small text-dark">Lesson Resource Sheet</div>
                          <div className="text-muted" style={{ fontSize: '0.72rem' }}>Format: {selectedItem.type === 'video' ? 'MP4 Video' : selectedItem.type === 'project' ? 'ZIP Package' : 'PDF Study Sheet'}</div>
                        </div>
                      </div>
                      <a 
                        href={getWorkingUrl(selectedItem.url)} 
                        download 
                        target="_blank" 
                        rel="noreferrer"
                        className="btn btn-sm btn-outline-dark fw-bold px-3 py-1.5 rounded-pill d-inline-flex align-items-center gap-1.5"
                      >
                        <i className="bi bi-download"></i>Download
                      </a>
                    </div>
                  ) : (
                    !selectedItem.ppt_link && (
                      <span className="text-muted small">No attachment documents for this lesson.</span>
                    )
                  )}
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* Attendance Check Modal Overlay */}
      {attendanceState === 'show_popup' && (
        <div 
          className="modal d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.6)', 
            zIndex: 9999, 
            backdropFilter: 'blur(5px)' 
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow-lg text-center p-4 rounded-4" style={{ borderTop: '6px solid #facc15', backgroundColor: 'var(--bg-card)', borderColor: 'var(--card-border)', color: 'var(--text-primary)' }}>
              <div className="mb-3">
                <i className="bi bi-exclamation-triangle-fill text-warning display-4"></i>
              </div>
              <h4 className="fw-bold mb-2" style={{ color: 'var(--text-primary)' }}>Attendance Check-in!</h4>
              <p className="text-secondary small mb-4">
                Please verify your attendance inside the lecture. You have 15 minutes to click the confirmation button, or you will be marked absent.
              </p>
              
              <div 
                className="fs-2 fw-bold text-danger mb-4 font-monospace py-2 rounded-3 border"
                style={{ letterSpacing: '1px', backgroundColor: 'var(--bg-color)', borderColor: 'var(--card-border)' }}
              >
                {(() => {
                  const m = Math.floor(secondsRemaining / 60).toString().padStart(2, '0');
                  const s = (secondsRemaining % 60).toString().padStart(2, '0');
                  return `${m}:${s}`;
                })()}
              </div>

              <button 
                onClick={handleMarkAttendancePresent} 
                className="btn btn-warning w-100 py-3 rounded-pill fw-bold text-dark shadow-sm"
                style={{ fontSize: '1rem', letterSpacing: '0.5px' }}
              >
                Confirm Attendance Presence <i className="bi bi-check2-circle ms-1"></i>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Center Toast Notification */}
      {customAlert.show && (
        <div 
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" 
          style={{ zIndex: 9999, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', transition: 'all 0.3s ease' }}
        >
          <div 
            className="card shadow-2xl text-center px-4 py-4 animate-scale-up" 
            style={{ 
              maxWidth: '420px', 
              width: '90%',
              borderRadius: '16px', 
              backgroundColor: 'var(--bg-card, #1e293b)', 
              borderColor: 'var(--card-border, rgba(255, 255, 255, 0.12))',
              borderWidth: '1px',
              borderStyle: 'solid',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)' 
            }}
          >
            <div className="mb-3">
              {customAlert.type === 'success' ? (
                <div 
                  className="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 text-success rounded-circle" 
                  style={{ width: '60px', height: '60px', border: '1px solid rgba(34, 197, 94, 0.3)' }}
                >
                  <i className="bi bi-check-circle-fill fs-2"></i>
                </div>
              ) : (
                <div 
                  className="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 text-danger rounded-circle" 
                  style={{ width: '60px', height: '60px', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                >
                  <i className="bi bi-exclamation-triangle-fill fs-2"></i>
                </div>
              )}
            </div>
            <h5 className="fw-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              {customAlert.type === 'success' ? 'Notification' : 'Oops!'}
            </h5>
            <p className="mb-4 px-2" style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.5' }}>
              {customAlert.message}
            </p>
            <button 
              type="button" 
              className="btn w-100 py-2.5 fw-bold" 
              style={{ borderRadius: '10px', transition: 'all 0.2s', backgroundColor: '#eab308', borderColor: '#eab308', color: '#000000', fontWeight: '700' }}
              onClick={closeAlert}
            >
              Confirm
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const styleRules = (
  <style>{`
    /* Sidebar Player theme (Image 3) */
    .player-layout-fullscreen {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 2000; /* overlay above navbar */
      background-color: #09090b;
      font-size: 0.92rem;
    }
    .player-sidebar {
      background: #000000 !important;
      border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
    }
    .player-back-btn {
      background: #09090b;
      border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      font-size: 0.8rem;
      transition: background 0.2s, color 0.2s;
    }
    .player-back-btn:hover {
      background-color: #18181b;
      color: #ffffff !important;
    }
    .submodule-heading-bar {
      background-color: transparent;
      transition: all 0.2s ease;
    }
    .submodule-heading-bar:hover {
      background-color: rgba(255, 255, 255, 0.04);
    }
    .submodule-heading-bar.active-heading {
      background: linear-gradient(135deg, #facc15 0%, #eab308 100%) !important;
      box-shadow: 0 4px 14px rgba(250, 204, 21, 0.25) !important;
    }
    .sidebar-timeline-line {
      position: absolute;
      top: 18px;
      bottom: 18px;
      left: 23px;
      width: 2px;
      background-color: rgba(250, 204, 21, 0.25);
      z-index: 1;
    }
    .player-sidebar ::-webkit-scrollbar {
      width: 5px;
    }
    .player-sidebar ::-webkit-scrollbar-track {
      background: #000000;
    }
    .player-sidebar ::-webkit-scrollbar-thumb {
      background: #27272a;
      border-radius: 4px;
    }
    .player-sidebar ::-webkit-scrollbar-thumb:hover {
      background: #3f3f46;
    }
    .player-sidebar-item {
      transition: all 0.2s ease;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 10px 14px;
    }
    .player-sidebar-item:hover {
      background-color: rgba(255, 255, 255, 0.04) !important;
    }
    .player-sidebar-item.active {
      background: rgba(250, 204, 21, 0.12) !important;
      border: 1px solid rgba(250, 204, 21, 0.4) !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2) !important;
    }
    .player-sidebar-item.active .topic-item-title {
      color: #facc15 !important;
      font-weight: 700 !important;
    }
    .player-sidebar-item.active .topic-type-icon {
      color: #facc15 !important;
    }
    
    /* Content reader styles */
    .video-wrapper {
      border-radius: 10px;
      overflow: hidden;
      background-color: #000;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      position: relative;
    }
    .video-wrapper video {
      width: 100%;
      display: block;
    }
    .player-tabs {
      border-bottom: 1px solid var(--card-border);
      display: flex;
      gap: 15px;
    }
    .player-tab-btn {
      background: none;
      border: none;
      color: var(--text-muted);
      font-weight: 600;
      padding-bottom: 8px;
      font-size: 0.85rem;
      position: relative;
      transition: color 0.2s;
    }
    .player-tab-btn:hover {
      color: var(--text-primary);
    }
    .player-tab-btn.active {
      color: var(--primary-color);
    }
    .player-tab-btn.active::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      right: 0;
      height: 2px;
      background-color: var(--primary-color);
    }
    .notes-textarea {
      width: 100%;
      height: 120px;
      border-radius: 8px;
      border: 1px solid var(--card-border);
      background-color: var(--bg-card);
      color: var(--text-primary);
      padding: 10px;
      font-size: 0.85rem;
      resize: none;
    }
    .notes-textarea:focus {
      outline: none;
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.15);
    }
    .doc-scroll-area {
      max-height: 380px;
      overflow-y: auto;
      font-size: 0.88rem;
      line-height: 1.6;
    }
    .code-box {
      background-color: #0f172a;
      color: #f8fafc;
      padding: 12px;
      border-radius: 8px;
      font-family: 'Fira Code', 'Courier New', Courier, monospace;
      font-size: 0.78rem;
      overflow-x: auto;
      border: 1px solid #1e293b;
    }
    .project-dropzone {
      border: 2px dashed rgba(250, 204, 21, 0.4);
      background-color: rgba(250, 204, 21, 0.01);
      border-radius: 10px;
      padding: 30px 20px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .project-dropzone:hover {
      background-color: rgba(250, 204, 21, 0.04);
      border-color: var(--primary-color);
    }
    .quiz-option-btn {
      text-align: left;
      width: 100%;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid var(--card-border);
      background-color: var(--bg-card);
      color: var(--text-primary);
      font-weight: 500;
      transition: all 0.2s ease;
    }
    .quiz-option-btn:hover {
      background-color: var(--bg-color);
      border-color: var(--primary-color);
    }
    .quiz-option-btn.selected {
      background-color: var(--primary-color) !important;
      color: var(--primary-contrast) !important;
      border-color: var(--primary-color) !important;
      box-shadow: 0 4px 12px rgba(250, 204, 21, 0.25);
    }

    @keyframes scaleUp {
      from { transform: scale(0.92); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .animate-scale-up {
      animation: scaleUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }

    /* Problem Description Dark Mode & Visibility Rules */
    .problem-description-card {
      background-color: var(--bg-card) !important;
      border-color: var(--card-border) !important;
    }
    .problem-description-body {
      color: var(--text-primary) !important;
    }
    .problem-desc-html {
      color: var(--text-primary) !important;
    }
    [data-theme='dark'] .problem-desc-html,
    [data-theme='dark'] .problem-desc-html *,
    [data-theme='dark'] .problem-description-body,
    [data-theme='dark'] .problem-description-body p,
    [data-theme='dark'] .problem-description-body span,
    [data-theme='dark'] .problem-description-body div,
    [data-theme='dark'] .problem-description-body li,
    [data-theme='dark'] .problem-description-body strong,
    [data-theme='dark'] .problem-description-body b,
    [data-theme='dark'] .problem-description-body h1,
    [data-theme='dark'] .problem-description-body h2,
    [data-theme='dark'] .problem-description-body h3,
    [data-theme='dark'] .problem-description-body h4,
    [data-theme='dark'] .problem-description-body h5,
    [data-theme='dark'] .problem-description-body h6,
    [data-theme='dark'] .problem-description-body label {
      color: var(--text-primary) !important;
    }
    [data-theme='dark'] .problem-desc-html pre,
    [data-theme='dark'] .problem-desc-html code,
    [data-theme='dark'] .problem-description-body pre,
    [data-theme='dark'] .problem-description-body code {
      background-color: #121215 !important;
      color: #facc15 !important;
      border-color: rgba(255, 255, 255, 0.12) !important;
    }
    [data-theme='dark'] .problem-example-box {
      background-color: var(--bg-color) !important;
      border-color: var(--card-border) !important;
      color: var(--text-secondary) !important;
    }
    [data-theme='dark'] .problem-example-pre {
      background-color: #18181b !important;
      border-color: var(--card-border) !important;
      color: var(--text-primary) !important;
    }

    /* Important Note & Alerts in Problem Description (Dark Mode) */
    [data-theme='dark'] .problem-desc-html .alert,
    [data-theme='dark'] .problem-description-body .alert,
    [data-theme='dark'] .problem-desc-html .alert-info,
    [data-theme='dark'] .problem-description-body .alert-info,
    [data-theme='dark'] .alert.alert-info,
    [data-theme='dark'] .alert-info {
      background-color: rgba(14, 165, 233, 0.14) !important;
      border-color: rgba(14, 165, 233, 0.45) !important;
      color: #f0f9ff !important;
    }
    [data-theme='dark'] .problem-desc-html .alert *,
    [data-theme='dark'] .problem-description-body .alert *,
    [data-theme='dark'] .problem-desc-html .alert strong,
    [data-theme='dark'] .problem-description-body .alert strong,
    [data-theme='dark'] .problem-desc-html .alert span,
    [data-theme='dark'] .problem-description-body .alert span,
    [data-theme='dark'] .problem-desc-html .alert p,
    [data-theme='dark'] .problem-description-body .alert p,
    [data-theme='dark'] .problem-desc-html .alert div,
    [data-theme='dark'] .problem-description-body .alert div {
      color: #f0f9ff !important;
    }
    [data-theme='dark'] .problem-desc-html .alert .text-dark,
    [data-theme='dark'] .problem-description-body .alert .text-dark,
    [data-theme='dark'] .problem-desc-html .alert strong,
    [data-theme='dark'] .problem-description-body .alert strong {
      color: #ffffff !important;
      font-weight: 700 !important;
    }
    [data-theme='dark'] .problem-desc-html .alert .text-secondary,
    [data-theme='dark'] .problem-description-body .alert .text-secondary {
      color: #e0f2fe !important;
    }
    [data-theme='dark'] .problem-desc-html .alert i.text-info,
    [data-theme='dark'] .problem-description-body .alert i.text-info {
      color: #38bdf8 !important;
    }

    [data-theme='dark'] .problem-desc-html .alert-warning {
      background-color: rgba(234, 179, 8, 0.14) !important;
      border-color: rgba(234, 179, 8, 0.45) !important;
      color: #fef9c3 !important;
    }
    [data-theme='dark'] .problem-desc-html .alert-warning * {
      color: #fef9c3 !important;
    }

    /* Cards & Specification Tables in Problem Description (Dark Mode) */
    [data-theme='dark'] .problem-desc-html .card,
    [data-theme='dark'] .problem-description-body .card {
      background-color: #121215 !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
    }
    [data-theme='dark'] .problem-desc-html .card-header,
    [data-theme='dark'] .problem-desc-html .card-header.bg-light,
    [data-theme='dark'] .problem-description-body .card-header,
    [data-theme='dark'] .problem-description-body .card-header.bg-light {
      background-color: #18181b !important;
      border-color: rgba(255, 255, 255, 0.1) !important;
      color: var(--text-primary) !important;
    }
    [data-theme='dark'] .problem-desc-html .card-body,
    [data-theme='dark'] .problem-description-body .card-body {
      background-color: #121215 !important;
    }
    [data-theme='dark'] .problem-desc-html table,
    [data-theme='dark'] .problem-desc-html .table,
    [data-theme='dark'] .problem-description-body table,
    [data-theme='dark'] .problem-description-body .table {
      --bs-table-bg: transparent !important;
      --bs-table-color: var(--text-primary) !important;
      background-color: transparent !important;
      color: var(--text-primary) !important;
      border-color: rgba(255, 255, 255, 0.1) !important;
    }
    [data-theme='dark'] .problem-desc-html .table-light,
    [data-theme='dark'] .problem-desc-html thead.table-light,
    [data-theme='dark'] .problem-desc-html thead.table-light th,
    [data-theme='dark'] .problem-desc-html thead th,
    [data-theme='dark'] .problem-description-body .table-light,
    [data-theme='dark'] .problem-description-body thead.table-light,
    [data-theme='dark'] .problem-description-body thead.table-light th {
      background-color: #18181b !important;
      color: #facc15 !important;
      border-color: rgba(255, 255, 255, 0.15) !important;
      font-weight: 700 !important;
    }
    [data-theme='dark'] .problem-desc-html table td,
    [data-theme='dark'] .problem-desc-html table th,
    [data-theme='dark'] .problem-description-body table td,
    [data-theme='dark'] .problem-description-body table th {
      border-color: rgba(255, 255, 255, 0.08) !important;
      color: var(--text-primary) !important;
    }
    [data-theme='dark'] .problem-desc-html .table-hover>tbody>tr:hover>*,
    [data-theme='dark'] .problem-description-body .table-hover>tbody>tr:hover>* {
      --bs-table-bg-state: rgba(255, 255, 255, 0.04) !important;
      background-color: rgba(255, 255, 255, 0.04) !important;
      color: var(--text-primary) !important;
    }
    [data-theme='dark'] .problem-desc-html td.text-secondary,
    [data-theme='dark'] .problem-desc-html .text-secondary {
      color: #cbd5e1 !important;
    }
    [data-theme='dark'] .problem-desc-html .badge.bg-light,
    [data-theme='dark'] .problem-description-body .badge.bg-light {
      background-color: #27272a !important;
      color: #facc15 !important;
      border-color: rgba(255, 255, 255, 0.15) !important;
    }

    @media (max-width: 767.98px) {
      .player-sidebar {
        position: fixed;
        top: 0;
        left: -280px;
        width: 280px;
        height: 100vh;
        z-index: 2100;
        transition: left 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 5px 0 25px rgba(0,0,0,0.5);
        background-color: #000000 !important;
      }
      .player-sidebar.sidebar-open {
        left: 0;
      }
      .sidebar-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(4px);
        z-index: 2050;
      }
    }
  `}</style>
);

export default CourseDetail;
