import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const ModuleCodingLabs = () => {
  const { courseId, moduleId } = useParams();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Data State
  const [module, setModule] = useState(null);
  const [practices, setPractices] = useState([]);

  // Form State for creating/editing coding practice/lab container
  const [newPractice, setNewPractice] = useState({
    title: '',
    description: '',
    language: 'javascript',
    live_class_id: ''
  });
  const [editingPracticeId, setEditingPracticeId] = useState(null);

  // Coding Questions Manager overlay states
  const [activePractice, setActivePractice] = useState(null);
  const [questionsList, setQuestionsList] = useState([]);
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  // Form State for Coding Exercise
  const [questionForm, setQuestionForm] = useState({
    title: '',
    description: '',
    initial_code: '',
    solution_code: '',
    input_format: '',
    output_format: '',
    constraints: '',
    reference_image: ''
  });
  const [testCases, setTestCases] = useState([{ input: '', expected: '', is_public: true }]);
  const [examples, setExamples] = useState([{ input: '', output: '', explanation: '' }]);

  // Web (HTML/CSS/JS) multi-component editor states
  const [webFormTab, setWebFormTab] = useState('html');
  const [webInitialCodes, setWebInitialCodes] = useState({
    html: '<!-- Write your HTML template here -->\n',
    css: '/* Write your CSS rules here */\n',
    js: '// Write your JavaScript here\n'
  });
  const [webSolutionCodes, setWebSolutionCodes] = useState({
    html: '<!-- Write your HTML template here -->\n',
    css: '/* Write your CSS rules here */\n',
    js: '// Write your JavaScript here\n'
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('admin_token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const fetchModuleData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/courses/${courseId}`);
      const allMods = res.data.all_modules || res.data.modules || [];
      let activeMod = allMods.find(m => m.id === parseInt(moduleId));
      if (!activeMod) {
        activeMod = (res.data.modules || []).flatMap(m => m.sub_modules || []).find(m => m.id === parseInt(moduleId));
      }
      if (activeMod) {
        setModule(activeMod);
        setPractices(activeMod.coding_practices || []);
      }
    } catch (err) {
      console.error(err);
      showMsg('Failed to load module coding labs data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModuleData();
  }, [courseId, moduleId]);

  const handleEditPractice = (prac) => {
    setEditingPracticeId(prac.id);
    setNewPractice({
      title: prac.title || '',
      description: prac.description || '',
      language: prac.language || 'javascript',
      live_class_id: prac.live_class_id || ''
    });
  };

  const handleCancelEditPractice = () => {
    setEditingPracticeId(null);
    setNewPractice({
      title: '',
      description: '',
      language: 'javascript',
      live_class_id: ''
    });
  };

  const handleCreateOrUpdatePractice = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingPracticeId) {
        await axios.put(
          `${API_URL}/api/coding-practices/${editingPracticeId}`,
          {
            title: newPractice.title,
            description: newPractice.description,
            language: newPractice.language,
            live_class_id: newPractice.live_class_id ? parseInt(newPractice.live_class_id) : null
          },
          getAuthHeaders()
        );
        showMsg('Coding lab updated successfully!');
        setEditingPracticeId(null);
      } else {
        await axios.post(
          `${API_URL}/api/courses/${courseId}/coding-practices`,
          {
            ...newPractice,
            live_class_id: newPractice.live_class_id ? parseInt(newPractice.live_class_id) : null,
            module_id: parseInt(moduleId)
          },
          getAuthHeaders()
        );
        showMsg('Coding lab created successfully!');
      }
      setNewPractice({
        title: '',
        description: '',
        language: 'javascript',
        live_class_id: ''
      });
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg(`Failed to ${editingPracticeId ? 'update' : 'create'} coding lab`, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePractice = async (id) => {
    if (!window.confirm('Delete this coding lab and all its coding exercises?')) return;
    if (editingPracticeId === id) handleCancelEditPractice();
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/coding-practices/${id}`, getAuthHeaders());
      showMsg('Coding lab deleted successfully!');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete coding lab', 'danger');
    } finally {
      setLoading(false);
    }
  };


  // Questions Manager Actions
  const handleOpenQuestionsManager = async (prac) => {
    setActivePractice(prac);
    setEditingQuestionId(null);
    setQuestionForm({
      title: '',
      description: '',
      initial_code: '',
      solution_code: '',
      input_format: '',
      output_format: '',
      constraints: '',
      reference_image: ''
    });
    setTestCases([{ input: '', expected: '', is_public: true }]);
    setExamples([{ input: '', output: '', explanation: '' }]);

    // Reset web code states
    setWebInitialCodes({
      html: '<!-- Write your HTML template here -->\n',
      css: '/* Write your CSS rules here */\n',
      js: '// Write your JavaScript here\n'
    });
    setWebSolutionCodes({
      html: '<!-- Write your HTML template here -->\n',
      css: '/* Write your CSS rules here */\n',
      js: '// Write your JavaScript here\n'
    });
    setWebFormTab('html');
    
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/coding-practices/${prac.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to fetch coding exercises', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTestCase = () => {
    setTestCases([...testCases, { input: '', expected: '', is_public: true }]);
  };

  const handleRemoveTestCase = (idx) => {
    if (testCases.length === 1) return;
    setTestCases(testCases.filter((_, i) => i !== idx));
  };

  const handleTestCaseChange = (idx, field, value) => {
    const updated = [...testCases];
    updated[idx] = { ...updated[idx], [field]: value };
    setTestCases(updated);
  };

  const handleAddExample = () => {
    setExamples([...examples, { input: '', output: '', explanation: '' }]);
  };

  const handleRemoveExample = (idx) => {
    if (examples.length === 1) return;
    setExamples(examples.filter((_, i) => i !== idx));
  };

  const handleExampleChange = (idx, field, value) => {
    const updated = [...examples];
    updated[idx] = { ...updated[idx], [field]: value };
    setExamples(updated);
  };

  const handleQuestionSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    let initialCodePayload = questionForm.initial_code;
    let solutionCodePayload = questionForm.solution_code;

    if (activePractice.language === 'web') {
      initialCodePayload = `<!-- HTML -->\n${webInitialCodes.html}\n\n/* CSS */\n${webInitialCodes.css}\n\n// JavaScript\n${webInitialCodes.js}`;
      solutionCodePayload = `<!-- HTML -->\n${webSolutionCodes.html}\n\n/* CSS */\n${webSolutionCodes.css}\n\n// JavaScript\n${webSolutionCodes.js}`;
    }

    const payload = {
      title: questionForm.title,
      description: questionForm.description,
      initial_code: initialCodePayload,
      solution_code: solutionCodePayload,
      test_cases: testCases,
      input_format: questionForm.input_format,
      output_format: questionForm.output_format,
      constraints: questionForm.constraints,
      examples: examples,
      reference_image: questionForm.reference_image
    };

    try {
      if (editingQuestionId) {
        await axios.put(`${API_URL}/api/coding-questions/${editingQuestionId}`, payload, getAuthHeaders());
        showMsg('Coding exercise updated successfully!');
      } else {
        await axios.post(`${API_URL}/api/coding-practices/${activePractice.id}/questions`, payload, getAuthHeaders());
        showMsg('Coding exercise added successfully!');
      }

      setQuestionForm({ 
        title: '', 
        description: '', 
        initial_code: '', 
        solution_code: '',
        input_format: '',
        output_format: '',
        constraints: '',
        reference_image: ''
      });
      setWebInitialCodes({
        html: '<!-- Write your HTML template here -->\n',
        css: '/* Write your CSS rules here */\n',
        js: '// Write your JavaScript here\n'
      });
      setWebSolutionCodes({
        html: '<!-- Write your HTML template here -->\n',
        css: '/* Write your CSS rules here */\n',
        js: '// Write your JavaScript here\n'
      });
      setWebFormTab('html');
      setTestCases([{ input: '', expected: '', is_public: true }]);
      setExamples([{ input: '', output: '', explanation: '' }]);
      setEditingQuestionId(null);

      // Reload questions
      const res = await axios.get(`${API_URL}/api/coding-practices/${activePractice.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to save coding exercise', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEditQuestion = (q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      title: q.title,
      description: q.description,
      initial_code: q.initial_code,
      solution_code: q.solution_code,
      input_format: q.input_format || '',
      output_format: q.output_format || '',
      constraints: q.constraints || '',
      reference_image: q.reference_image || ''
    });
    const parsedTestCases = typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : (q.test_cases || []);
    setTestCases(parsedTestCases.length > 0 ? parsedTestCases : [{ input: '', expected: '', is_public: true }]);
    
    const parsedExamples = typeof q.examples === 'string' ? JSON.parse(q.examples) : (q.examples || []);
    setExamples(parsedExamples.length > 0 ? parsedExamples : [{ input: '', output: '', explanation: '' }]);

    if (activePractice && activePractice.language === 'web') {
      const starter = q.initial_code || '';
      const htmlMatch = starter.match(/<!-- HTML -->([\s\S]*?)(?=\/\* CSS \*\/|\/\/ JavaScript|$)/i);
      const cssMatch = starter.match(/\/\* CSS \*\/([\s\S]*?)(?=\/\/ JavaScript|$)/i);
      const jsMatch = starter.match(/\/\/ JavaScript([\s\S]*?)$/i);
      
      setWebInitialCodes({
        html: htmlMatch ? htmlMatch[1].trim() : (starter.includes('HTML') ? '' : starter),
        css: cssMatch ? cssMatch[1].trim() : '',
        js: jsMatch ? jsMatch[1].trim() : ''
      });

      const solution = q.solution_code || '';
      const htmlSolMatch = solution.match(/<!-- HTML -->([\s\S]*?)(?=\/\* CSS \*\/|\/\/ JavaScript|$)/i);
      const cssSolMatch = solution.match(/\/\* CSS \*\/([\s\S]*?)(?=\/\/ JavaScript|$)/i);
      const jsSolMatch = solution.match(/\/\/ JavaScript([\s\S]*?)$/i);

      setWebSolutionCodes({
        html: htmlSolMatch ? htmlSolMatch[1].trim() : (solution.includes('HTML') ? '' : solution),
        css: cssSolMatch ? cssSolMatch[1].trim() : '',
        js: jsSolMatch ? jsSolMatch[1].trim() : ''
      });
      setWebFormTab('html');
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this coding exercise?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/coding-questions/${id}`, getAuthHeaders());
      showMsg('Exercise deleted successfully!');
      
      // Reload questions
      const res = await axios.get(`${API_URL}/api/coding-practices/${activePractice.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete exercise', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleMoveQuestion = async (question, targetPracticeId) => {
    const targetIdNum = parseInt(targetPracticeId);
    if (!targetIdNum || targetIdNum === activePractice.id) return;
    setLoading(true);
    try {
      let parsedTc = [];
      try {
        parsedTc = typeof question.test_cases === 'string' ? JSON.parse(question.test_cases) : (question.test_cases || []);
      } catch {
        parsedTc = [];
      }

      let parsedEx = [];
      try {
        parsedEx = typeof question.examples === 'string' ? JSON.parse(question.examples) : (question.examples || []);
      } catch {
        parsedEx = [];
      }

      const fullPayload = {
        title: question.title || 'Untitled Exercise',
        description: question.description || 'No description',
        initial_code: question.initial_code || '',
        solution_code: question.solution_code || '',
        test_cases: parsedTc,
        input_format: question.input_format || '',
        output_format: question.output_format || '',
        constraints: question.constraints || '',
        examples: parsedEx,
        reference_image: question.reference_image || null,
        practice_id: targetIdNum
      };

      try {
        await axios.patch(
          `${API_URL}/api/coding-questions/${question.id}/move`,
          { practice_id: targetIdNum },
          getAuthHeaders()
        );
      } catch (patchErr) {
        console.warn('PATCH move failed, trying POST/PUT fallback:', patchErr);
        try {
          await axios.post(
            `${API_URL}/api/coding-questions/${question.id}/move`,
            { practice_id: targetIdNum },
            getAuthHeaders()
          );
        } catch (postErr) {
          await axios.put(
            `${API_URL}/api/coding-questions/${question.id}`,
            fullPayload,
            getAuthHeaders()
          );
        }
      }

      showMsg(`Moved "${question.title}" to target practice!`, 'success');

      if (editingQuestionId === question.id) {
        setEditingQuestionId(null);
        setQuestionForm({
          title: '',
          description: '',
          initial_code: '',
          solution_code: '',
          input_format: '',
          output_format: '',
          constraints: '',
          reference_image: ''
        });
      }
      
      // Reload questions for currently active practice
      const res = await axios.get(`${API_URL}/api/coding-practices/${activePractice.id}/questions`);
      setQuestionsList(res.data || []);
      fetchModuleData();
    } catch (err) {
      console.error('All move attempts failed:', err);
      const errMsg = err.response?.data?.message || err.message || 'Failed to move question';
      showMsg(`Failed to move question: ${errMsg}`, 'danger');
    } finally {
      setLoading(false);
    }
  };


  if (!module) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading Module Coding Labs...</span>
        </div>
        <p className="mt-2 text-muted small">Loading Module Coding Labs...</p>
      </div>
    );
  }

  return (
    <div>
      <Link to={`/course/${courseId}`} className="btn btn-sm btn-outline-secondary mb-4">
        <i className="bi bi-arrow-left me-1.5"></i>
        Back to Course Workspace
      </Link>

      <div className="border rounded-3 p-4 bg-white shadow-sm mb-4">
        <span className="badge bg-dark text-white rounded-pill mb-1.5 uppercase text-xs fw-semibold font-monospace tracking-wide">
          Module Coding Labs Manager
        </span>
        <h3 className="fw-bold mb-1 text-dark">{module.title}</h3>
        <p className="text-muted small mb-0">Create sandbox coding challenges, write unit test scripts, input reference solutions, and edit code templates.</p>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show mb-4`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      <div className="row g-4">
        {/* LEFT COLUMN: Coding Practices List */}
        <div className="col-lg-5">
          <div className="card border shadow-sm rounded-3 bg-white">
            <div className="card-header bg-transparent border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0 text-dark">Module Coding Labs ({practices.length})</h6>
              {editingPracticeId && (
                <button 
                  type="button" 
                  className="btn btn-xs btn-outline-secondary py-0.5 px-2 rounded"
                  style={{ fontSize: '11px' }}
                  onClick={handleCancelEditPractice}
                >
                  <i className="bi bi-plus-lg me-1"></i> New Lab
                </button>
              )}
            </div>
            <div className="card-body p-4" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              {practices.length === 0 ? (
                <div className="text-center py-5 text-muted small">
                  <i className="bi bi-code-slash display-6 d-block mb-3 text-secondary"></i>
                  No coding labs configured yet.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {[...practices].sort((a, b) => {
                    const titleA = (a.title || '').trim();
                    const titleB = (b.title || '').trim();
                    const isCpA = titleA.toLowerCase().startsWith('coding practice');
                    const isCpB = titleB.toLowerCase().startsWith('coding practice');
                    const isAssignA = titleA.toLowerCase().startsWith('assignment');
                    const isAssignB = titleB.toLowerCase().startsWith('assignment');
                    if (isCpA && isAssignB) return -1;
                    if (isAssignA && isCpB) return 1;
                    return titleA.localeCompare(titleB, undefined, { numeric: true, sensitivity: 'base' });
                  }).map(prac => {
                    const isSelectedForEdit = editingPracticeId === prac.id;
                    return (
                      <div 
                        key={prac.id} 
                        className={`p-3 border rounded bg-white shadow-sm d-flex justify-content-between align-items-center ${isSelectedForEdit ? 'border-primary bg-primary-subtle' : ''}`}
                      >
                        <div className="text-truncate me-2">
                          <div className="d-flex align-items-center gap-1.5 mb-0.5">
                            <strong className="text-dark text-truncate d-block" style={{ fontSize: '0.84rem' }}>{prac.title}</strong>
                            {isSelectedForEdit && (
                              <span className="badge bg-primary text-white" style={{ fontSize: '9px' }}>Editing</span>
                            )}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                            <span className="badge bg-dark-subtle text-dark-emphasis fw-bold text-uppercase" style={{ fontSize: '8px' }}>{prac.language}</span>
                            {prac.live_class_id && (
                              <span className="badge bg-secondary-subtle text-secondary-emphasis ms-1" style={{ fontSize: '8px' }}>Session Linked</span>
                            )}
                            <span className="ms-2">{prac.description || 'No description'}</span>
                          </div>
                        </div>
                        
                        <div className="d-flex gap-1.5 align-items-center flex-shrink-0">
                          <button 
                            type="button" 
                            className={`btn btn-xs ${isSelectedForEdit ? 'btn-primary' : 'btn-outline-secondary'} py-1 px-2 rounded fw-bold`}
                            style={{ fontSize: '11px' }}
                            onClick={() => handleEditPractice(prac)}
                            title="Edit Title & Container Settings"
                          >
                            <i className="bi bi-pencil me-1"></i> Edit
                          </button>
                          <button 
                            type="button" 
                            className="btn btn-xs btn-outline-primary py-1 px-2.5 rounded fw-bold"
                            style={{ fontSize: '11px' }}
                            onClick={() => handleOpenQuestionsManager(prac)}
                            title="Manage Questions & Test Cases"
                          >
                            Exercises
                          </button>
                          <button 
                            type="button" 
                            className="btn btn-link text-danger p-0 border-0 fs-6 ms-1.5"
                            onClick={() => handleDeletePractice(prac.id)}
                            title="Delete Lab"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Create / Edit Practice Form */}
        <div className="col-lg-7">
          <div className={`card border shadow-sm rounded-3 bg-white ${editingPracticeId ? 'border-primary' : ''}`}>
            <div className="card-header bg-transparent border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
              <div>
                <h6 className="fw-bold mb-0 text-dark">
                  {editingPracticeId ? 'Edit Coding Lab Container' : 'Create Coding Lab Container'}
                </h6>
                {editingPracticeId && (
                  <span className="text-primary small" style={{ fontSize: '11px' }}>
                    Editing Practice ID #{editingPracticeId}
                  </span>
                )}
              </div>
              {editingPracticeId && (
                <button 
                  type="button" 
                  className="btn btn-sm btn-outline-secondary py-1 px-2.5 rounded fw-semibold"
                  style={{ fontSize: '12px' }}
                  onClick={handleCancelEditPractice}
                >
                  <i className="bi bi-x-lg me-1"></i> Cancel
                </button>
              )}
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleCreateOrUpdatePractice}>
                <div className="row g-2 mb-3">
                  <div className="col-md-8">
                    <label className="form-label small fw-semibold text-secondary">Coding Lab Title</label>
                    <input 
                      type="text" 
                      className="form-control form-control-sm"
                      required
                      placeholder="e.g. Coding Practice - 1A"
                      value={newPractice.title}
                      onChange={(e) => setNewPractice({ ...newPractice, title: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Language Sandbox</label>
                    <select 
                      className="form-select form-select-sm"
                      value={newPractice.language}
                      onChange={(e) => setNewPractice({ ...newPractice, language: e.target.value })}
                    >
                      <option value="javascript">JavaScript (Node.js)</option>
                      <option value="python">Python 3</option>
                      <option value="web">Web Development (HTML/CSS/JS)</option>
                      <option value="cpp">C++ (GCC)</option>
                      <option value="java">Java 17</option>
                    </select>
                  </div>
                </div>

                {module.live_classes && module.live_classes.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">Assign to Session / Live Class (Optional)</label>
                    <select
                      className="form-select form-select-sm"
                      value={newPractice.live_class_id || ''}
                      onChange={(e) => setNewPractice({ ...newPractice, live_class_id: e.target.value })}
                    >
                      <option value="">-- No Specific Session (Module General) --</option>
                      {module.live_classes.map(lc => (
                        <option key={lc.id} value={lc.id}>
                          {lc.title || `Session ${lc.order_index || lc.id}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Overview Description</label>
                  <textarea 
                    className="form-control form-control-sm"
                    rows="3"
                    placeholder="Short description summarizing what concepts this coding lab will evaluate..."
                    value={newPractice.description}
                    onChange={(e) => setNewPractice({ ...newPractice, description: e.target.value })}
                  />
                </div>

                <div className="d-flex gap-2">
                  <button 
                    type="submit" 
                    className={`btn ${editingPracticeId ? 'btn-primary' : 'btn-dark'} btn-sm flex-grow-1 py-2 fw-bold`} 
                    disabled={loading}
                  >
                    {editingPracticeId ? (
                      <>
                        <i className="bi bi-check2-circle me-1.5"></i> Update Coding Lab
                      </>
                    ) : (
                      <>
                        <i className="bi bi-plus-circle me-1.5"></i> Create Coding Lab
                      </>
                    )}
                  </button>
                  {editingPracticeId && (
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary btn-sm py-2 px-3 fw-bold"
                      onClick={handleCancelEditPractice}
                      disabled={loading}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Coding Questions Manager Modal overlay */}
      {activePractice && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-dark text-white border-0 py-3">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-code-square text-success me-2"></i>
                  Coding exercises in: {activePractice.title}
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => {
                    setActivePractice(null);
                    fetchModuleData();
                  }}
                />
              </div>
              
              <div className="modal-body p-4" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                <div className="row g-4">
                  {/* Left Column: exercises list */}
                  <div className="col-md-5 border-end">
                    <h6 className="fw-bold text-dark mb-3">Exercises List ({questionsList.length})</h6>
                    {questionsList.length === 0 ? (
                      <div className="text-center py-5 text-muted small bg-light rounded border border-dashed">
                        No coding exercises compiled yet.
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2.5">
                        {questionsList.map(q => (
                          <div key={q.id} className="p-3 border rounded bg-white shadow-sm">
                            <div className="d-flex justify-content-between align-items-center mb-1.5">
                              <div className="text-truncate me-2">
                                <strong className="text-dark small d-block text-truncate">{q.title}</strong>
                                <span className="text-muted text-truncate d-block" style={{ fontSize: '10px' }}>{q.description}</span>
                              </div>
                              <div className="d-flex gap-1 flex-shrink-0">
                                <button type="button" className="btn btn-xs btn-outline-primary py-0.5 px-2 rounded" style={{ fontSize: '10px' }} onClick={() => handleStartEditQuestion(q)}>
                                  Edit
                                </button>
                                <button type="button" className="btn btn-xs btn-outline-danger border-0 p-1" onClick={() => handleDeleteQuestion(q.id)}>
                                  <i className="bi bi-trash3"></i>
                                </button>
                              </div>
                            </div>
                            {practices.length > 1 && (
                              <div className="d-flex align-items-center gap-1.5 pt-1.5 border-top">
                                <span className="text-secondary" style={{ fontSize: '10px', whiteSpace: 'nowrap' }}>
                                  <i className="bi bi-arrow-right-short"></i> Move to:
                                </span>
                                <select
                                  className="form-select form-select-sm py-0 px-1.5 text-muted"
                                  style={{ fontSize: '10px', height: '22px' }}
                                  value={q.practice_id || activePractice.id}
                                  onChange={(e) => handleMoveQuestion(q, e.target.value)}
                                >
                                  {practices.map(p => (
                                    <option key={p.id} value={p.id}>
                                      {p.title} {p.id === activePractice.id ? '(Current)' : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column: exercise add/edit editor */}
                  <div className="col-md-7">
                    <h6 className="fw-bold text-dark mb-3">
                      {editingQuestionId ? 'Modify Coding Exercise' : 'Add New Coding Exercise'}
                    </h6>
                    <form onSubmit={handleQuestionSubmit}>
                      <div className="mb-2">
                        <label className="form-label small text-secondary fw-semibold mb-0.5">Exercise Title</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          required
                          placeholder="e.g. Reverse a string value"
                          value={questionForm.title}
                          onChange={(e) => setQuestionForm({ ...questionForm, title: e.target.value })}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small text-secondary fw-semibold mb-0.5">Instructions (HTML supported)</label>
                        <textarea 
                          className="form-control form-control-sm"
                          rows="8"
                          style={{ minHeight: '180px', fontSize: '12px' }}
                          required
                          placeholder="Write problem statement, parameters constraints, and input/output expectations..."
                          value={questionForm.description}
                          onChange={(e) => setQuestionForm({ ...questionForm, description: e.target.value })}
                        />
                      </div>

                      {/* Reference / Target Design Image Section */}
                      <div className="mb-3 p-3 bg-light rounded border">
                        <div className="d-flex justify-content-between align-items-center mb-1.5">
                          <label className="form-label small text-dark fw-bold mb-0 d-flex align-items-center">
                            <i className="bi bi-image text-primary me-1.5 fs-6"></i>
                            Target Design / Reference Image (Cloudinary or Direct Upload)
                          </label>
                          {questionForm.reference_image && (
                            <button 
                              type="button" 
                              className="btn btn-xs btn-outline-primary py-0.5 px-2"
                              style={{ fontSize: '10px' }}
                              onClick={() => {
                                const imgHtml = `\n<div className="my-2"><img src="${questionForm.reference_image}" alt="Target Design" class="img-fluid rounded border shadow-sm" style="max-height: 350px;" /></div>\n`;
                                setQuestionForm(prev => ({ ...prev, description: prev.description + imgHtml }));
                                showMsg('Inserted <img> tag into instructions!', 'info');
                              }}
                            >
                              <i className="bi bi-code-slash me-1"></i>Insert into Instructions Text
                            </button>
                          )}
                        </div>

                        <div className="row g-2 align-items-center">
                          <div className="col-md-8">
                            <input 
                              type="url" 
                              className="form-control form-control-sm"
                              placeholder="Paste Cloudinary URL e.g. https://res.cloudinary.com/demo/image/upload/sample.jpg"
                              value={questionForm.reference_image || ''}
                              onChange={(e) => setQuestionForm({ ...questionForm, reference_image: e.target.value })}
                            />
                          </div>
                          <div className="col-md-4">
                            <label className="btn btn-xs btn-outline-dark w-100 py-1.5 fw-bold mb-0" style={{ cursor: 'pointer', fontSize: '11px' }}>
                              <i className="bi bi-upload me-1"></i>Upload Local Image
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="d-none"
                                onChange={async (e) => {
                                  const file = e.target.files[0];
                                  if (!file) return;
                                  const formData = new FormData();
                                  formData.append('image', file);
                                  setLoading(true);
                                  try {
                                    const res = await axios.post(`${API_URL}/api/upload-image`, formData, {
                                      headers: { ...getAuthHeaders().headers, 'Content-Type': 'multipart/form-data' }
                                    });
                                    const fullUrl = res.data.imageUrl.startsWith('/') ? `${API_URL}${res.data.imageUrl}` : res.data.imageUrl;
                                    setQuestionForm(prev => ({ ...prev, reference_image: fullUrl }));
                                    showMsg('Image uploaded successfully!');
                                  } catch (err) {
                                    console.error(err);
                                    showMsg('Failed to upload image', 'danger');
                                  } finally {
                                    setLoading(false);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>

                        {/* Live Image Preview Thumbnail in Admin Form */}
                        {questionForm.reference_image && (
                          <div className="mt-2.5 p-2 bg-white rounded border d-flex align-items-center gap-3">
                            <img 
                              src={questionForm.reference_image} 
                              alt="Reference Preview" 
                              className="rounded border shadow-sm"
                              style={{ height: '70px', width: 'auto', objectFit: 'contain', backgroundColor: '#f8f9fa' }}
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                            <div className="flex-grow-1 text-truncate">
                              <span className="badge bg-success-subtle text-success fw-bold me-2" style={{ fontSize: '9px' }}>Reference Image Linked</span>
                              <div className="text-muted small text-truncate font-monospace" style={{ fontSize: '10px' }}>{questionForm.reference_image}</div>
                            </div>
                            <button 
                              type="button" 
                              className="btn btn-xs btn-outline-danger p-1 border-0"
                              onClick={() => setQuestionForm({ ...questionForm, reference_image: '' })}
                              title="Remove reference image"
                            >
                              <i className="bi bi-x-circle-fill fs-6"></i>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="row g-2 mb-3">
                        <div className="col-md-4">
                          <label className="form-label small text-secondary fw-semibold mb-0.5">Input Format</label>
                          <input 
                            type="text" 
                            className="form-control form-control-sm"
                            placeholder="e.g. A single string s"
                            value={questionForm.input_format || ''}
                            onChange={(e) => setQuestionForm({ ...questionForm, input_format: e.target.value })}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small text-secondary fw-semibold mb-0.5">Output Format</label>
                          <input 
                            type="text" 
                            className="form-control form-control-sm"
                            placeholder="e.g. The reversed string"
                            value={questionForm.output_format || ''}
                            onChange={(e) => setQuestionForm({ ...questionForm, output_format: e.target.value })}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small text-secondary fw-semibold mb-0.5">Constraints</label>
                          <input 
                            type="text" 
                            className="form-control form-control-sm"
                            placeholder="e.g. 1 <= s.length <= 1000"
                            value={questionForm.constraints || ''}
                            onChange={(e) => setQuestionForm({ ...questionForm, constraints: e.target.value })}
                          />
                        </div>
                      </div>

                      {activePractice.language === 'web' ? (
                        <div className="border rounded p-3 mb-3 bg-light">
                          <div className="d-flex justify-content-between align-items-center mb-2.5 border-bottom pb-2">
                            <span className="small fw-bold text-dark">
                              <i className="bi bi-file-earmark-code me-1.5 text-primary"></i>
                              Web Component Files Editor
                            </span>
                            <div className="btn-group btn-group-sm">
                              {['html', 'css', 'js'].map(lang => (
                                <button
                                  key={lang}
                                  type="button"
                                  className={`btn btn-xs py-1 px-2.5 ${webFormTab === lang ? 'btn-dark text-white fw-bold' : 'btn-outline-secondary'}`}
                                  onClick={() => setWebFormTab(lang)}
                                >
                                  {lang.toUpperCase()}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="row g-2">
                            <div className="col-md-6">
                              <label className="form-label small text-secondary fw-semibold mb-0.5">Starter {webFormTab.toUpperCase()} Template</label>
                              <textarea
                                className="form-control form-control-sm font-monospace"
                                rows="14"
                                style={{ fontSize: '12px', minHeight: '300px', lineHeight: '1.4' }}
                                placeholder={
                                  webFormTab === 'html' ? '<!-- Write your HTML template here -->' :
                                  webFormTab === 'css' ? '/* Write your CSS rules here */' :
                                  '// Write your JavaScript setup here'
                                }
                                value={webInitialCodes[webFormTab]}
                                onChange={(e) => setWebInitialCodes({ ...webInitialCodes, [webFormTab]: e.target.value })}
                              />
                            </div>
                            <div className="col-md-6">
                              <label className="form-label small text-secondary fw-semibold mb-0.5">Reference Solution {webFormTab.toUpperCase()}</label>
                              <textarea
                                className="form-control form-control-sm font-monospace"
                                rows="14"
                                style={{ fontSize: '12px', minHeight: '300px', lineHeight: '1.4' }}
                                placeholder={
                                  webFormTab === 'html' ? '<!-- Write your correct HTML output -->' :
                                  webFormTab === 'css' ? '/* Write your complete CSS styles */' :
                                  '// Write your functional JS script'
                                }
                                value={webSolutionCodes[webFormTab]}
                                onChange={(e) => setWebSolutionCodes({ ...webSolutionCodes, [webFormTab]: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="row g-2 mb-3">
                          <div className="col-md-6">
                            <label className="form-label small text-secondary fw-semibold mb-0.5">Starter code template</label>
                            <textarea 
                              className="form-control form-control-sm font-monospace"
                              rows="12"
                              style={{ fontSize: '12px', minHeight: '260px', lineHeight: '1.4' }}
                              placeholder="function reverseStr(str) {\n  // your code here\n}"
                              value={questionForm.initial_code}
                              onChange={(e) => setQuestionForm({ ...questionForm, initial_code: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label small text-secondary fw-semibold mb-0.5">Reference Solution code</label>
                            <textarea 
                              className="form-control form-control-sm font-monospace"
                              rows="12"
                              style={{ fontSize: '12px', minHeight: '260px', lineHeight: '1.4' }}
                              placeholder="function reverseStr(str) {\n  return str.split('').reverse().join('');\n}"
                              value={questionForm.solution_code}
                              onChange={(e) => setQuestionForm({ ...questionForm, solution_code: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      {/* Examples list */}
                      <div className="border rounded p-3 bg-light mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <label className="form-label small fw-bold text-dark mb-0">Example Cases (LeetCode-Style)</label>
                          <button type="button" className="btn btn-xs btn-outline-primary fw-bold py-0.5 px-2" style={{ fontSize: '10px' }} onClick={handleAddExample}>
                            + Add Example
                          </button>
                        </div>
                        
                        <div className="d-flex flex-column gap-2.5" style={{ maxHeight: '260px', overflowY: 'auto' }}>
                          {examples.map((ex, exIdx) => (
                            <div key={exIdx} className="bg-white p-2 rounded border border-light position-relative">
                              <div className="row g-2 mb-2">
                                <div className="col-md-6">
                                  <label className="text-secondary mb-0.5 d-block" style={{ fontSize: '9px', fontWeight: '600' }}>Example Input</label>
                                  <textarea 
                                    rows={2}
                                    className="form-control form-control-sm font-monospace" 
                                    placeholder="Input (e.g. str = 'hello' or multi-line)"
                                    style={{ fontSize: '11px', resize: 'vertical' }}
                                    value={ex.input}
                                    onChange={(e) => handleExampleChange(exIdx, 'input', e.target.value)}
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="text-secondary mb-0.5 d-block" style={{ fontSize: '9px', fontWeight: '600' }}>Example Output</label>
                                  <textarea 
                                    rows={2}
                                    className="form-control form-control-sm font-monospace" 
                                    placeholder="Output (e.g. 'olleh' or multi-line)"
                                    style={{ fontSize: '11px', resize: 'vertical' }}
                                    value={ex.output}
                                    onChange={(e) => handleExampleChange(exIdx, 'output', e.target.value)}
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="text-secondary mb-0.5 d-block" style={{ fontSize: '9px', fontWeight: '600' }}>Explanation (Optional)</label>
                                <div className="d-flex gap-2 align-items-start">
                                  <textarea 
                                    rows={1}
                                    className="form-control form-control-sm flex-grow-1" 
                                    placeholder="Explain why this output is generated..."
                                    style={{ fontSize: '11px', resize: 'vertical' }}
                                    value={ex.explanation}
                                    onChange={(e) => handleExampleChange(exIdx, 'explanation', e.target.value)}
                                  />
                                  <button type="button" className="btn btn-link text-danger p-0 ms-1 mt-1" onClick={() => handleRemoveExample(exIdx)}>
                                    <i className="bi bi-trash"></i>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Test cases list */}
                      <div className="border rounded p-3 bg-light mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <label className="form-label small fw-bold text-dark mb-0">Test Cases Configuration</label>
                          <button type="button" className="btn btn-xs btn-outline-success fw-bold py-0.5 px-2" style={{ fontSize: '10px' }} onClick={handleAddTestCase}>
                            + Add Case
                          </button>
                        </div>
                        
                        <div className="d-flex flex-column gap-2" style={{ maxHeight: '260px', overflowY: 'auto' }}>
                          {testCases.map((tc, tcIdx) => (
                            <div key={tcIdx} className="bg-white p-2 rounded border border-light position-relative">
                              <div className="row g-2 align-items-start">
                                <div className="col-md-5">
                                  <label className="text-secondary mb-0.5 d-block" style={{ fontSize: '9px', fontWeight: '600' }}>Input</label>
                                  <textarea 
                                    rows={2}
                                    className="form-control form-control-sm font-monospace" 
                                    placeholder="Input (e.g. 'hello' or multi-line)"
                                    style={{ fontSize: '11px', resize: 'vertical' }}
                                    value={tc.input}
                                    onChange={(e) => handleTestCaseChange(tcIdx, 'input', e.target.value)}
                                  />
                                </div>
                                <div className="col-md-4">
                                  <label className="text-secondary mb-0.5 d-block" style={{ fontSize: '9px', fontWeight: '600' }}>Expected Output</label>
                                  <textarea 
                                    rows={2}
                                    className="form-control form-control-sm font-monospace" 
                                    placeholder="Expected Output (e.g. 'olleh' or multi-line)"
                                    style={{ fontSize: '11px', resize: 'vertical' }}
                                    value={tc.expected}
                                    onChange={(e) => handleTestCaseChange(tcIdx, 'expected', e.target.value)}
                                  />
                                </div>
                                <div className="col-md-2 text-center pt-3">
                                  <div className="form-check d-inline-block">
                                    <input 
                                      className="form-check-input" 
                                      type="checkbox" 
                                      id={`pub-${tcIdx}`}
                                      checked={tc.is_public !== false}
                                      onChange={(e) => handleTestCaseChange(tcIdx, 'is_public', e.target.checked)}
                                    />
                                    <label className="form-check-label text-muted" htmlFor={`pub-${tcIdx}`} style={{ fontSize: '10px' }}>Public</label>
                                  </div>
                                </div>
                                <div className="col-md-1 text-end pt-3">
                                  <button type="button" className="btn btn-link text-danger p-0" onClick={() => handleRemoveTestCase(tcIdx)}>
                                    <i className="bi bi-trash"></i>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="d-flex gap-2 justify-content-end">
                        <button type="submit" className={`btn btn-sm ${editingQuestionId ? 'btn-primary' : 'btn-success'} fw-bold px-4`} disabled={loading}>
                          {editingQuestionId ? 'Save Exercise Changes' : 'Compile Exercise'}
                        </button>
                        {editingQuestionId && (
                          <button type="button" className="btn btn-sm btn-outline-secondary px-3" onClick={() => {
                            setEditingQuestionId(null);
                            setQuestionForm({ 
                              title: '', 
                              description: '', 
                              initial_code: '', 
                              solution_code: '',
                              input_format: '',
                              output_format: '',
                              constraints: ''
                            });
                            setTestCases([{ input: '', expected: '', is_public: true }]);
                            setExamples([{ input: '', output: '', explanation: '' }]);
                          }}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-top bg-light py-2 px-3 justify-content-end">
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary fw-bold px-4" 
                  onClick={() => {
                    setActivePractice(null);
                    fetchModuleData();
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleCodingLabs;
