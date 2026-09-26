import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const Assessments = () => {
  const apiUrl = (import.meta.env.VITE_API_URL || 'https://next-gen-3v3l.onrender.com').replace(/\/+$/, '');

  // Global Page States
  const [assessments, setAssessments] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [globalRank, setGlobalRank] = useState(1500);

  // Active Quiz Simulator States
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionIndex: optionIndex }
  
  // Timer States
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const timerRef = useRef(null);

  // Result States
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [newRank, setNewRank] = useState(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    if (!token || token === 'null' || token === 'undefined') return {};
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Load User Rank and API Data on Mount
  useEffect(() => {
    updateRankFromLocalStorage();
    loadDashboardData();

    // Listen for auth changes to update rank dynamically
    const handleAuthChange = () => updateRankFromLocalStorage();
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  const updateRankFromLocalStorage = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (user?.rank) {
        setGlobalRank(user.rank);
      }
    } catch (e) {
      console.error('Error parsing user from localStorage:', e);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch available assessments
      const assessmentsRes = await axios.get(`${apiUrl}/api/assessments`);
      setAssessments(assessmentsRes.data || []);

      // Fetch user attempts
      const attemptsRes = await axios.get(`${apiUrl}/api/assessments/attempts`, getHeaders());
      setAttempts(attemptsRes.data || []);
    } catch (err) {
      console.error('Error loading assessments dashboard:', err);
      setError('Could not load assessments data. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  // Timer Countdown Effect
  useEffect(() => {
    if (activeQuiz && !quizCompleted && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            // Auto-submit when timer runs out
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeQuiz, quizCompleted, timeLeft]);

  // Start Assessment Quiz Session
  const handleStartQuiz = async (assessment) => {
    setLoadingQuestions(true);
    setActiveQuiz(assessment);
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setQuizCompleted(false);
    setQuizScore(null);
    setNewRank(null);

    // Parse duration: e.g. "60 mins" -> 60, "45" -> 45
    const minsMatch = assessment.duration ? assessment.duration.match(/\d+/) : null;
    const minutes = minsMatch ? parseInt(minsMatch[0]) : 30;
    setTimeLeft(minutes * 60);

    try {
      const questionsRes = await axios.get(`${apiUrl}/api/assessments/${assessment.id}/questions`);
      setQuizQuestions(questionsRes.data || []);
    } catch (err) {
      console.error('Error fetching quiz questions:', err);
      alert('Failed to load questions for this assessment. Please check back later.');
      setActiveQuiz(null);
    } finally {
      setLoadingQuestions(false);
    }
  };

  // Select Option Handler
  const handleSelectOption = (optionIndex) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestionIndex]: optionIndex
    }));
  };

  // Auto-Submit wrapper (handles alerts if timer runs out)
  const handleAutoSubmit = () => {
    alert('Time has expired! Submitting your answers automatically.');
    submitQuizAnswers();
  };

  // Submit Quiz Session
  const submitQuizAnswers = async () => {
    if (!activeQuiz) return;
    if (timerRef.current) clearInterval(timerRef.current);

    // Calculate score
    let correctCount = 0;
    quizQuestions.forEach((q, idx) => {
      // Handle correct_option which is either correct_option (new) or correct (old fallback)
      const correctIdx = q.correct_option !== undefined ? q.correct_option : q.correct;
      if (selectedAnswers[idx] === correctIdx) {
        correctCount++;
      }
    });

    const percentage = quizQuestions.length > 0 ? Math.round((correctCount / quizQuestions.length) * 100) : 0;
    setQuizScore(percentage);
    setQuizCompleted(true);

    try {
      const res = await axios.post(
        `${apiUrl}/api/assessments/${activeQuiz.id}/attempt`,
        {
          score: correctCount,
          total_questions: quizQuestions.length
        },
        getHeaders()
      );

      // Save new rank to localStorage & update global components
      const user = JSON.parse(localStorage.getItem('user')) || {};
      user.rank = res.data.newRank;
      localStorage.setItem('user', JSON.stringify(user));
      setNewRank(res.data.newRank);
      setGlobalRank(res.data.newRank);

      window.dispatchEvent(new Event('authChange'));
    } catch (err) {
      console.error('Failed to submit attempt to backend:', err);
    }
  };

  // Close Simulator and Return to Dashboard
  const handleCloseQuiz = () => {
    setActiveQuiz(null);
    setQuizQuestions([]);
    setSelectedAnswers({});
    setQuizCompleted(false);
    setQuizScore(null);
    setNewRank(null);
    loadDashboardData(); // Refetch attempts to update scores
  };

  // Helper to format remaining seconds into MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Helper to get attempt stats for an assessment
  const getAssessmentStats = (assessmentId) => {
    const assessmentAttempts = attempts.filter(att => att.assessment_id === assessmentId);
    if (assessmentAttempts.length === 0) {
      return { status: 'Not Started', score: null, badgeClass: 'bg-secondary bg-opacity-10 text-secondary border-secondary border-opacity-25' };
    }
    
    // Find best attempt
    const bestAttempt = assessmentAttempts.reduce((max, att) => {
      const pct = Math.round((att.score / att.total_questions) * 100);
      return pct > max ? pct : max;
    }, 0);

    const isPassed = bestAttempt >= 70;
    return {
      status: isPassed ? 'Passed' : 'Completed',
      score: bestAttempt,
      badgeClass: isPassed 
        ? 'bg-success bg-opacity-10 text-success border-success border-opacity-25'
        : 'bg-warning bg-opacity-10 text-warning border-warning border-opacity-25'
    };
  };

  // Render Loader
  if (loading && assessments.length === 0) {
    return (
      <div className="container py-5 mt-5 text-center">
        <div className="spinner-border text-primary my-5" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-secondary">Fetching assessments and history...</p>
      </div>
    );
  }

  return (
    <div className="container py-5 mt-4">
      {styleRules}

      {/* ---------------- DASHBOARD VIEW ---------------- */}
      {!activeQuiz && (
        <>
          <div className="mb-5 text-start">
            <h1 className="display-5 fw-bold mb-2 text-dark">My Assessments</h1>
            <p className="lead text-secondary mb-0">Test your expertise and master key modules.</p>
          </div>

          {error && (
            <div className="alert alert-danger border d-flex align-items-center gap-2 mb-4" role="alert">
              <i className="bi bi-exclamation-triangle-fill fs-5"></i>
              <div>{error}</div>
            </div>
          )}

          {assessments.length === 0 ? (
            <div className="card text-center p-5 border rounded-4 bg-light shadow-sm">
              <div className="card-body py-4">
                <i className="bi bi-journal-x text-secondary display-3 mb-3"></i>
                <h4 className="fw-bold text-dark mb-2">No Assessments Available</h4>
                <p className="text-secondary mb-0">Use the admin panel to publish assessments and quizzes first.</p>
              </div>
            </div>
          ) : (
            <div className="row g-4">
              {assessments.map(assessment => {
                const stats = getAssessmentStats(assessment.id);
                return (
                  <div className="col-lg-6" key={assessment.id}>
                    <div className="card border-0 shadow-sm hover-card h-100 position-relative overflow-hidden" style={{ borderRadius: '16px', border: '1px solid rgba(0,0,0,0.06)' }}>
                      <div className="card-body p-4 d-flex flex-column justify-content-between">
                        <div>
                          {/* Card Header Info */}
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <span className={`badge rounded-pill border py-1.5 px-3 fw-semibold text-uppercase ${
                              assessment.difficulty === 'Beginner' 
                                ? 'bg-light text-dark border-secondary border-opacity-25' 
                                : assessment.difficulty === 'Intermediate' 
                                ? 'bg-primary bg-opacity-10 text-primary border-primary border-opacity-25' 
                                : 'bg-dark text-white border-secondary'
                            }`} style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                              {assessment.difficulty}
                            </span>
                            
                            <span className={`badge rounded-pill border py-1.5 px-3 fw-bold ${stats.badgeClass}`} style={{ fontSize: '0.75rem' }}>
                              {stats.status} {stats.score !== null && `(${stats.score}%)`}
                            </span>
                          </div>

                          <div className="d-flex gap-3 align-items-start mb-4">
                            <div className="bg-primary bg-opacity-10 rounded-circle p-3 d-flex align-items-center justify-content-center text-primary" style={{ width: '55px', height: '55px' }}>
                              <i className={`bi ${assessment.icon || 'bi-journal-check'} fs-3`}></i>
                            </div>
                            <div className="text-truncate">
                              <h4 className="fw-bold text-dark mb-1 text-truncate" title={assessment.title}>{assessment.title}</h4>
                              <p className="text-muted small mb-0">Module-based evaluation test</p>
                            </div>
                          </div>

                          {/* Quick Info Grid */}
                          <div className="row g-3 mb-4">
                            <div className="col-6">
                              <div className="bg-light rounded-3 p-2.5 text-center border border-light">
                                <div className="text-muted small mb-0.5" style={{ fontSize: '0.75rem' }}><i className="bi bi-list-ol me-1 text-primary"></i> Questions</div>
                                <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{assessment.questions} Questions</div>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="bg-light rounded-3 p-2.5 text-center border border-light">
                                <div className="text-muted small mb-0.5" style={{ fontSize: '0.75rem' }}><i className="bi bi-stopwatch me-1 text-primary"></i> Time Limit</div>
                                <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{assessment.duration}</div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <button 
                          className="btn btn-outline-dark btn-modern w-100 fw-bold py-2.5"
                          style={{ borderRadius: '10px' }}
                          onClick={() => handleStartQuiz(assessment)}
                        >
                          {stats.status === 'Not Started' ? 'Start Test' : 'Retake Test'} <i className="bi bi-arrow-right-circle ms-2"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ---------------- ACTIVE QUIZ SIMULATOR VIEW ---------------- */}
      {activeQuiz && (
        <div className="row justify-content-center">
          <div className="col-xl-10">
            <div className="card shadow-lg border-0 bg-white" style={{ borderRadius: '20px', overflow: 'hidden' }}>
              
              {/* Simulator Header */}
              <div className="card-header bg-dark text-white p-4 border-0 d-flex justify-content-between align-items-center">
                <div>
                  <span className="badge bg-primary text-white text-uppercase px-2.5 py-1 mb-2 fw-semibold" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>
                    Assessment Mode
                  </span>
                  <h5 className="fw-bold text-white mb-0">{activeQuiz.title}</h5>
                </div>
                
                {!quizCompleted && (
                  <div className={`d-flex align-items-center gap-2 px-3 py-1.5 rounded-3 fw-bold border ${
                    timeLeft < 60 ? 'border-danger text-danger bg-danger bg-opacity-10 flash-animation' : 'border-secondary text-light bg-dark'
                  }`}>
                    <i className="bi bi-alarm-fill fs-5"></i>
                    <span style={{ fontFamily: 'monospace', fontSize: '1.15rem' }}>{formatTime(timeLeft)}</span>
                  </div>
                )}

                {quizCompleted && (
                  <button className="btn btn-sm btn-outline-light fw-bold px-3 py-1.5" onClick={handleCloseQuiz}>
                    <i className="bi bi-x-circle me-1"></i> Close Review
                  </button>
                )}
              </div>

              {/* Loader during question retrieval */}
              {loadingQuestions && (
                <div className="card-body text-center py-5">
                  <div className="spinner-border text-primary my-4" role="status"></div>
                  <p className="text-secondary">Retrieving quiz database...</p>
                </div>
              )}

              {/* No Questions Found Fallback */}
              {!loadingQuestions && quizQuestions.length === 0 && (
                <div className="card-body text-center py-5">
                  <i className="bi bi-exclamation-octagon-fill text-warning display-4 mb-3"></i>
                  <h5 className="fw-bold text-dark">No Questions Configured</h5>
                  <p className="text-muted small mb-4">No questions are published for this assessment yet.</p>
                  <button className="btn btn-dark btn-sm px-4 fw-bold" onClick={handleCloseQuiz}>
                    Back to Dashboard
                  </button>
                </div>
              )}

              {/* Active Quiz Body */}
              {!loadingQuestions && quizQuestions.length > 0 && (
                <div className="card-body p-0">
                  
                  {/* Simulator In-Progress State */}
                  {!quizCompleted && (
                    <div className="row g-0">
                      
                      {/* Left: Current Question Area */}
                      <div className="col-lg-8 p-4 quiz-questions-col d-flex flex-column justify-content-between" style={{ minHeight: '450px' }}>
                        <div>
                          {/* Progress bar */}
                          <div className="mb-4">
                            <div className="d-flex justify-content-between text-muted small fw-semibold mb-1">
                              <span>Question {currentQuestionIndex + 1} of {quizQuestions.length}</span>
                              <span>{Math.round(((currentQuestionIndex + 1) / quizQuestions.length) * 100)}% Complete</span>
                            </div>
                            <div className="progress" style={{ height: '6px', borderRadius: '3px' }}>
                              <div 
                                className="progress-bar bg-primary" 
                                role="progressbar" 
                                style={{ width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Question Text */}
                          <div className="question-block mb-4">
                            <h5 className="fw-bold text-dark leading-relaxed mb-4">
                              {quizQuestions[currentQuestionIndex].question}
                            </h5>
                          </div>

                          {/* Options List */}
                          <div className="options-block d-flex flex-column gap-2.5">
                            {(() => {
                              const q = quizQuestions[currentQuestionIndex];
                              const opts = Array.isArray(q.options) 
                                ? q.options 
                                : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                              
                              return opts.map((opt, optIdx) => (
                                <button
                                  key={optIdx}
                                  type="button"
                                  className={`quiz-option-btn d-flex align-items-center gap-3 p-3 text-start border transition ${
                                    selectedAnswers[currentQuestionIndex] === optIdx ? 'selected' : ''
                                  }`}
                                  onClick={() => handleSelectOption(optIdx)}
                                >
                                  <div className={`option-check-circle rounded-circle border d-flex align-items-center justify-content-center flex-shrink-0 ${
                                    selectedAnswers[currentQuestionIndex] === optIdx 
                                      ? 'border-white bg-white text-primary' 
                                      : 'border-secondary bg-light text-muted'
                                  }`} style={{ width: '22px', height: '22px' }}>
                                    {selectedAnswers[currentQuestionIndex] === optIdx && <i className="bi bi-check-lg" style={{ fontSize: '0.75rem', strokeWidth: 3 }}></i>}
                                  </div>
                                  <span style={{ fontSize: '0.92rem' }}>{opt}</span>
                                </button>
                              ));
                            })()}
                          </div>
                        </div>

                        {/* Bottom Navigation Buttons */}
                        <div className="d-flex justify-content-between align-items-center border-top border-light pt-4 mt-5">
                          <button
                            type="button"
                            className="btn btn-outline-secondary px-4 py-2 fw-semibold d-flex align-items-center gap-2"
                            disabled={currentQuestionIndex === 0}
                            onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                            style={{ borderRadius: '8px' }}
                          >
                            <i className="bi bi-chevron-left"></i> Previous
                          </button>

                          {currentQuestionIndex < quizQuestions.length - 1 ? (
                            <button
                              type="button"
                              className="btn btn-primary px-4 py-2 fw-bold d-flex align-items-center gap-2"
                              onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                              style={{ borderRadius: '8px' }}
                            >
                              Next <i className="bi bi-chevron-right"></i>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-success px-5 py-2 fw-bold"
                              onClick={submitQuizAnswers}
                              disabled={Object.keys(selectedAnswers).length === 0}
                              style={{ borderRadius: '8px' }}
                            >
                              Submit Assessment
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right: Question Navigation Matrix Sidebar */}
                      <div className="col-lg-4 p-4 bg-light bg-opacity-50">
                        <h6 className="fw-bold text-dark mb-3">Question Navigator</h6>
                        <div className="d-flex flex-wrap gap-2.5 mb-4">
                          {quizQuestions.map((_, idx) => {
                            const isCurrent = idx === currentQuestionIndex;
                            const isAnswered = selectedAnswers[idx] !== undefined;
                            
                            let btnClass = 'border-secondary border-opacity-20 text-secondary bg-white';
                            if (isCurrent) {
                              btnClass = 'bg-primary text-white border-primary fw-bold';
                            } else if (isAnswered) {
                              btnClass = 'border-primary border-opacity-50 text-primary bg-primary bg-opacity-10 fw-semibold';
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                className={`btn rounded-3 d-flex align-items-center justify-content-center p-0 border transition ${btnClass}`}
                                style={{ width: '40px', height: '40px', fontSize: '0.85rem' }}
                                onClick={() => setCurrentQuestionIndex(idx)}
                              >
                                {idx + 1}
                              </button>
                            );
                          })}
                        </div>

                        {/* Legend */}
                        <div className="border-top border-light pt-3">
                          <h6 className="fw-bold text-dark small mb-2.5">Status Legend</h6>
                          <div className="d-flex flex-column gap-2 small">
                            <div className="d-flex align-items-center gap-2">
                              <div className="rounded bg-primary" style={{ width: '12px', height: '12px' }}></div>
                              <span className="text-secondary">Current Question</span>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <div className="rounded bg-primary bg-opacity-20 border border-primary border-opacity-50" style={{ width: '12px', height: '12px' }}></div>
                              <span className="text-secondary">Answered Question</span>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <div className="rounded bg-white border border-secondary border-opacity-25" style={{ width: '12px', height: '12px' }}></div>
                              <span className="text-secondary">Unanswered Question</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Simulator Completed Results State */}
                  {quizCompleted && (
                    <div className="p-4 p-md-5">
                      
                      {/* Results Hero Section */}
                      <div className="text-center py-4 border-bottom border-light">
                        <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3 bg-success bg-opacity-10 text-success" style={{ width: '85px', height: '85px' }}>
                          <i className="bi bi-patch-check-fill display-3"></i>
                        </div>
                        <h2 className="fw-bold text-dark mb-1">Assessment Completed!</h2>
                        <p className="text-secondary lead mb-4">Your score has been successfully computed and logged.</p>
                        
                        <div className="my-3 text-center" style={{ maxWidth: '400px', margin: '0 auto' }}>
                          <div className="bg-light p-3.5 border rounded-4 shadow-sm">
                            <div className="text-muted small fw-semibold mb-1">Your Total Score</div>
                            <div className={`fw-bold display-5 ${quizScore >= 70 ? 'text-success' : 'text-warning'}`}>{quizScore}%</div>
                            <div className="text-secondary small mt-1">
                              ({quizQuestions.filter((q, idx) => {
                                const correctIdx = q.correct_option !== undefined ? q.correct_option : q.correct;
                                return selectedAnswers[idx] === correctIdx;
                              }).length} / {quizQuestions.length} Correct)
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Answer Key Review Details */}
                      <div className="mt-5">
                        <h4 className="fw-bold text-dark mb-4"><i className="bi bi-card-checklist text-primary me-2"></i>Detailed Question Review</h4>
                        <div className="d-flex flex-column gap-3.5">
                          {quizQuestions.map((q, idx) => {
                            const correctIdx = q.correct_option !== undefined ? q.correct_option : q.correct;
                            const isCorrect = selectedAnswers[idx] === correctIdx;
                            const opts = Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                            
                            return (
                              <div key={q.id || idx} className={`card border rounded-4 shadow-sm ${
                                isCorrect ? 'border-success' : 'border-danger'
                              }`}>
                                <div className={`card-header py-3 px-4 d-flex justify-content-between align-items-center ${
                                  isCorrect ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                                }`}>
                                  <h6 className="fw-bold mb-0" style={{ fontSize: '0.95rem' }}>
                                    Question {idx + 1}
                                  </h6>
                                  <span className="badge rounded-pill py-1.5 px-3 border fw-bold" style={{ 
                                    fontSize: '0.75rem',
                                    backgroundColor: isCorrect ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)',
                                    color: isCorrect ? '#28a745' : '#dc3545',
                                    borderColor: isCorrect ? '#28a745' : '#dc3545'
                                  }}>
                                    {isCorrect ? (
                                      <><i className="bi bi-check-circle-fill me-1"></i> Correct</>
                                    ) : (
                                      <><i className="bi bi-x-circle-fill me-1"></i> Incorrect</>
                                    )}
                                  </span>
                                </div>
                                <div className="card-body p-4">
                                  <h6 className="fw-semibold text-dark leading-relaxed mb-3">{q.question}</h6>
                                  <div className="d-flex flex-column gap-2">
                                    {opts.map((opt, optIdx) => {
                                      const isUserChoice = selectedAnswers[idx] === optIdx;
                                      const isCorrectChoice = correctIdx === optIdx;
                                      
                                      let optStyle = 'border-light bg-light text-secondary';
                                      let prefixIcon = <i className="bi bi-circle text-muted me-2.5"></i>;
                                      
                                      if (isCorrectChoice) {
                                        optStyle = 'border-success bg-success bg-opacity-10 text-success fw-bold';
                                        prefixIcon = <i className="bi bi-check-circle-fill text-success me-2.5"></i>;
                                      } else if (isUserChoice) {
                                        optStyle = 'border-danger bg-danger bg-opacity-10 text-danger fw-bold';
                                        prefixIcon = <i className="bi bi-x-circle-fill text-danger me-2.5"></i>;
                                      }

                                      return (
                                        <div key={optIdx} className={`p-3 border rounded-3 d-flex align-items-center ${optStyle}`}>
                                          {prefixIcon}
                                          <span style={{ fontSize: '0.9rem' }}>{opt}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Return Dashboard Button */}
                      <div className="text-center mt-5 pt-3 border-top border-light">
                        <button className="btn btn-dark fw-bold px-5 py-2.5" onClick={handleCloseQuiz} style={{ borderRadius: '10px' }}>
                          Return to Assessments
                        </button>
                      </div>

                    </div>
                  )}

                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Stylesheet
const styleRules = (
  <style>{`
    .hover-card {
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .hover-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 25px rgba(0,0,0,0.08) !important;
    }
    .btn-modern {
      transition: all 0.2s ease;
    }
    .btn-modern:hover {
      background-color: #000;
      color: #fff;
    }
    .quiz-option-btn {
      width: 100%;
      border-radius: 12px;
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
    .option-check-circle {
      transition: all 0.2s ease;
    }
    
    @media (min-width: 992px) {
      .quiz-questions-col {
        border-right: 1px solid var(--card-border);
      }
    }
    @media (max-width: 991.98px) {
      .quiz-questions-col {
        border-bottom: 1px solid var(--card-border);
      }
    }
    .flash-animation {
      animation: pulse 1s infinite alternate;
    }
    @keyframes pulse {
      0% { opacity: 0.7; }
      100% { opacity: 1; }
    }
    .leading-relaxed {
      line-height: 1.6;
    }
  `}</style>
);

export default Assessments;
