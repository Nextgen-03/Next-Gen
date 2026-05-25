import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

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

const CourseDetail = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const { courseId, moduleId, topicId } = useParams();
  const navigate = useNavigate();

  // Core Data States
  const [courseDetails, setCourseDetails] = useState(null);
  const [modules, setModules] = useState([]);
  const [completedItemIds, setCompletedItemIds] = useState([]);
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

  // UI state
  const [activePlayerTab, setActivePlayerTab] = useState('overview'); // 'overview', 'notes', 'resources'
  const [lessonNotes, setLessonNotes] = useState({});
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [projectSubmitted, setProjectSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Assessment Simulator States
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizScore, setQuizScore] = useState(null);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // User rank
  const [userRank, setUserRank] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      return user?.rank || 1452;
    } catch {
      return 1452;
    }
  });

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Load Course and Progress Data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const detailsRes = await axios.get(`${apiUrl}/api/courses/${courseId}`);
        setCourseDetails(detailsRes.data);
        setModules(detailsRes.data.modules || []);

        const progressRes = await axios.get(`${apiUrl}/api/progress`, getHeaders());
        setCompletedItemIds(progressRes.data || []);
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

  // Reset project state when topicId changes
  useEffect(() => {
    setProjectSubmitted(false);
    setActiveQuiz(null);
    setQuizAnswers({});
    setQuizScore(null);
    setQuizCompleted(false);
  }, [topicId]);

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

  const isTopicCompleted = (topic) => {
    if (!topic) return false;
    if (topic.topicType === 'item') {
      return completedItemIds.includes(topic.id);
    }
    return completedVirtualIds.includes(topic.id);
  };

  const toggleTopicCompletion = (topic) => {
    if (topic.topicType === 'item') {
      toggleItemCompletion(topic.id);
    } else {
      toggleVirtualCompletion(topic.id);
    }
  };

  // Playable sample streaming video fallback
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

  // Start Assessment Quiz
  const startQuiz = async (assessment) => {
    setActiveQuiz(assessment);
    setQuizAnswers({});
    setQuizScore(null);
    setQuizCompleted(false);
    setQuizQuestions([]);
    setLoadingQuiz(true);
    try {
      const res = await axios.get(`${apiUrl}/api/assessments/${assessment.id}/questions`);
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
      const res = await axios.post(`${apiUrl}/api/assessments/${activeQuiz.id}/attempt`, {
        score: correctCount,
        total_questions: questions.length
      }, getHeaders());

      const user = JSON.parse(localStorage.getItem('user')) || {};
      user.rank = res.data.newRank;
      localStorage.setItem('user', JSON.stringify(user));
      setUserRank(res.data.newRank);

      // Track completion
      if (!completedVirtualIds.includes(`ass-${activeQuiz.id}`)) {
        toggleVirtualCompletion(`ass-${activeQuiz.id}`);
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

  // Compile Unified Topics List
  const getUnifiedTopics = (mod) => {
    if (!mod) return [];
    const list = [];
    
    // Standard Items
    if (mod.items) {
      mod.items.forEach(item => {
        list.push({
          ...item,
          topicType: 'item',
          sortOrder: item.display_order || 0
        });
      });
    }
    
    // Live Classes
    if (mod.live_classes) {
      mod.live_classes.forEach((lc, idx) => {
        list.push({
          id: `live-${lc.id}`,
          title: lc.title,
          type: 'live',
          duration: 45,
          url: lc.meeting_link,
          topicType: 'live',
          sortOrder: 100 + idx,
          class_date: lc.class_date
        });
      });
    }
    
    // Supplementary materials (cheat sheets)
    if (mod.materials) {
      mod.materials.forEach((mat, idx) => {
        list.push({
          id: `mat-${mat.id}`,
          title: mat.title,
          type: mat.type === 'cheatsheet' ? 'cheatsheet' : 'document',
          duration: 15,
          url: mat.url,
          topicType: 'material',
          sortOrder: 200 + idx
        });
      });
    }
    
    // Quizzes / Assessments
    if (mod.assessments) {
      mod.assessments.forEach((ass, idx) => {
        list.push({
          id: `ass-${ass.id}`,
          title: ass.title,
          type: 'assessment',
          duration: parseInt(ass.duration) || 30,
          topicType: 'assessment',
          sortOrder: 300 + idx,
          questions: ass.questions,
          difficulty: ass.difficulty,
          icon: ass.icon,
          color: ass.color
        });
      });
    }
    
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  };

  const currentModule = modules.find(m => m.id.toString() === moduleId);
  const currentModuleTopics = getUnifiedTopics(currentModule);
  const selectedItem = currentModuleTopics.find(t => t.id.toString() === topicId);
  const lessonDetails = getLessonContent(selectedItem);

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
      <div className="col-lg-3 col-md-4 player-sidebar d-flex flex-column text-white" style={{ height: '100vh' }}>
        
        {/* CONTENTS Back Button */}
        <button 
          className="player-back-btn p-3 border-bottom text-start d-flex align-items-center gap-2 fw-bold text-white border-secondary"
          onClick={() => navigate('/courses')}
        >
          <i className="bi bi-chevron-left"></i> CONTENTS
        </button>

        {/* Module Details Header */}
        <div className="p-3 border-bottom border-secondary bg-dark">
          <div className="text-uppercase small text-muted font-bold" style={{ fontSize: '0.65rem', letterSpacing: '1px' }}>
            Active Module
          </div>
          <h6 className="fw-bold text-white mb-0 text-truncate" title={currentModule.title}>
            {currentModule.title}
          </h6>
        </div>

        {/* Timeline contents timeline index */}
        <div className="flex-grow-1 overflow-y-auto p-2 position-relative" style={{ maxHeight: 'calc(100vh - 180px)' }}>
          <div className="sidebar-timeline-line"></div>

          <div className="d-flex flex-column gap-2.5 mt-2">
            {currentModuleTopics.map((topic, index) => {
              const isActive = selectedItem.id === topic.id;
              const completed = isTopicCompleted(topic);

              return (
                <div 
                  key={topic.id || index}
                  className={`player-sidebar-item p-2.5 rounded d-flex align-items-center justify-content-between position-relative cursor-pointer ${isActive ? 'active' : ''}`}
                  onClick={() => navigate(`/course-detail/${courseId}/${moduleId}/${topic.id}`)}
                >
                  <div className="d-flex align-items-center gap-2.5 text-truncate" style={{ zIndex: 2 }}>
                    {/* Line check tick */}
                    <div className="flex-shrink-0">
                      {completed ? (
                        <i className="bi bi-check-circle-fill text-success fs-6 bg-white rounded-circle"></i>
                      ) : (
                        <div className="rounded-circle border border-secondary" style={{ width: '14px', height: '14px', backgroundColor: '#334155' }}></div>
                      )}
                    </div>
                    <div className="text-truncate">
                      <div className="fw-semibold small text-truncate text-white" style={{ fontSize: '0.82rem' }}>
                        {topic.title}
                      </div>
                      <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                        {topic.duration} Mins • <span className="text-uppercase">{topic.type || topic.topicType}</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 z-index-2 text-muted">
                    {topic.type === 'video' || topic.topicType === 'live' ? (
                      <i className="bi bi-camera-video-fill"></i>
                    ) : topic.topicType === 'assessment' ? (
                      <i className="bi bi-clipboard2-check-fill"></i>
                    ) : (
                      <i className="bi bi-file-earmark-text-fill"></i>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right content display area */}
      <div className="col-lg-9 col-md-8 p-4 bg-light d-flex flex-column" style={{ height: '100vh', overflowY: 'auto' }}>
        
        {/* Header Action Bar */}
        <div className="d-flex align-items-center justify-content-between mb-3.5 pb-2 border-bottom">
          <div>
            <span className="badge bg-warning text-dark text-uppercase fw-bold px-2 py-0.5" style={{ fontSize: '0.6rem' }}>
              {selectedItem.type || selectedItem.topicType}
            </span>
            <h5 className="fw-bold text-dark mt-1 mb-0">{selectedItem.title}</h5>
          </div>
          
          {/* Interactive toggle status check */}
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
        </div>

        {/* Dynamic Content Player Views */}
        <div className="flex-grow-1 mb-4">
          
          {/* A. RECORDED VIDEO PLAYER OR LIVE CLASSES PANEL */}
          {(selectedItem.type === 'video' || selectedItem.topicType === 'live') && (
            <div>
              {selectedItem.topicType === 'live' && (
                <div className="alert alert-info py-2 px-3 small border mb-3">
                  <i className="bi bi-camera-video-fill me-2"></i>
                  This is a Virtual Live Class session. You can launch the virtual workspace room below.
                </div>
              )}
              
              {selectedItem.url && !selectedItem.url.includes('meet.google.com') ? (
                <div className="video-wrapper mb-3 border">
                  <video 
                    src={getWorkingUrl(selectedItem.url)} 
                    controls 
                    preload="auto"
                    poster="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80"
                  />
                </div>
              ) : (
                <div className="text-center p-4 border rounded bg-white shadow-sm my-3">
                  <i className="bi bi-camera-video-fill text-primary display-4 mb-3 d-block"></i>
                  <h6 className="fw-bold text-dark">Live Video Workspace</h6>
                  <p className="small text-secondary mb-3">Launch this virtual class on the external provider page.</p>
                  <a 
                    href={selectedItem.url || 'https://meet.google.com'} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="btn btn-sm btn-primary px-4 fw-bold"
                  >
                    Launch Live Session Link <i className="bi bi-box-arrow-up-right ms-1"></i>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* B. PPT & CHEAT SHEETS READERS */}
          {(selectedItem.type === 'practice' || selectedItem.topicType === 'material') && (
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
                        alert('Code copied to clipboard!');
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
            <div className="bg-white p-3 rounded mb-3 border shadow-sm">
              <h6 className="fw-bold text-dark mb-2"><i className="bi bi-clipboard-check me-2"></i>Assessment Quiz Simulator</h6>
              
              {!activeQuiz ? (
                <div className="p-3 text-center bg-light rounded border">
                  <i className="bi bi-patch-question-fill text-primary display-6 mb-2 d-block"></i>
                  <h6 className="fw-bold text-dark">{selectedItem.title}</h6>
                  <div className="small text-secondary mb-3">
                    Includes {selectedItem.questions} questions • {selectedItem.duration} Mins limit.
                  </div>
                  <button 
                    className="btn btn-sm btn-dark fw-bold px-4"
                    onClick={() => startQuiz(selectedItem)}
                  >
                    Start Assessment Simulator <i className="bi bi-arrow-right-circle ms-1"></i>
                  </button>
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
                        <div style={{ maxHeight: '350px', overflowY: 'auto', paddingRight: '8px' }}>
                          {quizQuestions.map((q, idx) => {
                            const opts = Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                            return (
                              <div key={q.id || idx} className="card border p-2.5 mb-2.5 bg-light shadow-none">
                                <h6 className="fw-bold text-dark mb-2 small">Q{idx + 1}. {q.question}</h6>
                                <div>
                                  {opts.map((opt, optIdx) => (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      className={`quiz-option-btn py-1.5 px-3 mb-1.5 ${quizAnswers[idx] === optIdx ? 'selected' : ''}`}
                                      style={{ fontSize: '0.8rem' }}
                                      onClick={() => selectQuizOption(idx, optIdx)}
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                          
                          <div className="text-end mt-3">
                            <button 
                              className="btn btn-primary btn-sm shadow fw-bold px-4"
                              onClick={submitQuiz}
                              disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                            >
                              Submit Test
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <i className="bi bi-check-circle-fill text-success display-6 mb-2 d-block"></i>
                      <h6 className="fw-bold text-dark">Test Completed!</h6>
                      <div className="row g-2 justify-content-center my-3" style={{ maxWidth: '300px', margin: '0 auto' }}>
                        <div className="col-6">
                          <div className="bg-light p-2 border rounded">
                            <div className="text-muted small" style={{ fontSize: '0.65rem' }}>Your Score</div>
                            <div className="fw-bold text-success" style={{ fontSize: '1.1rem' }}>{quizScore}%</div>
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="bg-light p-2 border rounded">
                            <div className="text-muted small" style={{ fontSize: '0.65rem' }}>New Leaderboard</div>
                            <div className="fw-bold text-dark" style={{ fontSize: '1.1rem' }}>#{userRank}</div>
                          </div>
                        </div>
                      </div>
                      <button className="btn btn-dark btn-sm px-4" onClick={() => setActiveQuiz(null)}>
                        Finish Simulator
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Sub tabs: notepad & resources */}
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
            <div>
              {selectedItem.url ? (
                <div className="d-flex align-items-center justify-content-between p-2 rounded border bg-white shadow-sm">
                  <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-file-earmark-arrow-down-fill text-primary fs-5"></i>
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
                    className="btn btn-sm btn-outline-dark fw-bold"
                  >
                    <i className="bi bi-download me-1"></i>Download
                  </a>
                </div>
              ) : (
                <span className="text-muted small">No attachment documents for this lesson.</span>
              )}
            </div>
          )}
        </div>

      </div>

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
      background-color: #0f172a;
      font-size: 0.92rem;
    }
    .player-sidebar {
      background-color: #0f172a;
      border-right: 1px solid #1e293b;
    }
    .player-back-btn {
      background: none;
      border: none;
      font-size: 0.8rem;
      transition: background 0.2s;
    }
    .player-back-btn:hover {
      background-color: #1e293b;
    }
    .sidebar-timeline-line {
      position: absolute;
      top: 20px;
      bottom: 20px;
      left: 17px;
      width: 1px;
      background-color: #334155;
      z-index: 1;
    }
    .player-sidebar-item {
      transition: all 0.2s;
      border-left: 3px solid transparent;
    }
    .player-sidebar-item:hover {
      background-color: rgba(255, 255, 255, 0.04);
    }
    .player-sidebar-item.active {
      background-color: #1e293b !important;
      border-left-color: #007bff;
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
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      gap: 15px;
    }
    .player-tab-btn {
      background: none;
      border: none;
      color: #64748b;
      font-weight: 600;
      padding-bottom: 8px;
      font-size: 0.85rem;
      position: relative;
      transition: color 0.2s;
    }
    .player-tab-btn:hover {
      color: #0f172a;
    }
    .player-tab-btn.active {
      color: #007bff;
    }
    .player-tab-btn.active::after {
      content: '';
      position: absolute;
      bottom: -1px;
      left: 0;
      right: 0;
      height: 2px;
      background-color: #007bff;
    }
    .notes-textarea {
      width: 100%;
      height: 120px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      padding: 10px;
      font-size: 0.85rem;
      resize: none;
    }
    .notes-textarea:focus {
      outline: none;
      border-color: #007bff;
      box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.15);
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
      border: 2px dashed rgba(0, 123, 255, 0.4);
      background-color: rgba(0, 123, 255, 0.01);
      border-radius: 10px;
      padding: 30px 20px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .project-dropzone:hover {
      background-color: rgba(0, 123, 255, 0.04);
      border-color: #007bff;
    }
    .quiz-option-btn {
      text-align: left;
      width: 100%;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background-color: #fff;
      color: #334155;
      font-weight: 500;
      transition: all 0.2s ease;
    }
    .quiz-option-btn:hover {
      background-color: rgba(0, 123, 255, 0.04);
      border-color: #007bff;
    }
    .quiz-option-btn.selected {
      background-color: #007bff;
      color: #ffffff;
      border-color: #007bff;
    }
  `}</style>
);

export default CourseDetail;
