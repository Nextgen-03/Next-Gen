import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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

// SVG Circular Progress Ring matching NxtWave styling
const CircularProgress = ({ percent }) => {
  const radius = 16;
  const stroke = 3;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <svg height={radius * 2} width={radius * 2} style={{ transform: 'rotate(-90deg)' }} className="me-1">
      <circle
        stroke="rgba(0, 0, 0, 0.08)"
        fill="transparent"
        strokeWidth={stroke}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
      <circle
        stroke="#28a745" // Green progress
        fill="transparent"
        strokeWidth={stroke}
        strokeDasharray={circumference + ' ' + circumference}
        style={{ strokeDashoffset, strokeLinecap: 'round', transition: 'stroke-dashoffset 0.35s' }}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
    </svg>
  );
};

const MyJourney = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const navigate = useNavigate();

  // Core States
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseDetails, setCourseDetails] = useState(null);
  const [modules, setModules] = useState([]);

  // Accordion expanded modules state
  const [expandedModules, setExpandedModules] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.id) {
        const stored = localStorage.getItem(`expanded_modules_${user.id}`);
        return stored ? JSON.parse(stored) : {};
      }
    } catch {}
    return {};
  });

  // Completion Tracking
  const [completedItemIds, setCompletedItemIds] = useState([]);
  
  // Local completion for virtual items (live classes, cheat sheets, assessments)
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

  // Loader & Error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  // Fetch all courses
  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${apiUrl}/api/courses`);
      setCourses(res.data);
      if (res.data.length > 0) {
        setSelectedCourseId(res.data[0].id.toString());
      }
    } catch (err) {
      setError('Could not load course list.');
    }
  };

  // Fetch course details, modules and progress
  const fetchCourseData = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const detailsRes = await axios.get(`${apiUrl}/api/courses/${courseId}`);
      setCourseDetails(detailsRes.data);
      const fetchedModules = detailsRes.data.modules || [];
      setModules(fetchedModules);
      
      // Auto-expand first module if nothing is expanded yet
      const user = JSON.parse(localStorage.getItem('user'));
      const storedStr = user?.id ? localStorage.getItem(`expanded_modules_${user.id}`) : null;
      const stored = storedStr ? JSON.parse(storedStr) : {};
      if (fetchedModules.length > 0 && Object.keys(stored).length === 0) {
        const defaultExpanded = { [fetchedModules[0].id]: true };
        setExpandedModules(defaultExpanded);
        if (user?.id) {
          localStorage.setItem(`expanded_modules_${user.id}`, JSON.stringify(defaultExpanded));
        }
      } else {
        setExpandedModules(stored);
      }

      // Student progress for standard items
      const progressRes = await axios.get(`${apiUrl}/api/progress`, getHeaders());
      setCompletedItemIds(progressRes.data || []);
    } catch (err) {
      console.error(err);
      setError('Error loading course materials. Please make sure you are signed in.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      fetchCourseData(selectedCourseId);
    }
  }, [selectedCourseId]);

  const isTopicCompleted = (topic) => {
    if (!topic) return false;
    if (topic.topicType === 'item') {
      return completedItemIds.includes(topic.id);
    }
    return completedVirtualIds.includes(topic.id);
  };

  // Dynamic tags generator for modules
  const getModuleTags = (title) => {
    const t = title.toLowerCase();
    if (t.includes('transformer') || t.includes('llm')) {
      return ['TRANSFORMERS', 'HUGGING FACE', 'PYTORCH'];
    }
    if (t.includes('rag') || t.includes('vector')) {
      return ['VECTOR DB', 'PINECONE', 'CHROMA'];
    }
    if (t.includes('agent')) {
      return ['AI AGENTS', 'LANGCHAIN', 'REACT LOOP'];
    }
    if (t.includes('python')) {
      return ['PYTHON', 'PANDAS', 'NUMPY'];
    }
    if (t.includes('web') || t.includes('html') || t.includes('css')) {
      return ['HTML', 'CSS', 'BOOTSTRAP'];
    }
    return ['AI DEVELOPER', 'DEEP LEARNING'];
  };

  // Sequence all elements under a module into a single unified list of topics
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

  // Computes progress for a specific module
  const getModuleProgress = (mod) => {
    const topics = getUnifiedTopics(mod);
    if (topics.length === 0) return { percent: 0, completedCount: 0, totalCount: 0 };
    let comp = 0;
    topics.forEach(t => {
      if (isTopicCompleted(t)) comp++;
    });
    return {
      percent: Math.round((comp / topics.length) * 100),
      completedCount: comp,
      totalCount: topics.length
    };
  };

  // Computes progress for the entire active course
  const getCourseProgressPercentage = () => {
    if (!modules || modules.length === 0) return 0;
    let totalTopics = 0;
    let completedTopics = 0;
    modules.forEach(mod => {
      const topics = getUnifiedTopics(mod);
      totalTopics += topics.length;
      topics.forEach(t => {
        if (isTopicCompleted(t)) completedTopics++;
      });
    });
    if (totalTopics === 0) return 0;
    return Math.round((completedTopics / totalTopics) * 100);
  };

  const activeCourseProgress = getCourseProgressPercentage();

  return (
    <div className="container-fluid py-3 px-md-4 mt-3 min-vh-100" style={{ backgroundColor: 'var(--bg-color)', fontSize: '0.92rem' }}>
      {styleRules}

      {error && (
        <div className="alert alert-warning shadow-sm mb-3 py-2 px-3 text-center" role="alert" style={{ fontSize: '0.85rem' }}>
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {loading ? (
        <div className="d-flex justify-content-center align-items-center py-5 min-vh-50">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : courseDetails ? (
        <div>
          
          {/* Top Selector & breadcrumbs */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3 bg-white p-3 rounded border shadow-sm">
            <div>
              <span className="text-uppercase fw-bold text-secondary" style={{ fontSize: '0.72rem', letterSpacing: '0.8px' }}>
                Active Track Selector
              </span>
              <select 
                className="form-select form-select-sm fw-bold border-2 mt-1" 
                style={{ borderColor: 'var(--primary-color)', minWidth: '260px', height: '38px', fontSize: '0.86rem' }}
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="text-md-end">
              <div className="small text-muted fw-bold">Dynamic Leaderboard Rank</div>
              <div className="fs-5 fw-bold text-primary"><i className="bi bi-trophy-fill me-1.5 text-warning"></i>#{userRank}</div>
            </div>
          </div>

          {/* Course Progress header widget (Image 1) */}
          <div className="dashboard-progress-card p-4 mb-4 bg-white rounded border shadow-sm">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="fw-bold text-dark mb-0">
                {courseDetails.title}
              </h5>
              <span className="fw-bold text-primary fs-5">{activeCourseProgress}%</span>
            </div>
            <div className="text-muted small mb-3">
              Duration Cycle: Sep 15 to Feb 12 ({courseDetails.difficulty} level)
            </div>
            <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
              <div 
                className="progress-bar bg-primary" 
                role="progressbar" 
                style={{ width: `${activeCourseProgress}%`, borderRadius: '4px' }} 
                aria-valuenow={activeCourseProgress} 
                aria-valuemin="0" 
                aria-valuemax="100"
              ></div>
            </div>
          </div>

          {/* List of Module Cards (Image 1) */}
          <h5 className="fw-bold text-dark mb-3"><i className="bi bi-grid-fill me-2 text-secondary"></i>Track Learning Modules</h5>
          {modules.length === 0 ? (
            <div className="alert alert-light text-center py-4 border">No modules found for this course track.</div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {modules.map((mod, idx) => {
                const progress = getModuleProgress(mod);
                const tags = getModuleTags(mod.title);
                const isExpanded = !!expandedModules[mod.id];
                const topics = getUnifiedTopics(mod);

                return (
                  <div 
                    key={mod.id} 
                    className="module-dashboard-card p-3 bg-white rounded border shadow-sm d-flex flex-column"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setExpandedModules(prev => {
                        const updated = {
                          ...prev,
                          [mod.id]: !prev[mod.id]
                        };
                        try {
                          const user = JSON.parse(localStorage.getItem('user'));
                          if (user?.id) {
                            localStorage.setItem(`expanded_modules_${user.id}`, JSON.stringify(updated));
                          }
                        } catch {}
                        return updated;
                      });
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center w-100">
                      <div className="d-flex flex-column text-truncate pr-2">
                        <h6 className="fw-bold text-dark mb-2 text-truncate" style={{ fontSize: '0.98rem' }}>
                          {idx + 1}. {mod.title}
                        </h6>
                        <div className="d-flex flex-wrap gap-1.5">
                          {tags.map((tag, tIdx) => (
                            <span 
                              key={tIdx} 
                              className="tech-tag"
                              style={{ 
                                backgroundColor: tag === 'PYTHON' ? 'rgba(0, 123, 255, 0.08)' : 'rgba(40, 167, 69, 0.08)',
                                color: tag === 'PYTHON' ? '#0069d9' : '#1e7e34'
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex-shrink-0 d-flex align-items-center gap-2">
                        {progress.percent === 100 ? (
                          <i className="bi bi-check-circle-fill text-success fs-3"></i>
                        ) : (
                          <div className="d-flex align-items-center gap-2">
                            <span className="text-muted small fw-semibold">{progress.percent}%</span>
                            <CircularProgress percent={progress.percent} />
                          </div>
                        )}
                        <i className={`bi ${isExpanded ? 'bi-chevron-up' : 'bi-chevron-down'} text-muted ms-2`}></i>
                      </div>
                    </div>

                    {/* Collapsible Nested Timeline (Image 2 rendering inline) */}
                    {isExpanded && (
                      <div 
                        className="timeline-container position-relative mt-3 pt-3 border-top"
                        style={{ paddingLeft: '24px' }}
                        onClick={(e) => e.stopPropagation()} // Prevent collapse toggle when clicking on timeline
                      >
                        <div className="timeline-bar" style={{ left: '8px', top: '24px', bottom: '24px' }}></div>

                        {topics.length === 0 ? (
                          <p className="text-muted small mb-0 mt-1">No topics uploaded for this module yet.</p>
                        ) : (
                          topics.map((topic, topicIdx) => {
                            const completed = isTopicCompleted(topic);
                            return (
                              <div 
                                key={topic.id || topicIdx} 
                                className="timeline-row mb-3 position-relative d-flex align-items-center"
                                onClick={() => {
                                  navigate(`/course-detail/${selectedCourseId}/${mod.id}/${topic.id}`);
                                }}
                              >
                                <div className="timeline-checkpoint" style={{ left: '-1px', top: '14px' }}>
                                  {completed ? (
                                    <i className="bi bi-check-circle-fill text-success bg-white rounded-circle fs-5 shadow-sm"></i>
                                  ) : (
                                    <div 
                                      className="rounded-circle bg-white border-2 border-secondary"
                                      style={{ width: '18px', height: '18px', display: 'inline-block' }}
                                    ></div>
                                  )}
                                </div>

                                <div className="card timeline-item-card p-2.5 bg-white rounded border shadow-sm flex-grow-1 ms-3">
                                  <div className="d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-3 text-truncate">
                                      <div className="timeline-item-icon" style={{ width: '30px', height: '30px' }}>
                                        {topic.type === 'video' || topic.topicType === 'live' ? (
                                          <i className="bi bi-camera-video text-primary" style={{ fontSize: '0.85rem' }}></i>
                                        ) : topic.type === 'project' ? (
                                          <i className="bi bi-briefcase text-warning" style={{ fontSize: '0.85rem' }}></i>
                                        ) : topic.topicType === 'assessment' ? (
                                          <i className="bi bi-clipboard2-check text-danger" style={{ fontSize: '0.85rem' }}></i>
                                        ) : (
                                          <i className="bi bi-file-earmark-text text-success" style={{ fontSize: '0.85rem' }}></i>
                                        )}
                                      </div>
                                      <div className="text-truncate">
                                        <h6 className="fw-bold text-dark mb-0.5 text-truncate" style={{ fontSize: '0.88rem' }}>
                                          {topic.title}
                                        </h6>
                                        <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                                          {topic.duration} Mins • <span className="text-uppercase">{topic.type || topic.topicType}</span>
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex-shrink-0 text-secondary" style={{ fontSize: '0.8rem' }}>
                                      <i className="bi bi-chevron-right"></i>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="alert alert-info py-2 px-3 small">Please select a course to view track materials.</div>
      )}
    </div>
  );
};

// Premium Stylesheet matching NxtWave design assets (Images 1, 2, and 3)
const styleRules = (
  <style>{`
    .tech-tag {
      font-size: 0.65rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 4px;
      letter-spacing: 0.5px;
      display: inline-block;
    }
    
    /* Level 1: Modules dashboard styling (Image 1) */
    .module-dashboard-card {
      border: 1px solid rgba(0,0,0,0.06);
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      cursor: pointer;
    }
    .module-dashboard-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0,0,0,0.06) !important;
      border-color: rgba(var(--bs-primary-rgb), 0.2);
    }
    .dashboard-progress-card {
      border-left: 5px solid var(--primary-color) !important;
    }
    
    /* Level 2: Timeline path styling (Image 2) */
    .timeline-container {
      margin-left: 12px;
    }
    .timeline-bar {
      position: absolute;
      top: 10px;
      bottom: 10px;
      left: 8px;
      width: 2px;
      background-color: #cbd5e1;
      z-index: 1;
    }
    .timeline-row {
      cursor: pointer;
    }
    .timeline-checkpoint {
      position: absolute;
      left: -1px;
      top: 12px;
      z-index: 2;
    }
    .timeline-item-card {
      border: 1px solid rgba(0,0,0,0.05);
      transition: all 0.2s;
    }
    .timeline-item-card:hover {
      transform: translateX(4px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.05) !important;
      border-color: rgba(var(--bs-primary-rgb), 0.25);
    }
    .timeline-item-icon {
      background-color: #f1f5f9;
      border-radius: 50%;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

  `}</style>
);

export default MyJourney;
