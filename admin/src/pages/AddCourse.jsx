import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const AddCourse = () => {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseDetails, setCourseDetails] = useState(null);
  
  // Tabs
  const [activeTab, setActiveTab] = useState('details');

  // Loaders & Messages
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Course Form States
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    category: 'AI & Data Science',
    difficulty: 'Beginner',
    status: 'Published'
  });
  const [thumbnailFile, setThumbnailFile] = useState(null);

  // Modules & Items Form States
  const [modules, setModules] = useState([]);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newItems, setNewItems] = useState({}); // { [moduleId]: { title: '', type: 'video', duration: 15, url: '', file: null } }
  
  // Per-Module sub-tab state
  const [moduleSubTabs, setModuleSubTabs] = useState({}); // { [moduleId]: 'items' | 'live' | 'materials' | 'assessments' }

  // Live Classes Form States
  const [newLiveClasses, setNewLiveClasses] = useState({}); // { [moduleId]: { title: '', meeting_link: '', class_date: '' } }

  // PPTs & Cheat Sheets Form States
  const [newMaterials, setNewMaterials] = useState({}); // { [moduleId]: { title: '', type: 'ppt', file: null } }

  // Assessments Form States
  const [newAssessments, setNewAssessments] = useState({}); // { [moduleId]: { title: '', questions: 10, duration: '30 mins', difficulty: 'Beginner', icon: 'bi-journal-check', color: 'primary' } }

  // Helper getters/setters for module inputs
  const getModuleSubTab = (moduleId) => moduleSubTabs[moduleId] || 'items';
  const setModuleSubTab = (moduleId, tab) => {
    setModuleSubTabs(prev => ({ ...prev, [moduleId]: tab }));
  };

  const handleLiveClassFieldChange = (moduleId, field, value) => {
    setNewLiveClasses(prev => ({
      ...prev,
      [moduleId]: {
        ...(prev[moduleId] || { title: '', meeting_link: '', class_date: '' }),
        [field]: value
      }
    }));
  };

  const handleMaterialFieldChange = (moduleId, field, value) => {
    setNewMaterials(prev => ({
      ...prev,
      [moduleId]: {
        ...(prev[moduleId] || { title: '', type: 'ppt', file: null }),
        [field]: value
      }
    }));
  };

  const handleAssessmentFieldChange = (moduleId, field, value) => {
    setNewAssessments(prev => ({
      ...prev,
      [moduleId]: {
        ...(prev[moduleId] || { title: '', questions: 10, duration: '30 mins', difficulty: 'Beginner', icon: 'bi-journal-check', color: 'primary' }),
        [field]: value
      }
    }));
  };

  // Questions Management States
  const [selectedAssessmentForQuestions, setSelectedAssessmentForQuestions] = useState(null);
  const [questionsList, setQuestionsList] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [newQuestionForm, setNewQuestionForm] = useState({
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctOption: 0
  });

  // Fetch Token
  const getAuthHeaders = () => {
    const token = localStorage.getItem('admin_token');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  // Load all courses on mount
  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/courses`);
      setCourses(res.data);
      if (res.data.length > 0 && !selectedCourseId) {
        setSelectedCourseId(res.data[0].id.toString());
      }
    } catch (err) {
      showMsg('Failed to load courses', 'danger');
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Fetch all materials, live classes, assessments, and modules for the selected course
  const fetchCourseData = async (courseId) => {
    if (!courseId || courseId === 'new') {
      setCourseDetails(null);
      setModules([]);
      return;
    }
    setLoading(true);
    try {
      // Fetch main details (includes nested modules, items, live classes, cheat sheets, assessments)
      const detailsRes = await axios.get(`${API_URL}/api/courses/${courseId}`);
      setCourseDetails(detailsRes.data);
      setModules(detailsRes.data.modules || []);
    } catch (err) {
      showMsg('Failed to fetch course details', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourseData(selectedCourseId);
  }, [selectedCourseId]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  // Course Details - Save / Update
  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    const isNew = selectedCourseId === 'new';
    const formFields = isNew ? newCourse : courseDetails;

    formData.append('title', formFields.title);
    formData.append('description', formFields.description);
    formData.append('category', formFields.category);
    formData.append('difficulty', formFields.difficulty);
    formData.append('status', formFields.status);

    if (thumbnailFile) {
      formData.append('thumbnail', thumbnailFile);
    }

    try {
      if (isNew) {
        const res = await axios.post(`${API_URL}/api/courses`, formData, {
          headers: {
            ...getAuthHeaders().headers,
            'Content-Type': 'multipart/form-data'
          }
        });
        showMsg('Course created successfully!');
        await fetchCourses();
        setSelectedCourseId(res.data.course.id.toString());
      } else {
        await axios.put(`${API_URL}/api/courses/${selectedCourseId}`, formData, {
          headers: {
            ...getAuthHeaders().headers,
            'Content-Type': 'multipart/form-data'
          }
        });
        showMsg('Course details updated successfully!');
        fetchCourses();
      }
      setThumbnailFile(null);
    } catch (err) {
      showMsg(err.response?.data?.message || 'Error saving course details', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleCourseDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this course and all its materials?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/courses/${selectedCourseId}`, getAuthHeaders());
      showMsg('Course deleted successfully');
      setSelectedCourseId('');
      setCourseDetails(null);
      await fetchCourses();
    } catch (err) {
      showMsg('Error deleting course', 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Modules & Items
  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModuleTitle) return;
    try {
      await axios.post(
        `${API_URL}/api/courses/${selectedCourseId}/modules`,
        { title: newModuleTitle, display_order: modules.length + 1 },
        getAuthHeaders()
      );
      setNewModuleTitle('');
      showMsg('Module added successfully!');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error adding module', 'danger');
    }
  };

  const handleItemFieldChange = (moduleId, field, value) => {
    setNewItems(prev => ({
      ...prev,
      [moduleId]: {
        ...prev[moduleId],
        [field]: value
      }
    }));
  };

  const handleAddItemSubmit = async (e, moduleId) => {
    e.preventDefault();
    const itemData = newItems[moduleId];
    if (!itemData || !itemData.title) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('title', itemData.title);
    formData.append('type', itemData.type || 'video');
    formData.append('duration', itemData.duration || 15);
    
    if (itemData.file) {
      formData.append('video', itemData.file);
    } else {
      formData.append('link_url', itemData.url || '');
    }

    formData.append('display_order', (modules.find(m => m.id === moduleId)?.items?.length || 0) + 1);

    try {
      await axios.post(`${API_URL}/api/modules/${moduleId}/items`, formData, {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      showMsg('Course item added successfully!');
      setNewItems(prev => {
        const copy = { ...prev };
        delete copy[moduleId];
        return copy;
      });
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error adding course item', 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Live Classes
  const handleAddLiveClass = async (e, moduleId) => {
    e.preventDefault();
    const liveClassData = newLiveClasses[moduleId] || {};
    if (!liveClassData.title || !liveClassData.meeting_link || !liveClassData.class_date) {
      showMsg('Please fill in all live class fields', 'warning');
      return;
    }
    setLoading(true);
    try {
      await axios.post(
        `${API_URL}/api/courses/${selectedCourseId}/live-classes`,
        { ...liveClassData, module_id: moduleId },
        getAuthHeaders()
      );
      setNewLiveClasses(prev => {
        const copy = { ...prev };
        delete copy[moduleId];
        return copy;
      });
      showMsg('Live class scheduled successfully!');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error adding live class', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteLiveClass = async (id) => {
    if (!window.confirm('Delete this live class?')) return;
    try {
      await axios.delete(`${API_URL}/api/live-classes/${id}`, getAuthHeaders());
      showMsg('Live class deleted');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error deleting live class', 'danger');
    }
  };

  // Materials
  const handleAddMaterial = async (e, moduleId) => {
    e.preventDefault();
    const matData = newMaterials[moduleId] || {};
    if (!matData.title || !matData.file) {
      showMsg('Please enter a title and select a file', 'warning');
      return;
    }
    setLoading(true);
    const formData = new FormData();
    formData.append('title', matData.title);
    formData.append('type', matData.type || 'ppt');
    formData.append('materialFile', matData.file);
    formData.append('module_id', moduleId);

    try {
      await axios.post(
        `${API_URL}/api/courses/${selectedCourseId}/materials`,
        formData,
        {
          headers: {
            ...getAuthHeaders().headers,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      setNewMaterials(prev => {
        const copy = { ...prev };
        delete copy[moduleId];
        return copy;
      });
      showMsg('Supplementary material uploaded successfully!');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error uploading material', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMaterial = async (id) => {
    if (!window.confirm('Delete this material?')) return;
    try {
      await axios.delete(`${API_URL}/api/materials/${id}`, getAuthHeaders());
      showMsg('Material deleted successfully');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error deleting material', 'danger');
    }
  };

  // Assessments
  const handleAddAssessment = async (e, moduleId) => {
    e.preventDefault();
    const assessData = newAssessments[moduleId] || {};
    if (!assessData.title || !assessData.duration) {
      showMsg('Please enter a title and duration', 'warning');
      return;
    }
    setLoading(true);
    try {
      await axios.post(
        `${API_URL}/api/courses/${selectedCourseId}/assessments`,
        {
          title: assessData.title,
          questions: assessData.questions !== undefined ? assessData.questions : 10,
          duration: assessData.duration,
          difficulty: assessData.difficulty || 'Beginner',
          icon: assessData.icon || 'bi-journal-check',
          color: assessData.color || 'primary',
          module_id: moduleId
        },
        getAuthHeaders()
      );
      setNewAssessments(prev => {
        const copy = { ...prev };
        delete copy[moduleId];
        return copy;
      });
      showMsg('Assessment added successfully!');
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error adding assessment', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAssessment = async (id) => {
    if (!window.confirm('Delete this assessment?')) return;
    try {
      await axios.delete(`${API_URL}/api/assessments/${id}`, getAuthHeaders());
      showMsg('Assessment deleted successfully');
      if (selectedAssessmentForQuestions && selectedAssessmentForQuestions.id === id) {
        setSelectedAssessmentForQuestions(null);
      }
      fetchCourseData(selectedCourseId);
    } catch (err) {
      showMsg('Error deleting assessment', 'danger');
    }
  };

  const handleManageQuestions = async (assessment) => {
    setSelectedAssessmentForQuestions(assessment);
    setLoadingQuestions(true);
    try {
      const res = await axios.get(`${API_URL}/api/assessments/${assessment.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      showMsg('Failed to load assessment questions', 'danger');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!selectedAssessmentForQuestions) return;
    const { question, optionA, optionB, optionC, optionD, correctOption } = newQuestionForm;
    if (!question || !optionA || !optionB || !optionC || !optionD) {
      showMsg('Please fill in all question fields and options', 'warning');
      return;
    }

    setLoadingQuestions(true);
    try {
      const payload = {
        question,
        options: [optionA, optionB, optionC, optionD],
        correct_option: parseInt(correctOption)
      };

      await axios.post(
        `${API_URL}/api/assessments/${selectedAssessmentForQuestions.id}/questions`,
        payload,
        getAuthHeaders()
      );

      showMsg('Question added successfully!');
      setNewQuestionForm({
        question: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOption: 0
      });
      // Refresh list
      const res = await axios.get(`${API_URL}/api/assessments/${selectedAssessmentForQuestions.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      showMsg('Error adding question', 'danger');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    setLoadingQuestions(true);
    try {
      await axios.delete(`${API_URL}/api/questions/${questionId}`, getAuthHeaders());
      showMsg('Question deleted successfully');
      // Refresh list
      const res = await axios.get(`${API_URL}/api/assessments/${selectedAssessmentForQuestions.id}/questions`);
      setQuestionsList(res.data || []);
    } catch (err) {
      showMsg('Error deleting question', 'danger');
    } finally {
      setLoadingQuestions(false);
    }
  };

  return (
    <div className="pb-5">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center pt-3 pb-2 mb-4 border-bottom">
        <div>
          <h1 className="h2 fw-bold text-dark mb-0">Course Management Hub</h1>
          <p className="text-muted mb-0">Manage courses, timelines, live classes, reference materials, and assessments</p>
        </div>
      </div>

      {/* Message Notifications */}
      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show shadow-sm mb-4`} role="alert">
          <strong>{message.type === 'danger' ? 'Error: ' : 'Success: '}</strong> {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      {/* Course Selection Panel */}
      <div className="card shadow-sm mb-4">
        <div className="card-body p-4 bg-light rounded border">
          <div className="row align-items-center">
            <div className="col-md-6 mb-3 mb-md-0">
              <label className="form-label fw-bold text-secondary">Select Course to Manage</label>
              <select 
                className="form-select form-select-lg shadow-sm"
                value={selectedCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setActiveTab('details');
                }}
              >
                <option value="" disabled>-- Select a course --</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title} ({c.status})</option>
                ))}
                <option value="new" className="text-primary fw-semibold">+ Add New Course</option>
              </select>
            </div>
            <div className="col-md-6 text-md-end">
              {selectedCourseId && selectedCourseId !== 'new' && (
                <button className="btn btn-outline-danger btn-lg shadow-sm" onClick={handleCourseDelete}>
                  <i className="bi bi-trash3-fill me-2"></i>Delete Course
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedCourseId ? (
        <div className="card shadow-sm border">
          {/* Tab Header - Only show if not adding a new course */}
          {selectedCourseId !== 'new' && (
            <div className="card-header bg-white pt-3 border-bottom">
              <ul className="nav nav-tabs card-header-tabs border-bottom-0">
                <li className="nav-item">
                  <button 
                    className={`nav-link fw-bold px-4 py-2.5 ${activeTab === 'details' ? 'active text-primary border-primary border-bottom-0' : 'text-secondary border-0'}`} 
                    onClick={() => setActiveTab('details')}
                  >
                    <i className="bi bi-gear-fill me-2"></i>Course Details
                  </button>
                </li>
                <li className="nav-item">
                  <button 
                    className={`nav-link fw-bold px-4 py-2.5 ${activeTab === 'videos' ? 'active text-primary border-primary border-bottom-0' : 'text-secondary border-0'}`} 
                    onClick={() => setActiveTab('videos')}
                  >
                    <i className="bi bi-collection-play-fill me-2"></i>Curriculum Management
                  </button>
                </li>
              </ul>
            </div>
          )}

          <div className="card-body p-4">
            {loading && (
              <div className="d-flex justify-content-center my-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            )}

            <div className={loading ? 'opacity-25' : ''}>
              {/* TAB 1: COURSE DETAILS / NEW COURSE FORM */}
              {activeTab === 'details' && (
                <form onSubmit={handleCourseSubmit}>
                  <h4 className="fw-bold mb-4 text-dark">
                    {selectedCourseId === 'new' ? 'Create New Course Track' : 'Update Course Information'}
                  </h4>
                  
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Course Title</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      placeholder="e.g. Advanced Machine Learning A-Z"
                      value={selectedCourseId === 'new' ? newCourse.title : (courseDetails?.title || '')} 
                      onChange={(e) => {
                        if (selectedCourseId === 'new') {
                          setNewCourse({ ...newCourse, title: e.target.value });
                        } else {
                          setCourseDetails({ ...courseDetails, title: e.target.value });
                        }
                      }}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">Description</label>
                    <textarea 
                      className="form-control" 
                      rows="4" 
                      placeholder="Course description..."
                      value={selectedCourseId === 'new' ? newCourse.description : (courseDetails?.description || '')} 
                      onChange={(e) => {
                        if (selectedCourseId === 'new') {
                          setNewCourse({ ...newCourse, description: e.target.value });
                        } else {
                          setCourseDetails({ ...courseDetails, description: e.target.value });
                        }
                      }}
                    ></textarea>
                  </div>

                  <div className="row mb-3">
                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Category</label>
                      <select 
                        className="form-select"
                        value={selectedCourseId === 'new' ? newCourse.category : (courseDetails?.category || 'AI & Data Science')}
                        onChange={(e) => {
                          if (selectedCourseId === 'new') {
                            setNewCourse({ ...newCourse, category: e.target.value });
                          } else {
                            setCourseDetails({ ...courseDetails, category: e.target.value });
                          }
                        }}
                      >
                        <option>AI & Data Science</option>
                        <option>Gen AI Developer</option>
                        <option>Neural Networks</option>
                        <option>Analytics</option>
                        <option>Fullstack Web Dev</option>
                        <option>Digital Marketing</option>
                      </select>
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Difficulty Level</label>
                      <select 
                        className="form-select"
                        value={selectedCourseId === 'new' ? newCourse.difficulty : (courseDetails?.difficulty || 'Beginner')}
                        onChange={(e) => {
                          if (selectedCourseId === 'new') {
                            setNewCourse({ ...newCourse, difficulty: e.target.value });
                          } else {
                            setCourseDetails({ ...courseDetails, difficulty: e.target.value });
                          }
                        }}
                      >
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                      </select>
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-semibold">Status</label>
                      <select 
                        className="form-select"
                        value={selectedCourseId === 'new' ? newCourse.status : (courseDetails?.status || 'Draft')}
                        onChange={(e) => {
                          if (selectedCourseId === 'new') {
                            setNewCourse({ ...newCourse, status: e.target.value });
                          } else {
                            setCourseDetails({ ...courseDetails, status: e.target.value });
                          }
                        }}
                      >
                        <option>Draft</option>
                        <option>Published</option>
                      </select>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">Course Thumbnail Image</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      accept="image/*"
                      onChange={(e) => setThumbnailFile(e.target.files[0])}
                    />
                    {courseDetails?.thumbnail_url && (
                      <div className="mt-2">
                        <span className="text-muted small">Current Thumbnail: </span>
                        <a href={`${API_URL}${courseDetails.thumbnail_url}`} target="_blank" rel="noreferrer" className="small">
                          View Image
                        </a>
                      </div>
                    )}
                  </div>

                  <button type="submit" className="btn btn-primary px-4 py-2 shadow">
                    {selectedCourseId === 'new' ? 'Create Course & Continue' : 'Save Details'}
                  </button>
                </form>
              )}

              {/* TAB 2: CURRICULUM & PATHWAYS MANAGEMENT */}
              {activeTab === 'videos' && selectedCourseId !== 'new' && (
                <div>
                  <h4 className="fw-bold mb-4 text-dark">Course Curriculum Management</h4>
                  
                  {/* Create Module Section */}
                  <form onSubmit={handleAddModule} className="row g-3 mb-5 p-3 border rounded bg-light">
                    <div className="col-md-8">
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Add new module title (e.g. Introduction to Neural Networks)" 
                        required
                        value={newModuleTitle}
                        onChange={(e) => setNewModuleTitle(e.target.value)}
                      />
                    </div>
                    <div className="col-md-4">
                      <button type="submit" className="btn btn-dark w-100">
                        <i className="bi bi-plus-circle-fill me-2"></i>Add Module
                      </button>
                    </div>
                  </form>

                  {/* Modules Accordion/List */}
                  {modules.length === 0 ? (
                    <div className="text-center py-4 text-muted">
                      <i className="bi bi-folder-x display-4"></i>
                      <p className="mt-2">No modules added yet. Create one above to start building the curriculum paths.</p>
                    </div>
                  ) : (
                    modules.map(mod => {
                      const modItem = newItems[mod.id] || { title: '', type: 'video', duration: 15, url: '', file: null };
                      const subTab = getModuleSubTab(mod.id);
                      return (
                        <div key={mod.id} className="card mb-4 border shadow-sm">
                          <div className="card-header bg-dark text-white p-3 d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">{mod.title}</h5>
                            <span className="badge bg-secondary">Order: {mod.display_order}</span>
                          </div>
                          
                          <div className="card-body p-3">
                            {/* Inner navigation pills for pathway types */}
                            <ul className="nav nav-pills nav-fill mb-3 bg-light p-1 rounded border" style={{ fontSize: '0.82rem' }}>
                              <li className="nav-item">
                                <button 
                                  type="button"
                                  className={`nav-link py-1.5 fw-bold ${subTab === 'items' ? 'active bg-primary text-white' : 'text-secondary'}`}
                                  onClick={() => setModuleSubTab(mod.id, 'items')}
                                >
                                  <i className="bi bi-collection-play-fill me-1.5"></i>Lectures & Items ({mod.items?.length || 0})
                                </button>
                              </li>
                              <li className="nav-item">
                                <button 
                                  type="button"
                                  className={`nav-link py-1.5 fw-bold ${subTab === 'live' ? 'active bg-primary text-white' : 'text-secondary'}`}
                                  onClick={() => setModuleSubTab(mod.id, 'live')}
                                >
                                  <i className="bi bi-camera-video-fill me-1.5"></i>Live Classes ({mod.live_classes?.length || 0})
                                </button>
                              </li>
                              <li className="nav-item">
                                <button 
                                  type="button"
                                  className={`nav-link py-1.5 fw-bold ${subTab === 'materials' ? 'active bg-primary text-white' : 'text-secondary'}`}
                                  onClick={() => setModuleSubTab(mod.id, 'materials')}
                                >
                                  <i className="bi bi-file-earmark-arrow-down-fill me-1.5"></i>Cheat Sheets ({mod.materials?.length || 0})
                                </button>
                              </li>
                              <li className="nav-item">
                                <button 
                                  type="button"
                                  className={`nav-link py-1.5 fw-bold ${subTab === 'assessments' ? 'active bg-primary text-white' : 'text-secondary'}`}
                                  onClick={() => setModuleSubTab(mod.id, 'assessments')}
                                >
                                  <i className="bi bi-clipboard2-check-fill me-1.5"></i>Assessments ({mod.assessments?.length || 0})
                                </button>
                              </li>
                            </ul>

                            {/* Sub-tab Content Area */}
                            <div className="p-1">
                              {/* 1. LECTURES & ITEMS */}
                              {subTab === 'items' && (
                                <div>
                                  <h6 className="fw-bold text-secondary mb-3">Module Content Items ({mod.items?.length || 0})</h6>
                                  {(!mod.items || mod.items.length === 0) ? (
                                    <p className="text-muted small">No items added to this module yet.</p>
                                  ) : (
                                    <ul className="list-group mb-4">
                                      {mod.items.map(item => (
                                        <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center p-3 border-light">
                                          <div className="d-flex align-items-center gap-3">
                                            <div className="bg-light text-primary rounded-circle p-2">
                                              {item.type === 'video' ? <i className="bi bi-play-circle-fill fs-5"></i> : 
                                               item.type === 'project' ? <i className="bi bi-briefcase fs-5 text-warning"></i> :
                                               <i className="bi bi-journal-text fs-5 text-success"></i>}
                                            </div>
                                            <div>
                                              <h6 className="mb-0 fw-bold">{item.title}</h6>
                                              <small className="text-muted">
                                                {item.type.toUpperCase()} • {item.duration} Mins 
                                                {item.url && <a href={item.url.startsWith('/') ? `${API_URL}${item.url}` : item.url} target="_blank" rel="noreferrer" className="ms-2 text-decoration-none"><i className="bi bi-box-arrow-up-right me-1"></i>View Link</a>}
                                              </small>
                                            </div>
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  )}

                                  {/* Add Item form under Module */}
                                  <div className="border rounded p-3 bg-light">
                                    <h6 className="fw-bold mb-3"><i className="bi bi-plus-lg me-1"></i>Add Lecture / Item to this Module</h6>
                                    <form onSubmit={(e) => handleAddItemSubmit(e, mod.id)}>
                                      <div className="row g-3 mb-3">
                                        <div className="col-md-6">
                                          <label className="form-label small fw-semibold">Item Title</label>
                                          <input 
                                            type="text" 
                                            className="form-control form-control-sm"
                                            placeholder="e.g. Deep Dive into Backpropagation"
                                            required
                                            value={modItem.title}
                                            onChange={(e) => handleItemFieldChange(mod.id, 'title', e.target.value)}
                                          />
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">Type</label>
                                          <select 
                                            className="form-select form-select-sm"
                                            value={modItem.type}
                                            onChange={(e) => handleItemFieldChange(mod.id, 'type', e.target.value)}
                                          >
                                            <option value="video">Video Lecture</option>
                                            <option value="practice">Practice Sheet</option>
                                            <option value="project">Hands-on Project</option>
                                          </select>
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">Duration (Minutes)</label>
                                          <input 
                                            type="number" 
                                            className="form-control form-control-sm"
                                            required
                                            value={modItem.duration}
                                            onChange={(e) => handleItemFieldChange(mod.id, 'duration', parseInt(e.target.value))}
                                          />
                                        </div>
                                      </div>

                                      <div className="mb-3">
                                        <label className="form-label small fw-semibold">Provide Content Source</label>
                                        <div className="row g-2">
                                          <div className="col-md-6">
                                            <input 
                                              type="file" 
                                              className="form-control form-control-sm"
                                              accept="video/*"
                                              onChange={(e) => handleItemFieldChange(mod.id, 'file', e.target.files[0])}
                                            />
                                            <small className="text-muted d-block mt-1">Upload lecture video file (MP4)</small>
                                          </div>
                                          <div className="col-md-6">
                                            <input 
                                              type="url" 
                                              className="form-control form-control-sm"
                                              placeholder="Or paste external video link / resource URL"
                                              value={modItem.url}
                                              onChange={(e) => handleItemFieldChange(mod.id, 'url', e.target.value)}
                                            />
                                          </div>
                                        </div>
                                      </div>

                                      <button type="submit" className="btn btn-primary btn-sm">
                                        Submit Item
                                      </button>
                                    </form>
                                  </div>
                                </div>
                              )}

                              {/* 2. LIVE CLASSES */}
                              {subTab === 'live' && (
                                <div>
                                  <h6 className="fw-bold text-secondary mb-3">Scheduled Live Classes ({mod.live_classes?.length || 0})</h6>
                                  {(!mod.live_classes || mod.live_classes.length === 0) ? (
                                    <p className="text-muted small">No live classes scheduled for this module yet.</p>
                                  ) : (
                                    <ul className="list-group mb-4">
                                      {mod.live_classes.map(lc => (
                                        <li key={lc.id} className="list-group-item d-flex justify-content-between align-items-center py-2.5 px-3">
                                          <div>
                                            <strong className="text-dark d-block">{lc.title}</strong>
                                            <span className="text-muted small">
                                              <i className="bi bi-clock me-1"></i> {new Date(lc.class_date).toLocaleString()}
                                              <span className="mx-2">•</span>
                                              <a href={lc.meeting_link} target="_blank" rel="noreferrer" className="text-primary text-decoration-none">
                                                <i className="bi bi-box-arrow-up-right me-1"></i>Link
                                              </a>
                                            </span>
                                          </div>
                                          <div className="d-flex align-items-center gap-2">
                                            <span className={`badge rounded-pill ${new Date(lc.class_date) > new Date() ? 'bg-primary' : 'bg-secondary'}`} style={{ fontSize: '10px' }}>
                                              {new Date(lc.class_date) > new Date() ? 'Upcoming' : 'Past'}
                                            </span>
                                            <button className="btn btn-sm btn-outline-danger py-0.5 px-2 border-0" onClick={() => handleDeleteLiveClass(lc.id)}>
                                              <i className="bi bi-trash3-fill"></i>
                                            </button>
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  )}

                                  {/* Schedule New Live Class Form */}
                                  <div className="border rounded p-3 bg-light">
                                    <h6 className="fw-bold mb-3"><i className="bi bi-calendar-plus me-1.5 text-secondary"></i>Schedule a Live Class</h6>
                                    <form onSubmit={(e) => handleAddLiveClass(e, mod.id)}>
                                      <div className="row g-2 mb-3">
                                        <div className="col-md-6">
                                          <label className="form-label small fw-semibold">Class Topic/Title</label>
                                          <input 
                                            type="text" 
                                            className="form-control form-control-sm"
                                            required
                                            placeholder="e.g. Q&A and Project Review Session"
                                            value={newLiveClasses[mod.id]?.title || ''}
                                            onChange={(e) => handleLiveClassFieldChange(mod.id, 'title', e.target.value)}
                                          />
                                        </div>
                                        <div className="col-md-6">
                                          <label className="form-label small fw-semibold">Class Date & Time</label>
                                          <input 
                                            type="datetime-local" 
                                            className="form-control form-control-sm"
                                            required
                                            value={newLiveClasses[mod.id]?.class_date || ''}
                                            onChange={(e) => handleLiveClassFieldChange(mod.id, 'class_date', e.target.value)}
                                          />
                                        </div>
                                      </div>
                                      <div className="mb-3">
                                        <label className="form-label small fw-semibold">Meeting Link (Zoom, Google Meet, MS Teams, etc.)</label>
                                        <input 
                                          type="url" 
                                          className="form-control form-control-sm"
                                          required
                                          placeholder="https://meet.google.com/..."
                                          value={newLiveClasses[mod.id]?.meeting_link || ''}
                                          onChange={(e) => handleLiveClassFieldChange(mod.id, 'meeting_link', e.target.value)}
                                        />
                                      </div>
                                      <button type="submit" className="btn btn-primary btn-sm px-3 fw-bold">
                                        Schedule Class
                                      </button>
                                    </form>
                                  </div>
                                </div>
                              )}

                              {/* 3. CHEAT SHEETS & FILES */}
                              {subTab === 'materials' && (
                                <div>
                                  <h6 className="fw-bold text-secondary mb-3">Reference Materials & Cheat Sheets ({mod.materials?.length || 0})</h6>
                                  {(!mod.materials || mod.materials.length === 0) ? (
                                    <p className="text-muted small">No reference materials added yet.</p>
                                  ) : (
                                    <div className="row g-2 mb-4">
                                      {mod.materials.map(mat => (
                                        <div className="col-md-6" key={mat.id}>
                                          <div className="card border bg-white p-2.5 shadow-none h-100">
                                            <div className="d-flex justify-content-between align-items-center">
                                              <div className="d-flex align-items-center gap-2.5 text-truncate" style={{ maxWidth: '75%' }}>
                                                <div className="bg-light text-primary rounded p-1.5 flex-shrink-0">
                                                  {mat.type === 'ppt' ? <i className="bi bi-file-earmark-ppt-fill fs-5 text-danger"></i> :
                                                   mat.type === 'cheatsheet' ? <i className="bi bi-file-earmark-text-fill fs-5 text-warning"></i> :
                                                   mat.type === 'code' ? <i className="bi bi-file-earmark-zip-fill fs-5 text-primary"></i> :
                                                   <i className="bi bi-file-earmark-pdf-fill fs-5 text-success"></i>}
                                                </div>
                                                <div className="text-truncate">
                                                  <strong className="mb-0 text-truncate text-dark small d-block" title={mat.title}>
                                                    {mat.title}
                                                  </strong>
                                                  <span className="badge bg-light text-secondary border mt-0.5 text-uppercase" style={{ fontSize: '9px', padding: '2px 4px' }}>
                                                    {mat.type}
                                                  </span>
                                                </div>
                                              </div>
                                              <div className="d-flex gap-1">
                                                <a href={`${API_URL}${mat.url}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary py-0.5 px-2 border-0" title="Download File">
                                                  <i className="bi bi-download"></i>
                                                </a>
                                                <button className="btn btn-sm btn-outline-danger py-0.5 px-2 border-0" onClick={() => handleDeleteMaterial(mat.id)} title="Delete Material">
                                                  <i className="bi bi-trash3-fill"></i>
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {/* Upload Material Form */}
                                  <div className="border rounded p-3 bg-light">
                                    <h6 className="fw-bold mb-3"><i className="bi bi-file-earmark-arrow-up-fill me-1.5 text-secondary"></i>Upload Supplementary Material</h6>
                                    <form onSubmit={(e) => handleAddMaterial(e, mod.id)}>
                                      <div className="row g-2 mb-3">
                                        <div className="col-md-6">
                                          <label className="form-label small fw-semibold">Material Title</label>
                                          <input 
                                            type="text" 
                                            className="form-control form-control-sm"
                                            required
                                            placeholder="e.g. PyTorch Cheat Sheet / Instructor Slides"
                                            value={newMaterials[mod.id]?.title || ''}
                                            onChange={(e) => handleMaterialFieldChange(mod.id, 'title', e.target.value)}
                                          />
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">Type</label>
                                          <select 
                                            className="form-select form-select-sm"
                                            value={newMaterials[mod.id]?.type || 'ppt'}
                                            onChange={(e) => handleMaterialFieldChange(mod.id, 'type', e.target.value)}
                                          >
                                            <option value="ppt">Slide / PPT</option>
                                            <option value="cheatsheet">Cheat Sheet</option>
                                            <option value="code">Source Code / ZIP</option>
                                            <option value="document">Other PDF / Guide</option>
                                          </select>
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">File Upload</label>
                                          <input 
                                            type="file" 
                                            className="form-control form-control-sm"
                                            required
                                            onChange={(e) => handleMaterialFieldChange(mod.id, 'file', e.target.files[0])}
                                          />
                                        </div>
                                      </div>
                                      <button type="submit" className="btn btn-primary btn-sm px-3 fw-bold">
                                        Upload Material
                                      </button>
                                    </form>
                                  </div>
                                </div>
                              )}

                              {/* 4. ASSESSMENTS */}
                              {subTab === 'assessments' && (
                                <div>
                                  <h6 className="fw-bold text-secondary mb-3">Module Assessments & Quizzes ({mod.assessments?.length || 0})</h6>
                                  {(!mod.assessments || mod.assessments.length === 0) ? (
                                    <p className="text-muted small">No assessments published for this module yet.</p>
                                  ) : (
                                    <div className="table-responsive mb-4">
                                      <table className="table table-hover table-sm align-middle border" style={{ fontSize: '0.85rem' }}>
                                        <thead className="table-dark">
                                          <tr>
                                            <th>Assessment Name</th>
                                            <th>Questions</th>
                                            <th>Duration</th>
                                            <th>Difficulty</th>
                                            <th>Theme</th>
                                            <th className="text-center">Action</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {mod.assessments.map(a => (
                                            <tr key={a.id}>
                                              <td>
                                                <strong className="text-dark d-flex align-items-center gap-1.5">
                                                  <i className={`bi ${a.icon || 'bi-journal-check'} text-${a.color || 'primary'}`}></i>
                                                  {a.title}
                                                </strong>
                                              </td>
                                              <td>{a.questions}</td>
                                              <td>{a.duration}</td>
                                              <td>
                                                <span className={`badge bg-${a.difficulty === 'Beginner' ? 'success' : a.difficulty === 'Intermediate' ? 'primary' : 'dark'}`} style={{ fontSize: '10px' }}>
                                                  {a.difficulty}
                                                </span>
                                              </td>
                                              <td>
                                                <span className={`badge bg-${a.color || 'primary'} text-white`} style={{ fontSize: '9px' }}>
                                                  {a.color || 'primary'}
                                                </span>
                                              </td>
                                              <td className="text-center">
                                                <button type="button" className="btn btn-outline-primary btn-sm py-0.5 px-2 me-1.5 shadow-sm" style={{ fontSize: '0.72rem' }} onClick={() => handleManageQuestions(a)}>
                                                  <i className="bi bi-patch-question-fill me-1"></i>Questions
                                                </button>
                                                <button type="button" className="btn btn-outline-danger btn-sm py-0.5 px-2 border-0" onClick={() => handleDeleteAssessment(a.id)}>
                                                  <i className="bi bi-trash3-fill"></i>
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}

                                  {/* Create Assessment Form */}
                                  <div className="border rounded p-3 bg-light">
                                    <h6 className="fw-bold mb-3"><i className="bi bi-clipboard2-check-fill me-1.5 text-secondary"></i>Create Module Assessment</h6>
                                    <form onSubmit={(e) => handleAddAssessment(e, mod.id)}>
                                      <div className="row g-2 mb-2">
                                        <div className="col-md-6">
                                          <label className="form-label small fw-semibold">Assessment Title</label>
                                          <input 
                                            type="text" 
                                            className="form-control form-control-sm"
                                            required
                                            placeholder="e.g. Generative AI Module Final Quiz"
                                            value={newAssessments[mod.id]?.title || ''}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'title', e.target.value)}
                                          />
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">Number of Questions</label>
                                          <input 
                                            type="number" 
                                            className="form-control form-control-sm"
                                            required
                                            min="1"
                                            value={newAssessments[mod.id]?.questions !== undefined ? newAssessments[mod.id].questions : 10}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'questions', parseInt(e.target.value))}
                                          />
                                        </div>
                                        <div className="col-md-3">
                                          <label className="form-label small fw-semibold">Duration (e.g. 45 mins)</label>
                                          <input 
                                            type="text" 
                                            className="form-control form-control-sm"
                                            required
                                            placeholder="e.g. 30 mins"
                                            value={newAssessments[mod.id]?.duration || ''}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'duration', e.target.value)}
                                          />
                                        </div>
                                      </div>
                                      <div className="row g-2 mb-3">
                                        <div className="col-md-4">
                                          <label className="form-label small fw-semibold">Difficulty Level</label>
                                          <select 
                                            className="form-select form-select-sm"
                                            value={newAssessments[mod.id]?.difficulty || 'Beginner'}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'difficulty', e.target.value)}
                                          >
                                            <option>Beginner</option>
                                            <option>Intermediate</option>
                                            <option>Advanced</option>
                                          </select>
                                        </div>
                                        <div className="col-md-4">
                                          <label className="form-label small fw-semibold">UI Icon</label>
                                          <select 
                                            className="form-select form-select-sm"
                                            value={newAssessments[mod.id]?.icon || 'bi-journal-check'}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'icon', e.target.value)}
                                          >
                                            <option value="bi-journal-check">Journal Check Icon</option>
                                            <option value="bi-file-earmark-code">Python Code Icon</option>
                                            <option value="bi-diagram-3">Neural Net Icon</option>
                                            <option value="bi-chat-dots">NLP Chat Icon</option>
                                          </select>
                                        </div>
                                        <div className="col-md-4">
                                          <label className="form-label small fw-semibold">Color Theme</label>
                                          <select 
                                            className="form-select form-select-sm"
                                            value={newAssessments[mod.id]?.color || 'primary'}
                                            onChange={(e) => handleAssessmentFieldChange(mod.id, 'color', e.target.value)}
                                          >
                                            <option value="primary">Primary (Blue)</option>
                                            <option value="success">Success (Green)</option>
                                            <option value="danger">Danger (Red)</option>
                                            <option value="warning">Warning (Orange)</option>
                                            <option value="info">Info (Cyan)</option>
                                          </select>
                                        </div>
                                      </div>
                                      <button type="submit" className="btn btn-primary btn-sm px-3 fw-bold">
                                        Create Assessment
                                      </button>
                                    </form>
                                  </div>
                                </div>
                              )}
                            </div>

                          </div>
                        </div>
                      );
                    })
                  )}
                  
                  {/* Inline Questions Management Overlay Panel (Renders globally if an assessment is selected) */}
                  {selectedAssessmentForQuestions && (
                    <div className="card mt-5 border border-primary border-2 shadow-lg">
                      <div className="card-header bg-dark text-white p-3 d-flex justify-content-between align-items-center">
                        <h5 className="mb-0 fw-bold">
                          <i className="bi bi-patch-question-fill me-2 text-primary"></i>
                          Questions Manager for: "{selectedAssessmentForQuestions.title}"
                        </h5>
                        <button type="button" className="btn-close btn-close-white" onClick={() => setSelectedAssessmentForQuestions(null)}></button>
                      </div>
                      <div className="card-body p-4 bg-white">
                        {loadingQuestions ? (
                          <div className="d-flex justify-content-center my-4">
                            <div className="spinner-border text-primary" role="status">
                              <span className="visually-hidden">Loading questions...</span>
                            </div>
                          </div>
                        ) : (
                          <div>
                            {/* Questions List */}
                            <h6 className="fw-bold text-secondary mb-3">Configured Questions ({questionsList.length})</h6>
                            {questionsList.length === 0 ? (
                              <div className="alert alert-light border mb-4 text-center py-4">
                                <i className="bi bi-clipboard2-x display-6 text-muted"></i>
                                <p className="mt-2 text-muted mb-0">No questions have been configured for this assessment. Add your first question below!</p>
                              </div>
                            ) : (
                              <div className="list-group mb-4">
                                {questionsList.map((q, qIdx) => {
                                  const opts = Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : []);
                                  return (
                                    <div key={q.id || qIdx} className="list-group-item p-4 border mb-3 rounded shadow-sm bg-light">
                                      <div className="d-flex justify-content-between align-items-start mb-3">
                                        <h6 className="fw-bold text-dark mb-0">
                                          Q{qIdx + 1}. {q.question}
                                        </h6>
                                        <button 
                                          type="button"
                                          className="btn btn-outline-danger btn-sm"
                                          onClick={() => handleDeleteQuestion(q.id)}
                                          title="Delete Question"
                                        >
                                          <i className="bi bi-trash3-fill"></i>
                                        </button>
                                      </div>
                                      <div className="row g-2 ms-1">
                                        {opts.map((opt, optIdx) => (
                                          <div key={optIdx} className="col-md-6">
                                            <div className={`p-2.5 rounded border text-start ${q.correct_option === optIdx ? 'bg-success bg-opacity-10 border-success text-success fw-bold' : 'bg-white border-light text-secondary'}`}>
                                              <span className="me-2">{String.fromCharCode(65 + optIdx)}.</span> {opt}
                                              {q.correct_option === optIdx && <span className="badge bg-success ms-2"><i className="bi bi-check-lg"></i> Correct</span>}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Add Question Form */}
                            <hr className="my-4" />
                            <h5 className="fw-bold text-dark mb-3"><i className="bi bi-plus-circle me-2 text-primary"></i>Add a New Question</h5>
                            <form onSubmit={handleAddQuestion} className="bg-light p-4 rounded border">
                              <div className="mb-3">
                                <label className="form-label fw-semibold">Question Text</label>
                                <textarea 
                                  className="form-control"
                                  rows="2"
                                  placeholder="Type the assessment question here..."
                                  required
                                  value={newQuestionForm.question}
                                  onChange={(e) => setNewQuestionForm({ ...newQuestionForm, question: e.target.value })}
                                />
                              </div>

                              <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                  <label className="form-label small fw-semibold text-secondary">Option A</label>
                                  <input 
                                    type="text" 
                                    className="form-control form-control-sm"
                                    placeholder="Answer choice A"
                                    required
                                    value={newQuestionForm.optionA}
                                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, optionA: e.target.value })}
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label small fw-semibold text-secondary">Option B</label>
                                  <input 
                                    type="text" 
                                    className="form-control form-control-sm"
                                    placeholder="Answer choice B"
                                    required
                                    value={newQuestionForm.optionB}
                                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, optionB: e.target.value })}
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label small fw-semibold text-secondary">Option C</label>
                                  <input 
                                    type="text" 
                                    className="form-control form-control-sm"
                                    placeholder="Answer choice C"
                                    required
                                    value={newQuestionForm.optionC}
                                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, optionC: e.target.value })}
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label small fw-semibold text-secondary">Option D</label>
                                  <input 
                                    type="text" 
                                    className="form-control form-control-sm"
                                    placeholder="Answer choice D"
                                    required
                                    value={newQuestionForm.optionD}
                                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, optionD: e.target.value })}
                                  />
                                </div>
                              </div>

                              <div className="mb-4" style={{ maxWidth: '280px' }}>
                                <label className="form-label fw-semibold">Correct Option</label>
                                <select 
                                  className="form-select"
                                  value={newQuestionForm.correctOption}
                                  onChange={(e) => setNewQuestionForm({ ...newQuestionForm, correctOption: parseInt(e.target.value) })}
                                >
                                  <option value="0">Option A</option>
                                  <option value="1">Option B</option>
                                  <option value="2">Option C</option>
                                  <option value="3">Option D</option>
                                </select>
                              </div>

                              <button type="submit" className="btn btn-primary shadow fw-bold px-4">
                                <i className="bi bi-plus-lg me-1"></i>Add Question
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card shadow-sm border border-dashed py-5 text-center bg-white rounded-3">
          <div className="card-body py-4 text-muted">
            <i className="bi bi-journal-plus display-1 text-secondary mb-3"></i>
            <h4 className="fw-bold text-dark">No Course Selected</h4>
            <p className="lead mx-auto" style={{ maxWidth: '500px' }}>
              Select a course track from the dropdown above to manage its video curriculum, live class streams, slides, cheat sheets, and assessments.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddCourse;
