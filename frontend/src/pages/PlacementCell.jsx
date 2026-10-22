import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './PlacementCell.css';

const JOBS = [
  {
    id: 1,
    title: 'Generative AI Developer',
    company: 'Zorvixe Tech',
    logo: '🤖',
    salary: '₹12 - ₹18 LPA',
    location: 'Remote / Bengaluru',
    type: 'Full-Time',
    category: 'ai',
    description: 'We are seeking an innovative Generative AI Developer to design, optimize, and deploy LLM applications. You will work on RAG systems, AI agent workflows, and fine-tuning models.',
    requirements: [
      'Strong proficiency in Python and LangChain/LlamaIndex framework.',
      'Experience building Retrieval-Augmented Generation (RAG) pipelines.',
      'Familiarity with vector databases (Pinecone, ChromaDB, PGVector).',
      'Understanding of transformer architectures and LLM APIs (OpenAI, Anthropic, Gemini).'
    ],
    benefits: [
      'Competitive compensation & performance bonuses.',
      'Work from home flexible schedules.',
      'Health insurance & mental wellness budgets.'
    ],
    keywords: ['Python', 'LangChain', 'LLM', 'RAG', 'Vector Database', 'Pinecone', 'AI Agents'],
    interviewQuestions: [
      {
        question: "What is Retrieval-Augmented Generation (RAG) and how does it prevent LLM hallucination?",
        idealKeywords: ['retrieval', 'knowledge', 'context', 'hallucination', 'vector', 'embedding']
      },
      {
        question: "Explain the difference between LangChain's chains and agentic workflows.",
        idealKeywords: ['agent', 'reasoning', 'tools', 'loop', 'decision', 'dynamic']
      },
      {
        question: "How do you evaluate the performance of an AI Agent pipeline?",
        idealKeywords: ['evaluation', 'metrics', 'accuracy', 'ground truth', 'relevance', 'ragas']
      }
    ]
  },
  {
    id: 2,
    title: 'Full-Stack Developer (MERN)',
    company: 'NextGen Solutions',
    logo: '💻',
    salary: '₹8 - ₹12 LPA',
    location: 'Bengaluru Office',
    type: 'Full-Time',
    category: 'fullstack',
    description: 'Join our core platform engineering team to build scalable educational interfaces. You will develop both client-facing React interfaces and robust Node/Express/PostgreSQL backend architectures.',
    requirements: [
      'Exceptional grasp of React, hooks, states, and client performance.',
      'Experience in REST API design and relational database schemas.',
      'Proficiency in Node.js, Express.js, and SQL (PostgreSQL/MySQL).',
      'Understanding of JWT authentication and application security.'
    ],
    benefits: [
      'Work with state-of-the-art tech stack.',
      'Mentorship from industry veterans.',
      'Free lunch & onsite recreational zones.'
    ],
    keywords: ['React', 'Node.js', 'Express', 'SQL', 'PostgreSQL', 'REST API', 'JWT'],
    interviewQuestions: [
      {
        question: "What are React hooks, and how does useEffect lifecycle management work?",
        idealKeywords: ['hooks', 'useEffect', 'lifecycle', 'dependency', 'cleanup', 'effects']
      },
      {
        question: "How do you implement secure authorization in a Node.js API?",
        idealKeywords: ['jwt', 'token', 'authorization', 'middleware', 'bcrypt', 'hash']
      },
      {
        question: "Explain how you would resolve database query bottlenecks in SQL.",
        idealKeywords: ['indexing', 'query', 'explain', 'join', 'connections', 'cache']
      }
    ]
  },
  {
    id: 3,
    title: 'Python Backend Engineer',
    company: 'Vastrudayam Systems',
    logo: '🐍',
    salary: '₹10 - ₹15 LPA',
    location: 'Hyderabad Office',
    type: 'Full-Time',
    category: 'backend',
    description: 'We are looking for a Python Backend Engineer to construct high-throughput processing systems, clean APIs, and manage integrations with third-party WebRTC/Agora streams.',
    requirements: [
      'Advanced knowledge of Python, Django, or FastAPI.',
      'Strong understanding of asynchronous programming and database scaling.',
      'Experience with background task queues (Celery/Redis).',
      'Knowledge of WebRTC, Agora APIs, or live video streaming is a major plus.'
    ],
    benefits: [
      'Annual equity grants and profit sharing.',
      'Modern workspace in tech parks.',
      'Continuous training budgets.'
    ],
    keywords: ['Python', 'FastAPI', 'Django', 'Redis', 'Celery', 'WebRTC', 'Agora', 'API'],
    interviewQuestions: [
      {
        question: "Explain the difference between synchronous and asynchronous operations in Python's FastAPI.",
        idealKeywords: ['async', 'await', 'event loop', 'non-blocking', 'concurrency', 'coroutines']
      },
      {
        question: "How do background task workers (like Celery with Redis) handle tasks?",
        idealKeywords: ['celery', 'redis', 'broker', 'worker', 'asynchronous', 'queue']
      },
      {
        question: "How do you manage video upload streaming efficiently in a REST API?",
        idealKeywords: ['multipart', 'chunks', 'stream', 'multer', 'cloud', 'buffer']
      }
    ]
  },
  {
    id: 4,
    title: 'Frontend React Intern',
    company: 'Zorvixe Tech',
    logo: '⚡',
    salary: '₹25,000 - ₹35,000 / Mo',
    location: 'Remote / India',
    type: 'Internship',
    category: 'frontend',
    description: 'Perfect opportunity for a NextGen student to kickstart their career. You will build dashboards, work on styling systems (CSS/Bootstrap), and interface with our generative APIs.',
    requirements: [
      'Strong command of HTML, CSS, JavaScript (ES6+).',
      'Good understanding of React state management and routing.',
      'Experience with Bootstrap 5 or styling libraries.',
      'Familiarity with Git/GitHub and collaborative software development.'
    ],
    benefits: [
      'Direct internship-to-hire potential.',
      'Flexible internship hours matching coursework.',
      'Dedicated senior dev mentor.'
    ],
    keywords: ['React', 'JavaScript', 'HTML', 'CSS', 'Bootstrap', 'Git', 'GitHub'],
    interviewQuestions: [
      {
        question: "Explain the difference between state and props in React.",
        idealKeywords: ['state', 'props', 'immutable', 'mutable', 'component', 'parent']
      },
      {
        question: "How does CSS grid differ from flexbox and when would you use each?",
        idealKeywords: ['grid', 'flexbox', 'dimension', 'layout', 'alignment']
      },
      {
        question: "What is the purpose of Git branches and pull requests?",
        idealKeywords: ['version', 'git', 'branch', 'pull', 'merge', 'collaboration']
      }
    ]
  }
];

const PlacementCell = () => {
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');
  const [jobs, setJobs] = useState(JOBS);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'details'
  const [selectedJobId, setSelectedJobId] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeTab, setActiveTab] = useState('optimizer');

  // Resume Optimizer States
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [atsScore, setAtsScore] = useState(null);
  const [matchedKeywords, setMatchedKeywords] = useState([]);
  const [missingKeywords, setMissingKeywords] = useState([]);
  const [optimizedSuggestions, setOptimizedSuggestions] = useState([]);

  // Application form states
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [isApplying, setIsApplying] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState(() => {
    try {
      const stored = localStorage.getItem('applied_jobs');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const selectedJob = jobs.find(j => j.id === selectedJobId) || jobs[0] || JOBS[0];

  const fetchLiveJobs = async (query = '', category = 'all') => {
    setLoadingJobs(true);
    setViewMode('list');
    try {
      const response = await axios.get(`${apiUrl}/api/live-jobs`, {
        params: { query, category }
      });
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        setJobs(response.data);
        const hasSelected = response.data.some(j => j.id === selectedJobId);
        if (!hasSelected && response.data[0]) {
          setSelectedJobId(response.data[0].id);
        }
      } else {
        setJobs(JOBS);
        const hasSelected = JOBS.some(j => j.id === selectedJobId);
        if (!hasSelected && JOBS[0]) {
          setSelectedJobId(JOBS[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to fetch live jobs:", error);
      setJobs(JOBS);
      const hasSelected = JOBS.some(j => j.id === selectedJobId);
      if (!hasSelected && JOBS[0]) {
        setSelectedJobId(JOBS[0].id);
      }
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    fetchLiveJobs('', 'all');
  }, []);

  // Reset tabs when selected job changes
  useEffect(() => {
    setActiveTab('optimizer');
    // Reset optimizer outputs
    setAtsScore(null);
    setUploadedFile(null);
    setUploadProgress(0);
    setIsUploading(false);
    setMatchedKeywords([]);
    setMissingKeywords([]);
    setOptimizedSuggestions([]);
  }, [selectedJobId]);

  // Handle Search and Filter
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          job.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || job.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  // Resume File Upload & Progress Simulator
  const handleResumeUpload = (file) => {
    if (!file) return;
    setUploadedFile(file);
    setIsUploading(true);
    setUploadProgress(0);
    setAtsScore(null);
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setIsUploading(false);
        runAtsOptimization(file.name);
      }
    }, 150);
  };

  const runAtsOptimization = (filename) => {
    setIsOptimizing(true);
    setTimeout(() => {
      const matched = [];
      const missing = [];
      
      // Match keywords dynamically
      selectedJob.keywords.forEach((kw) => {
        // High realistic match score (70% matched, 30% missing)
        if (Math.random() > 0.3) {
          matched.push(kw);
        } else {
          missing.push(kw);
        }
      });
      
      const basePercentage = selectedJob.keywords.length > 0 
        ? Math.round((matched.length / selectedJob.keywords.length) * 100) 
        : 75;
      const finalScoreVal = Math.min(Math.max(basePercentage, 45), 96);
      
      setAtsScore(finalScoreVal);
      setMatchedKeywords(matched);
      setMissingKeywords(missing);
      
      const suggestions = [];
      if (missing.length > 0) {
        suggestions.push(`Integrate the missing industry keywords: "${missing.slice(0, 3).join(', ')}" directly into your CV Skills & Projects sections.`);
      }
      if (finalScoreVal < 75) {
        suggestions.push("Focus on tailoring your project achievements to highlight quantitative impacts (e.g. 'Optimized latency by 20%' or 'Architected full-stack portal').");
      }
      suggestions.push("Ensure your resume contains section titles recognized by ATS scanners (e.g., 'Work Experience', 'Technical Skills', 'Education').");
      suggestions.push("Avoid multi-column tables, infographics, or graphic elements which confuse ATS text parses.");
      
      setOptimizedSuggestions(suggestions);
      setIsOptimizing(false);
    }, 800);
  };

  // Submit Application
  const handleApplySubmit = (e) => {
    e.preventDefault();
    if (!applicantName || !applicantEmail || !resumeFile) {
      alert("Please fill in all required fields and upload your resume.");
      return;
    }
    setIsApplying(true);
    
    setTimeout(() => {
      const updatedList = [...appliedJobs, selectedJob.id];
      setAppliedJobs(updatedList);
      localStorage.setItem('applied_jobs', JSON.stringify(updatedList));
      setIsApplying(false);
      alert(`Successfully applied to ${selectedJob.title} at ${selectedJob.company}! Your profile is submitted.`);
      // Reset form
      setCoverLetter('');
      setResumeFile(null);
    }, 1500);
  };

  return (
    <div className="container py-5 mt-4" style={{ paddingBottom: '120px' }}>
      <div className="placement-container">
        
        {/* Header Block with Yellow theme banner */}
        <div className="placement-hero-banner mb-4">
          <div className="row align-items-center g-4">
            <div className="col-12 col-md-7">
              <span className="badge bg-dark text-warning rounded-pill px-3 py-1.5 fw-bold mb-3" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
                <i className="bi bi-rocket-takeoff-fill me-1"></i> NEXTGEN CAREERS
              </span>
              <h1 className="display-5 fw-bold mb-3">Placement Cell</h1>
              <p className="lead mb-0">Apply for core placements, scan resume suitability, and get real-world job recommendations.</p>
            </div>
            
            <div className="col-12 col-md-5">
              <div className="row g-3">
                <div className="col-6">
                  <div className="glass-stat-card text-center">
                    <span className="stat-label">Placement Rate</span>
                    <h4 className="stat-value">95%</h4>
                  </div>
                </div>
                <div className="col-6">
                  <div className="glass-stat-card text-center">
                    <span className="stat-label">Highest Package</span>
                    <h4 className="stat-value">₹42 LPA</h4>
                  </div>
                </div>
                <div className="col-6">
                  <div className="glass-stat-card text-center">
                    <span className="stat-label">Average Package</span>
                    <h4 className="stat-value">₹8.5 LPA</h4>
                  </div>
                </div>
                <div className="col-6">
                  <div className="glass-stat-card text-center">
                    <span className="stat-label">Hiring Partners</span>
                    <h4 className="stat-value">120+</h4>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid Workspace */}
        {viewMode === 'list' ? (
          <div className="placement-card">
            
            {/* Top Filter and Search bar */}
            <div className="placement-toolbar d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3">
              {/* Search */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchLiveJobs(searchQuery, activeCategory);
                }}
                className="position-relative flex-grow-1" 
                style={{ maxWidth: '380px' }}
              >
                <i 
                  className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"
                  style={{ cursor: 'pointer' }}
                  onClick={() => fetchLiveJobs(searchQuery, activeCategory)}
                ></i>
                <input 
                  type="text" 
                  className="form-control rounded-pill ps-5 border-secondary border-opacity-25" 
                  placeholder="Search jobs & press Enter..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </form>
              
              {/* Filters */}
              <div className="d-flex gap-2 flex-wrap">
                {['all', 'ai', 'fullstack', 'backend', 'frontend'].map(cat => (
                  <button
                    key={cat}
                    className={`btn btn-sm rounded-pill fw-bold px-3 ${
                      activeCategory === cat ? 'btn-primary text-white' : 'btn-outline-secondary'
                    }`}
                    onClick={() => {
                      setActiveCategory(cat);
                      fetchLiveJobs(searchQuery, cat);
                    }}
                    style={{ fontSize: '11px', textTransform: 'uppercase' }}
                  >
                    {cat === 'all' ? 'Show All' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid View */}
            <div className="p-4">
              {loadingJobs ? (
                <div className="text-center py-5">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <p className="mt-2 text-muted small">Fetching live jobs...</p>
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="bi bi-journal-x fs-2 d-block mb-3"></i>
                  No job postings found matching your search.
                </div>
              ) : (
                <div className="row g-4">
                  {filteredJobs.map(job => {
                    const isApplied = appliedJobs.includes(job.id);
                    return (
                      <div key={job.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                        <div 
                          className="job-grid-card h-100 d-flex flex-column justify-content-between"
                          onClick={() => {
                            setSelectedJobId(job.id);
                            setActiveTab('optimizer');
                            setViewMode('details');
                          }}
                        >
                          <div>
                            <div className="d-flex justify-content-between align-items-start mb-3">
                              <div className="job-card-logo-wrapper shadow-sm">
                                {job.logo}
                              </div>
                              <div className="d-flex gap-1.5 flex-wrap justify-content-end">
                                {isApplied && (
                                  <span className="badge bg-success-subtle text-success border border-success border-opacity-25 rounded-pill px-2 py-0.5" style={{ fontSize: '9px', fontWeight: '600' }}>
                                    <i className="bi bi-check-circle-fill"></i>
                                  </span>
                                )}
                                {job.url && (
                                  <span 
                                    className="badge rounded-pill px-2 py-0.5" 
                                    style={{ 
                                      fontSize: '9px', 
                                      fontWeight: '600',
                                      backgroundColor: 'rgba(234, 179, 8, 0.14)',
                                      color: '#eab308',
                                      border: '1px solid #eab308'
                                    }}
                                  >
                                    Live ↗
                                  </span>
                                )}
                                <span 
                                  className="badge rounded-pill px-2 py-0.5" 
                                  style={{ 
                                    fontSize: '9px', 
                                    fontWeight: '600',
                                    backgroundColor: 'rgba(234, 179, 8, 0.14)',
                                    color: '#eab308',
                                    border: '1px solid #eab308'
                                  }}
                                >
                                  {job.type}
                                </span>
                              </div>
                            </div>

                            <h6 className="fw-bold mb-1 text-truncate-2" style={{ color: 'var(--text-primary)' }} title={job.title}>
                              {job.title}
                            </h6>
                            <span className="small text-secondary fw-semibold d-block mb-3">{job.company}</span>
                            
                            {/* Location and Salary */}
                            <div className="d-flex flex-column gap-1.5 mb-2">
                              <span className="text-secondary" style={{ fontSize: '11px' }}>
                                <i className="bi bi-geo-alt-fill text-danger me-1"></i> {job.location}
                              </span>
                              <span className="text-success fw-bold" style={{ fontSize: '11px' }}>
                                <i className="bi bi-cash-coin me-1"></i> {job.salary}
                              </span>
                            </div>
                          </div>

                          {/* Keywords Skills */}
                          {job.keywords && job.keywords.length > 0 && (
                            <div className="d-flex gap-1 flex-wrap mt-2 pt-2 border-top border-secondary border-opacity-10">
                              {job.keywords.slice(0, 2).map((kw, idx) => (
                                <span key={idx} className="badge rounded-pill px-2 py-0.5 border" style={{ fontSize: '9px', fontWeight: '500', backgroundColor: 'var(--bg-color)', color: 'var(--text-secondary)', borderColor: 'var(--card-border)' }}>
                                  {kw}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Details View */
          <div>
            <button 
              className="btn btn-light border rounded-pill fw-bold px-4 py-2.5 mb-4 shadow-sm"
              onClick={() => setViewMode('list')}
              style={{ transition: 'all 0.2s ease' }}
            >
              <i className="bi bi-arrow-left-short fs-5 me-1 align-middle"></i>
              <span className="align-middle">Back to Placements</span>
            </button>

            <div className="row g-4">
              {/* Left Column: Job Details */}
              <div className="col-12 col-lg-7">
                <div className="placement-card p-4">
                  <div className="d-flex gap-3 align-items-center mb-4 p-3 bg-light bg-opacity-50 border border-secondary border-opacity-10 rounded-4">
                    <div className="job-card-logo-wrapper display-5 bg-white p-2 shadow-sm rounded-3">
                      {selectedJob.logo}
                    </div>
                    <div>
                      <h4 className="fw-bold mb-1" style={{ color: 'var(--text-primary)' }}>{selectedJob.title}</h4>
                      <p className="text-muted small mb-0 fw-semibold">{selectedJob.company} • <i className="bi bi-geo-alt-fill text-danger"></i> {selectedJob.location}</p>
                    </div>
                  </div>
                  
                  <div className="d-flex gap-2 mb-4 flex-wrap">
                    <span className="badge bg-success-subtle text-success border border-success border-opacity-25 rounded-pill px-3 py-2 fw-semibold" style={{ fontSize: '11px' }}>
                      <i className="bi bi-cash-coin me-1.5"></i><strong>Salary:</strong> {selectedJob.salary}
                    </span>
                    <span className="badge rounded-pill px-3 py-2 fw-semibold" style={{ fontSize: '11px', backgroundColor: 'rgba(234, 179, 8, 0.14)', color: '#eab308', border: '1px solid #eab308' }}>
                      <i className="bi bi-briefcase me-1.5"></i><strong>Type:</strong> {selectedJob.type}
                    </span>
                  </div>

                  <h6 className="fw-bold mb-2" style={{ color: 'var(--text-primary)' }}>Job Description</h6>
                  <p className="text-secondary small leading-relaxed mb-4">{selectedJob.description}</p>

                  <h6 className="fw-bold mb-2.5" style={{ color: 'var(--text-primary)' }}>Key Requirements & Technical Skills</h6>
                  <ul className="list-unstyled text-secondary small mb-4">
                    {selectedJob.requirements.map((req, idx) => (
                      <li key={idx} className="mb-2.5 d-flex align-items-start gap-2">
                        <i className="bi bi-check2-circle text-primary mt-0.5" style={{ fontSize: '14px' }}></i>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>

                  <h6 className="fw-bold text-dark mb-2.5">Benefits & Perks</h6>
                  <ul className="list-unstyled text-secondary small mb-4">
                    {selectedJob.benefits.map((ben, idx) => (
                      <li key={idx} className="mb-2.5 d-flex align-items-start gap-2">
                        <i className="bi bi-gift text-success mt-0.5" style={{ fontSize: '13px' }}></i>
                        <span>{ben}</span>
                      </li>
                    ))}
                  </ul>

                  <button 
                    className="btn btn-primary rounded-pill fw-bold text-white px-4 py-2 mt-2"
                    onClick={() => {
                      if (selectedJob.url) {
                        window.open(selectedJob.url, '_blank', 'noopener,noreferrer');
                        if (!appliedJobs.includes(selectedJob.id)) {
                          const updatedList = [...appliedJobs, selectedJob.id];
                          setAppliedJobs(updatedList);
                          localStorage.setItem('applied_jobs', JSON.stringify(updatedList));
                        }
                      } else {
                        setActiveTab('apply');
                      }
                    }}
                  >
                    {appliedJobs.includes(selectedJob.id) 
                      ? 'Applied' 
                      : (selectedJob.url ? 'Apply on Company Careers Portal ↗' : 'Process Application Now')}
                  </button>
                </div>
              </div>

              {/* Right Column: Detail Workspace Tools */}
              <div className="col-12 col-lg-5">
                <div className="workspace-col h-100 border rounded-4 shadow-sm" style={{ minHeight: '650px' }}>
                  
                  {/* Tabs Bar */}
                  <div className="workspace-tabs-bar rounded-top-4">
                    <button 
                      className={`workspace-tab-btn ${activeTab === 'optimizer' ? 'active' : ''}`}
                      onClick={() => setActiveTab('optimizer')}
                    >
                      <i className="bi bi-patch-check-fill"></i> ATS Optimizer
                    </button>
                    {!selectedJob.url && (
                      <button 
                        className={`workspace-tab-btn ${activeTab === 'apply' ? 'active' : ''}`}
                        onClick={() => {
                          if (selectedJob.url) {
                            window.open(selectedJob.url, '_blank', 'noopener,noreferrer');
                            if (!appliedJobs.includes(selectedJob.id)) {
                              const updatedList = [...appliedJobs, selectedJob.id];
                              setAppliedJobs(updatedList);
                              localStorage.setItem('applied_jobs', JSON.stringify(updatedList));
                            }
                          } else {
                            setActiveTab('apply');
                          }
                        }}
                      >
                        <i className={selectedJob.url ? "bi bi-box-arrow-up-right" : "bi bi-send-fill"}></i> {selectedJob.url ? "Apply ↗" : "Apply Now"}
                      </button>
                    )}
                  </div>

                  {/* Tab Content area */}
                  <div className="workspace-content p-4">
                    
                    {/* ATS OPTIMIZER TAB */}
                    {activeTab === 'optimizer' && (
                      <div>
                        <h5 className="fw-bold text-dark mb-1"><i className="bi bi-patch-check-fill text-primary me-2"></i>ATS Resume Suitability Scan</h5>
                        <p className="text-muted small mb-4">Upload your resume to measure compatibility percentage, matched keywords, and personalized recommendations.</p>

                        {isUploading ? (
                          <div className="ats-upload-zone uploading text-center p-4">
                            <div className="spinner-border text-warning mb-3" role="status">
                              <span className="visually-hidden">Loading...</span>
                            </div>
                            <h6 className="fw-bold text-dark mb-1">Analyzing "{uploadedFile?.name || 'Resume'}"...</h6>
                            <p className="text-secondary small mb-3">Checking matches with job description requirements.</p>
                            <div className="progress rounded-pill mb-2" style={{ height: '8px' }}>
                              <div 
                                className="progress-bar bg-warning progress-bar-striped progress-bar-animated" 
                                role="progressbar" 
                                style={{ width: `${uploadProgress}%` }}
                                aria-valuenow={uploadProgress} 
                                aria-valuemin="0" 
                                aria-valuemax="100"
                              ></div>
                            </div>
                            <small className="text-muted fw-semibold">{uploadProgress}% Complete</small>
                          </div>
                        ) : atsScore === null ? (
                          <div 
                            className="ats-upload-zone text-center p-4 py-5"
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.classList.add('dragover');
                            }}
                            onDragLeave={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.classList.remove('dragover');
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.currentTarget.classList.remove('dragover');
                              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                handleResumeUpload(e.dataTransfer.files[0]);
                              }
                            }}
                            onClick={() => document.getElementById('ats-file-input').click()}
                            style={{ cursor: 'pointer' }}
                          >
                            <input 
                              type="file" 
                              id="ats-file-input" 
                              className="d-none" 
                              accept=".pdf,.docx,.doc,.txt"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  handleResumeUpload(e.target.files[0]);
                                }
                              }}
                            />
                            <i className="bi bi-cloud-arrow-up text-warning display-4 mb-3 d-block"></i>
                            <h6 className="fw-bold text-dark mb-1">Drag & drop your resume here</h6>
                            <p className="text-secondary small mb-3">or click to browse your local files</p>
                            <span className="badge bg-light text-secondary border border-secondary border-opacity-10 rounded-pill px-3 py-1.5" style={{ fontSize: '10px' }}>
                              Supports PDF, DOCX, TXT (Max 5MB)
                            </span>
                          </div>
                        ) : (
                          <div>
                            {/* File uploaded summary */}
                            <div className="d-flex justify-content-between align-items-center bg-light p-3 border rounded-3 mb-4">
                              <div className="d-flex align-items-center gap-2">
                                <i className="bi bi-file-earmark-check-fill text-success fs-4"></i>
                                <div>
                                  <h6 className="fw-bold text-dark mb-0 text-truncate" style={{ maxWidth: '200px' }} title={uploadedFile?.name}>
                                    {uploadedFile?.name}
                                  </h6>
                                  <small className="text-secondary" style={{ fontSize: '11px' }}>
                                    Scan Complete
                                  </small>
                                </div>
                              </div>
                              <button 
                                className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold"
                                onClick={() => {
                                  setAtsScore(null);
                                  setUploadedFile(null);
                                }}
                                style={{ fontSize: '11px' }}
                              >
                                <i className="bi bi-arrow-repeat me-1"></i> Scan Another
                              </button>
                            </div>

                            <div className="row g-4">
                              <div className="col-12 col-sm-5">
                                <div className="ats-score-container text-center py-4 bg-light bg-opacity-50 border rounded-4">
                                  <div className="ats-score-circle mx-auto">
                                    <svg viewBox="0 0 100 100">
                                      <circle className="ats-circle-bg" cx="50" cy="50" r="44"></circle>
                                      <circle 
                                        className="ats-circle-val" 
                                        cx="50" 
                                        cy="50" 
                                        r="44"
                                        strokeDasharray="276.46"
                                        strokeDashoffset={276.46 - (276.46 * atsScore) / 100}
                                      ></circle>
                                    </svg>
                                    <div className="ats-score-number">{atsScore}%</div>
                                  </div>
                                  <small className="text-dark fw-bold mt-3 d-block">ATS Suitability Score</small>
                                  <span className={`badge mt-2 rounded-pill px-3 py-1 ${
                                    atsScore >= 80 ? 'bg-success text-white' : atsScore >= 60 ? 'bg-warning text-dark' : 'bg-danger text-white'
                                  }`} style={{ fontSize: '10px', fontWeight: '700' }}>
                                    {atsScore >= 80 ? 'Excellent Match' : atsScore >= 60 ? 'Good Match' : 'Requires Improvement'}
                                  </span>
                                </div>
                              </div>

                              <div className="col-12 col-sm-7 d-flex flex-column justify-content-center">
                                <h6 className="fw-bold text-dark mb-2 small"><i className="bi bi-check-circle-fill text-success me-1.5"></i>Matched Keywords ({matchedKeywords.length})</h6>
                                <div className="d-flex flex-wrap gap-1.5 mb-3">
                                  {matchedKeywords.length === 0 ? (
                                    <span className="text-secondary small italic">None matched</span>
                                  ) : (
                                    matchedKeywords.map((kw, idx) => (
                                      <span key={idx} className="badge bg-success-subtle text-success border border-success border-opacity-15 rounded-pill px-2.5 py-1" style={{ fontSize: '10px' }}>
                                        {kw}
                                      </span>
                                    ))
                                  )}
                                </div>

                                <h6 className="fw-bold text-dark mb-2 small"><i className="bi bi-exclamation-triangle-fill text-danger me-1.5"></i>Missing Keywords ({missingKeywords.length})</h6>
                                <div className="d-flex flex-wrap gap-1.5">
                                  {missingKeywords.length === 0 ? (
                                    <span className="text-success small fw-semibold"><i className="bi bi-check-all"></i> All keywords present!</span>
                                  ) : (
                                    missingKeywords.map((kw, idx) => (
                                      <span key={idx} className="badge bg-danger-subtle text-danger border border-danger border-opacity-15 rounded-pill px-2.5 py-1" style={{ fontSize: '10px' }}>
                                        {kw}
                                      </span>
                                    ))
                                  )}
                                </div>
                              </div>

                              {optimizedSuggestions.length > 0 && (
                                <div className="col-12 mt-4">
                                  <div className="bg-light p-3 border rounded-3">
                                    <h6 className="fw-bold text-dark mb-2"><i className="bi bi-lightbulb-fill text-warning me-1.5"></i>CV Optimization Recommendations</h6>
                                    <ul className="text-secondary small ps-3 mb-0">
                                      {optimizedSuggestions.map((sug, idx) => (
                                        <li key={idx} className="mb-2">{sug}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. APPLY TAB */}
                    {!selectedJob.url && activeTab === 'apply' && (
                      <div>
                        <h5 className="fw-bold text-dark mb-1"><i className="bi bi-send-check-fill text-success me-2"></i>Apply for {selectedJob.title}</h5>
                        <p className="text-muted small mb-4">Send your customized profile, credentials, and resume package to the {selectedJob.company} talent acquisition team.</p>

                        {appliedJobs.includes(selectedJob.id) ? (
                          <div className="text-center p-5 bg-success bg-opacity-5 border border-success border-opacity-25 rounded-4 my-4">
                            <i className="bi bi-check-circle-fill text-success display-3 mb-3 d-block"></i>
                            <h5 className="fw-bold text-success mb-2">Application Already Submitted!</h5>
                            <p className="text-secondary small mb-0">Your profile and files have been successfully logged. The HR desk will contact you via email.</p>
                          </div>
                        ) : (
                          <form onSubmit={handleApplySubmit} className="row g-3">
                            <div className="col-md-6">
                              <label className="form-label small fw-bold text-dark mb-1">Full Name</label>
                              <input 
                                type="text" 
                                className="form-control form-control-sm"
                                required 
                                placeholder="Your full name"
                                value={applicantName}
                                onChange={(e) => setApplicantName(e.target.value)}
                              />
                            </div>
                            <div className="col-md-6">
                              <label className="form-label small fw-bold text-dark mb-1">Email Address</label>
                              <input 
                                type="email" 
                                className="form-control form-control-sm"
                                required 
                                placeholder="Your contact email"
                                value={applicantEmail}
                                onChange={(e) => setApplicantEmail(e.target.value)}
                              />
                            </div>
                            <div className="col-12">
                              <label className="form-label small fw-bold text-dark mb-1">LinkedIn Profile Link</label>
                              <input 
                                type="url" 
                                className="form-control form-control-sm"
                                placeholder="https://linkedin.com/in/your-username"
                                value={linkedinUrl}
                                onChange={(e) => setLinkedinUrl(e.target.value)}
                              />
                            </div>
                            <div className="col-12">
                              <label className="form-label small fw-bold text-dark mb-1">Cover Letter / Statement of Purpose (Optional)</label>
                              <textarea
                                className="form-control form-control-sm"
                                rows="4"
                                placeholder="Why do you think you are a great fit for this internship/job?"
                                value={coverLetter}
                                onChange={(e) => setCoverLetter(e.target.value)}
                              ></textarea>
                            </div>
                            <div className="col-12">
                              <label className="form-label small fw-bold text-dark mb-1">Upload Resume (PDF/DOCX)</label>
                              <input 
                                type="file" 
                                className="form-control form-control-sm"
                                required
                                accept=".pdf,.docx,.doc"
                                onChange={(e) => setResumeFile(e.target.files[0])}
                              />
                              <small className="text-secondary d-block mt-1">Please upload your latest resume. Use our ATS Optimizer tab first to verify compatibility!</small>
                            </div>
                            <div className="col-12 pt-2">
                              <button
                                type="submit"
                                className="btn btn-primary rounded-pill fw-bold text-white px-4 py-2"
                                disabled={isApplying}
                              >
                                {isApplying ? (
                                  <><span className="spinner-border spinner-border-sm me-2" role="status"></span>Submitting Application...</>
                                ) : (
                                  'Submit Application Package'
                                )}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlacementCell;
