import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const ModuleAssessments = () => {
  const { courseId, moduleId } = useParams();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Data State
  const [module, setModule] = useState(null);
  const [assessments, setAssessments] = useState([]);

  // Form State for creating assessment
  const [newAssessment, setNewAssessment] = useState({
    title: '',
    duration: '30 mins',
    difficulty: 'Beginner',
    questions: 10,
    icon: 'bi-journal-check',
    color: 'primary'
  });
  const [editingId, setEditingId] = useState(null);

  // Assessment Questions Manager overlay states
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [questionsList, setQuestionsList] = useState([]);
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctOption: 0,
    explanation: ''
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
        setAssessments(activeMod.assessments || []);
      }
    } catch (err) {
      console.error(err);
      showMsg('Failed to load module assessments data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModuleData();
  }, [courseId, moduleId]);

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await axios.put(
          `${API_URL}/api/assessments/${editingId}`,
          {
            ...newAssessment,
            module_id: parseInt(moduleId)
          },
          getAuthHeaders()
        );
        showMsg('Assessment updated successfully!');
        setEditingId(null);
      } else {
        await axios.post(
          `${API_URL}/api/courses/${courseId}/assessments`,
          {
            ...newAssessment,
            module_id: parseInt(moduleId)
          },
          getAuthHeaders()
        );
        showMsg('Assessment created successfully!');
      }
      setNewAssessment({
        title: '',
        duration: '30 mins',
        difficulty: 'Beginner',
        questions: 10,
        icon: 'bi-journal-check',
        color: 'primary'
      });
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg(editingId ? 'Failed to update assessment' : 'Failed to create assessment', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAssessment = async (id) => {
    if (!window.confirm('Delete this assessment and all its questions?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/assessments/${id}`, getAuthHeaders());
      showMsg('Assessment deleted successfully!');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete assessment', 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Assessment Questions operations
  const handleOpenQuestionsManager = async (asm) => {
    setActiveAssessment(asm);
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/assessments/${asm.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to fetch assessment questions', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestion.question.trim() || !newQuestion.optionA.trim() || !newQuestion.optionB.trim()) {
      showMsg('Question text and options A/B are required.', 'warning');
      return;
    }

    setLoading(true);
    const options = [newQuestion.optionA, newQuestion.optionB, newQuestion.optionC, newQuestion.optionD].filter(Boolean);
    try {
      await axios.post(
        `${API_URL}/api/assessments/${activeAssessment.id}/questions`,
        {
          question: newQuestion.question,
          options,
          correct_option: newQuestion.correctOption,
          explanation: newQuestion.explanation
        },
        getAuthHeaders()
      );
      showMsg('Question added successfully!');
      setNewQuestion({
        question: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOption: 0,
        explanation: ''
      });
      
      // Reload questions
      const res = await axios.get(`${API_URL}/api/assessments/${activeAssessment.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to add question', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/questions/${id}`, getAuthHeaders());
      showMsg('Question deleted successfully!');
      
      // Reload questions
      const res = await axios.get(`${API_URL}/api/assessments/${activeAssessment.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete question', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateQuestions = async () => {
    if (!activeAssessment) return;
    if (!window.confirm('Auto-regenerate MCQs for this assessment based on the module cheat sheet? This will replace current questions with topic-accurate MCQs.')) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/assessments/${activeAssessment.id}/regenerate-questions`, {}, getAuthHeaders());
      setQuestionsList(res.data.questions || []);
      showMsg('Questions regenerated successfully based on cheat sheet topic!');
    } catch (err) {
      console.error(err);
      showMsg('Failed to regenerate questions', 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!module) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading Module Assessments...</span>
        </div>
        <p className="mt-2 text-muted small">Loading Module Assessments...</p>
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
        <span className="badge bg-danger rounded-pill mb-1.5 uppercase text-xs fw-semibold font-monospace tracking-wide">
          Module Assessments Manager
        </span>
        <h3 className="fw-bold mb-1 text-dark">{module.title}</h3>
        <p className="text-muted small mb-0">Create graded quiz checkpoints, set duration timers, specify difficulty levels, and compile multiple-choice questionnaires.</p>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show mb-4`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      <div className="row g-4">
        {/* LEFT COLUMN: Assessments List */}
        <div className="col-lg-5">
          <div className="card border shadow-sm rounded-3 bg-white">
            <div className="card-header bg-transparent border-bottom py-3 px-4">
              <h6 className="fw-bold mb-0 text-dark">Configured Assessments ({assessments.length})</h6>
            </div>
            <div className="card-body p-4" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              {assessments.length === 0 ? (
                <div className="text-center py-5 text-muted small">
                  <i className="bi bi-clipboard-check-fill display-6 d-block mb-3 text-secondary"></i>
                  No assessments configured yet.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {assessments.map(asm => (
                    <div key={asm.id} className="p-3 border rounded bg-white shadow-sm d-flex justify-content-between align-items-center">
                      <div className="text-truncate me-2">
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <i className={`bi ${asm.icon || 'bi-journal-check'} text-${asm.color || 'primary'} fs-5`}></i>
                          <strong className="text-dark text-truncate" style={{ fontSize: '0.84rem' }}>{asm.title}</strong>
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                          <span>{asm.difficulty} &bull; {asm.duration}</span>
                          <span className="ms-2 badge bg-secondary-subtle text-secondary" style={{ fontSize: '9px' }}>
                            {asm.actual_questions_count || 0} / {asm.questions} Qs compiled
                          </span>
                        </div>
                      </div>
                      
                      <div className="d-flex gap-1.5 align-items-center">
                        <button 
                          type="button" 
                          className="btn btn-xs btn-outline-primary py-1 px-2.5 rounded fw-bold"
                          style={{ fontSize: '11px' }}
                          onClick={() => handleOpenQuestionsManager(asm)}
                        >
                          Questions ({asm.actual_questions_count || 0})
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-xs btn-outline-info py-1 px-2.5 rounded fw-bold d-flex align-items-center gap-1 ms-1"
                          style={{ fontSize: '11px' }}
                          onClick={() => {
                            setEditingId(asm.id);
                            setNewAssessment({
                              title: asm.title,
                              duration: asm.duration,
                              difficulty: asm.difficulty,
                              questions: asm.questions,
                              icon: asm.icon || 'bi-journal-check',
                              color: asm.color || 'primary'
                            });
                          }}
                        >
                          <i className="bi bi-pencil-square"></i> Edit
                        </button>
                        <button 
                          type="button" 
                          className="btn btn-link text-danger p-0 border-0 fs-6 ms-2"
                          onClick={() => handleDeleteAssessment(asm.id)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Create Assessment Form */}
        <div className="col-lg-7">
          <div className="card border shadow-sm rounded-3 bg-white">
            <div className="card-header bg-transparent border-bottom py-3 px-4">
              <h6 className="fw-bold mb-0 text-dark">{editingId ? "Edit Quiz Assessment" : "Create Quiz Assessment"}</h6>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleCreateAssessment}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Assessment Title</label>
                  <input 
                    type="text" 
                    className="form-control form-control-sm"
                    required
                    placeholder="e.g. Flexbox Layout Checkpoint Quiz"
                    value={newAssessment.title}
                    onChange={(e) => setNewAssessment({ ...newAssessment, title: e.target.value })}
                  />
                </div>
                
                <div className="row g-2 mb-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Duration Limit</label>
                    <input 
                      type="text" 
                      className="form-control form-control-sm"
                      required
                      placeholder="e.g. 30 mins"
                      value={newAssessment.duration}
                      onChange={(e) => setNewAssessment({ ...newAssessment, duration: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Target Qs Limit</label>
                    <input 
                      type="number" 
                      className="form-control form-control-sm"
                      required
                      min="1"
                      value={newAssessment.questions}
                      onChange={(e) => setNewAssessment({ ...newAssessment, questions: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Difficulty</label>
                    <select 
                      className="form-select form-select-sm"
                      value={newAssessment.difficulty}
                      onChange={(e) => setNewAssessment({ ...newAssessment, difficulty: e.target.value })}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>



                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary btn-sm flex-grow-1 py-2 fw-bold" disabled={loading}>
                    {editingId ? "Update Assessment Quiz" : "Create Assessment Quiz"}
                  </button>
                  {editingId && (
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary btn-sm py-2 fw-bold"
                      onClick={() => {
                        setEditingId(null);
                        setNewAssessment({
                          title: '',
                          duration: '30 mins',
                          difficulty: 'Beginner',
                          questions: 10,
                          icon: 'bi-journal-check',
                          color: 'primary'
                        });
                      }}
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

      {/* Questions Manager Modal overlay */}
      {activeAssessment && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-dark text-white border-0 py-3">
                <div className="d-flex align-items-center justify-content-between w-100 me-3">
                  <h5 className="modal-title fw-bold mb-0">
                    <i className="bi bi-gear-wide-connected text-primary me-2"></i>
                    Manage Questions: {activeAssessment.title}
                  </h5>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-info rounded-pill px-3 py-1 fw-semibold d-flex align-items-center gap-1.5 ms-auto"
                    onClick={handleRegenerateQuestions}
                    title="Regenerate MCQs automatically based on Module Cheat Sheet content"
                  >
                    <i className="bi bi-magic text-info-emphasis"></i> Auto-Generate MCQs
                  </button>
                </div>
                <button 
                  type="button" 
                  className="btn-close btn-close-white ms-0" 
                  onClick={() => {
                    setActiveAssessment(null);
                    fetchModuleData();
                  }}
                />
              </div>
              <div className="modal-body p-4" style={{ maxHeight: '550px', overflowY: 'auto' }}>
                
                {/* Compiled Questions list */}
                <div className="mb-4">
                  <h6 className="fw-bold text-dark border-bottom pb-2">Compiled Questions ({questionsList.length})</h6>
                  {questionsList.length === 0 ? (
                    <div className="text-center py-4 text-muted small bg-light rounded border border-dashed">
                      No questions added yet. Use the form below to add questions.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {questionsList.map((q, qIdx) => {
                        const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || "[]");
                        return (
                          <div key={q.id} className="p-3 border rounded bg-white shadow-sm position-relative">
                            <button 
                              type="button" 
                              className="btn btn-link text-danger p-0 border-0 position-absolute" 
                              style={{ top: '15px', right: '15px' }}
                              onClick={() => handleDeleteQuestion(q.id)}
                            >
                              <i className="bi bi-trash3-fill"></i>
                            </button>
                            <div className="fw-bold text-dark mb-2 pr-4" style={{ fontSize: '0.84rem' }}>
                              Q{qIdx + 1}. {q.question}
                            </div>
                            <div className="row g-2">
                              {opts.map((opt, optIdx) => (
                                <div key={optIdx} className="col-md-6">
                                  <div className={`p-2 rounded border text-start small ${q.correct_option === optIdx ? 'bg-success bg-opacity-10 border-success text-success fw-bold' : 'bg-white border-light text-secondary'}`}>
                                    <span className="me-1.5">{String.fromCharCode(65 + optIdx)}.</span> {opt}
                                    {q.correct_option === optIdx && <span className="badge bg-success ms-2"><i className="bi bi-check-lg"></i> Correct</span>}
                                  </div>
                                </div>
                              ))}
                            </div>
                            {q.explanation && (
                              <div className="mt-2.5 p-2 bg-light rounded text-start text-secondary border-start border-info border-3" style={{ fontSize: '11.5px' }}>
                                <strong className="text-info"><i className="bi bi-info-circle-fill me-1"></i>Explanation:</strong> {q.explanation}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Add new question form */}
                <div className="bg-light p-3.5 rounded border">
                  <h6 className="fw-bold text-dark mb-3"><i className="bi bi-plus-circle me-1.5 text-primary"></i>Add a New Question</h6>
                  <form onSubmit={handleAddQuestion}>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary">Question Text</label>
                      <input 
                        type="text" 
                        className="form-control form-control-sm"
                        required
                        placeholder="Type question text..."
                        value={newQuestion.question}
                        onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                      />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-0.5" style={{ fontSize: '10px' }}>Option A</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          required
                          placeholder="Option A choice"
                          value={newQuestion.optionA}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionA: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-0.5" style={{ fontSize: '10px' }}>Option B</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          required
                          placeholder="Option B choice"
                          value={newQuestion.optionB}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionB: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-0.5" style={{ fontSize: '10px' }}>Option C</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          placeholder="Option C choice (Optional)"
                          value={newQuestion.optionC}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionC: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted mb-0.5" style={{ fontSize: '10px' }}>Option D</label>
                        <input 
                          type="text" 
                          className="form-control form-control-sm"
                          placeholder="Option D choice (Optional)"
                          value={newQuestion.optionD}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionD: e.target.value })}
                        />
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary">Explanation (Correct Answer)</label>
                      <textarea 
                        className="form-control form-control-sm"
                        rows="2"
                        placeholder="Explain why the correct option is the right answer (displayed to students after submission)..."
                        value={newQuestion.explanation || ''}
                        onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                      />
                    </div>
                    
                    <div className="d-flex justify-content-between align-items-center border-top pt-3">
                      <div className="d-flex align-items-center gap-2">
                        <span className="small text-secondary fw-semibold">Correct Option:</span>
                        <select 
                          className="form-select form-select-sm"
                          style={{ width: '120px' }}
                          value={newQuestion.correctOption}
                          onChange={(e) => setNewQuestion({ ...newQuestion, correctOption: parseInt(e.target.value) })}
                        >
                          <option value={0}>Option A</option>
                          <option value={1}>Option B</option>
                          <option value={2}>Option C</option>
                          <option value={3}>Option D</option>
                        </select>
                      </div>
                      <button type="submit" className="btn btn-sm btn-primary fw-bold px-4" disabled={loading}>
                        Add Question
                      </button>
                    </div>
                  </form>
                </div>
              </div>
              <div className="modal-footer border-top bg-light py-2 px-3 justify-content-end">
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary fw-bold px-4" 
                  onClick={() => {
                    setActiveAssessment(null);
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

export default ModuleAssessments;
