import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';

const CourseWorkspace = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Course Details State
  const [course, setCourse] = useState(null);
  const [isEditingDetails, setIsEditingDetails] = useState(false);

  // Modules State
  const [modules, setModules] = useState([]);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleCycle, setNewModuleCycle] = useState('Growth Cycle 1');
  const [newParentModuleId, setNewParentModuleId] = useState('');
  const [openModules, setOpenModules] = useState({});

  // Edit Module & Sub-Module Titles State
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [editingModuleTitle, setEditingModuleTitle] = useState('');
  const [isSavingModuleTitle, setIsSavingModuleTitle] = useState(false);

  const handleStartEditModule = (mod) => {
    setEditingModuleId(mod.id);
    setEditingModuleTitle(mod.title);
  };

  const handleCancelEditModule = () => {
    setEditingModuleId(null);
    setEditingModuleTitle('');
  };

  const handleSaveModuleTitle = async (modId) => {
    if (!editingModuleTitle.trim()) return;
    setIsSavingModuleTitle(true);
    try {
      await axios.put(`${API_URL}/api/modules/${modId}`, { title: editingModuleTitle.trim() }, getAuthHeaders());
      
      setModules(prev => prev.map(m => {
        if (m.id === modId) {
          return { ...m, title: editingModuleTitle.trim() };
        }
        if (m.sub_modules && m.sub_modules.length > 0) {
          const updatedSubs = m.sub_modules.map(sm => 
            sm.id === modId ? { ...sm, title: editingModuleTitle.trim() } : sm
          );
          return { ...m, sub_modules: updatedSubs };
        }
        return m;
      }));

      showMsg('Title updated successfully!');
      setEditingModuleId(null);
      setEditingModuleTitle('');
    } catch (err) {
      console.error("Save title error:", err);
      showMsg('Failed to update title', 'danger');
    } finally {
      setIsSavingModuleTitle(false);
    }
  };

  const toggleModuleOpen = (modId) => {
    setOpenModules(prev => ({
      ...prev,
      [modId]: !prev[modId]
    }));
  };

  const handleExpandAll = () => {
    const allOpen = {};
    modules.forEach(m => { allOpen[m.id] = true; });
    setOpenModules(allOpen);
  };

  const handleCollapseAll = () => {
    setOpenModules({});
  };

  const handleToggleLock = async (moduleId, currentLockStatus) => {
    const newLockStatus = !currentLockStatus;
    
    // Optimistic UI update
    setModules(prevModules =>
      prevModules.map(m => {
        if (m.id === moduleId) {
          return { ...m, is_locked: newLockStatus };
        }
        if (m.sub_modules && m.sub_modules.some(s => s.id === moduleId)) {
          return {
            ...m,
            sub_modules: m.sub_modules.map(s =>
              s.id === moduleId ? { ...s, is_locked: newLockStatus } : s
            )
          };
        }
        return m;
      })
    );

    try {
      await axios.patch(`${API_URL}/api/modules/${moduleId}/toggle-lock`, { is_locked: newLockStatus }, getAuthHeaders());
      showMsg(`Module ${newLockStatus ? 'locked' : 'unlocked'} successfully!`);
    } catch (err) {
      console.error("Toggle lock error:", err);
      showMsg('Failed to update module lock status', 'danger');
      fetchCourseData();
    }
  };

  const handleMoveModule = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= modules.length) return;

    const newModules = [...modules];
    const temp = newModules[index];
    newModules[index] = newModules[targetIndex];
    newModules[targetIndex] = temp;

    setModules(newModules);

    try {
      await Promise.all([
        axios.put(`${API_URL}/api/modules/${newModules[index].id}`, { display_order: index + 1 }, getAuthHeaders()),
        axios.put(`${API_URL}/api/modules/${newModules[targetIndex].id}`, { display_order: targetIndex + 1 }, getAuthHeaders())
      ]);
      showMsg('Module sequence order updated successfully!');
    } catch (err) {
      console.error("Move module error:", err);
      showMsg('Failed to update module sequence order', 'danger');
      fetchCourseData();
    }
  };

  const handleMoveSubModule = async (parentMod, subIdx, direction) => {
    const subModules = parentMod.sub_modules || [];
    const targetIdx = direction === 'up' ? subIdx - 1 : subIdx + 1;
    if (targetIdx < 0 || targetIdx >= subModules.length) return;

    const newSubModules = [...subModules];
    const temp = newSubModules[subIdx];
    newSubModules[subIdx] = newSubModules[targetIdx];
    newSubModules[targetIdx] = temp;

    setModules(prevModules =>
      prevModules.map(m =>
        m.id === parentMod.id ? { ...m, sub_modules: newSubModules } : m
      )
    );

    try {
      await Promise.all([
        axios.put(`${API_URL}/api/modules/${newSubModules[subIdx].id}`, { display_order: subIdx + 1 }, getAuthHeaders()),
        axios.put(`${API_URL}/api/modules/${newSubModules[targetIdx].id}`, { display_order: targetIdx + 1 }, getAuthHeaders())
      ]);
      showMsg('Sub-module sequence order updated successfully!');
    } catch (err) {
      console.error("Move sub-module error:", err);
      showMsg('Failed to update sub-module order', 'danger');
      fetchCourseData();
    }
  };

  // Reorganize Asset Tree Placement
  const handleReorganizeAsset = async (assetType, assetId, liveClassId) => {
    setLoading(true);
    try {
      await axios.put(`${API_URL}/api/courses/${courseId}/reorganize`, {
        assetType,
        assetId,
        liveClassId: liveClassId ? parseInt(liveClassId) : null
      }, getAuthHeaders());
      
      showMsg('Curriculum tree structure reorganized successfully!');
      fetchCourseData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to reorganize curriculum tree structure', 'danger');
    } finally {
      setLoading(false);
    }
  };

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

  const fetchCourseData = async () => {
    if (!courseId || courseId === 'undefined' || courseId === 'new') return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/courses/${courseId}`);
      setCourse(res.data);
      setModules(res.data.modules || []);
    } catch (err) {
      console.error(err);
      showMsg('Failed to fetch course details', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourseData();
    setIsEditingDetails(false);
  }, [courseId]);

  const handleUpdateDetails = async (e) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append('title', course.title);
    formData.append('description', course.description);
    formData.append('category', course.category);
    formData.append('difficulty', course.difficulty);
    formData.append('status', course.status);

    try {
      await axios.put(`${API_URL}/api/courses/${courseId}`, formData, {
        headers: {
          ...getAuthHeaders().headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      showMsg('Course details updated successfully!');
      setIsEditingDetails(false);
      fetchCourseData();
      
      // Notify sidebar to refresh course titles
      window.dispatchEvent(new Event('coursesUpdated'));
    } catch (err) {
      console.error(err);
      showMsg('Failed to update course details', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!window.confirm('WARNING: Are you sure you want to delete this entire course track? All modules, lectures, live classes, quizzes, and resources will be permanently removed!')) {
      return;
    }
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/courses/${courseId}`, getAuthHeaders());
      showMsg('Course deleted successfully!');
      
      // Notify sidebar to refresh
      window.dispatchEvent(new Event('coursesUpdated'));
      
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete course', 'danger');
      setLoading(false);
    }
  };

  const [quickSubTitles, setQuickSubTitles] = useState({});

  const handleQuickAddSubModule = async (parentMod) => {
    const title = quickSubTitles[parentMod.id];
    if (!title || !title.trim()) return;
    setLoading(true);
    const nextOrder = (parentMod.sub_modules ? parentMod.sub_modules.length : 0) + 1;
    try {
      await axios.post(
        `${API_URL}/api/courses/${courseId}/modules`,
        {
          title: title.trim(),
          learning_cycle: parentMod.learning_cycle || 'Growth Cycle 1',
          parent_module_id: parentMod.id,
          display_order: nextOrder
        },
        getAuthHeaders()
      );
      setQuickSubTitles(prev => ({ ...prev, [parentMod.id]: '' }));
      showMsg(`Sub-module "${title.trim()}" added as Sub-Module ${nextOrder} under ${parentMod.title}!`);
      setOpenModules(prev => ({ ...prev, [parentMod.id]: true }));
      fetchCourseData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to add sub-module', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    setLoading(true);

    let nextOrder = 1;
    if (newParentModuleId) {
      const pMod = modules.find(m => m.id === parseInt(newParentModuleId));
      nextOrder = pMod && pMod.sub_modules ? pMod.sub_modules.length + 1 : 1;
    } else {
      nextOrder = modules.length + 1;
    }

    try {
      await axios.post(
        `${API_URL}/api/courses/${courseId}/modules`,
        {
          title: newModuleTitle,
          learning_cycle: newModuleCycle,
          parent_module_id: newParentModuleId ? parseInt(newParentModuleId) : null,
          display_order: nextOrder
        },
        getAuthHeaders()
      );
      setNewModuleTitle('');
      setNewParentModuleId('');
      showMsg('Module added successfully!');
      fetchCourseData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to add module', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteModule = async (moduleId) => {
    if (!window.confirm('Delete this module? All subtopics, lectures, assessments, and cheat sheets inside will be deleted.')) {
      return;
    }
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/modules/${moduleId}`, getAuthHeaders());
      showMsg('Module deleted successfully!');
      fetchCourseData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete module', 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !course) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading Course Workspace...</span>
        </div>
        <p className="mt-2 text-muted small fw-semibold">Loading Course Workspace...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="card border-0 shadow-sm rounded-4 p-5 text-center my-4 bg-white">
        <div className="text-warning mb-3">
          <i className="bi bi-exclamation-triangle-fill display-3"></i>
        </div>
        <h4 className="fw-bold text-dark">Course Not Found</h4>
        <p className="text-muted small mb-4">
          Unable to load course track #{courseId}. The track might have been removed or the server could not be reached.
        </p>
        <div className="d-flex justify-content-center gap-2">
          <button type="button" className="btn btn-primary btn-sm px-4 fw-bold" onClick={fetchCourseData}>
            <i className="bi bi-arrow-clockwise me-1.5"></i> Retry
          </button>
          <Link to="/" className="btn btn-outline-secondary btn-sm px-4 fw-bold">
            <i className="bi bi-house me-1.5"></i> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Course Header Banner */}
      <div className="d-flex justify-content-between align-items-center mb-4 p-4 border rounded-3 bg-white shadow-sm">
        <div>
          <span className="badge bg-primary rounded-pill mb-1.5 uppercase text-xs fw-semibold font-monospace tracking-wide">
            Course Workspace
          </span>
          <h2 className="fw-bold mb-1 text-dark">{course.title}</h2>
          <p className="text-muted small mb-0">Manage course parameters, structure learning cycles, and configure module-specific assets.</p>
        </div>
        <button 
          type="button" 
          className="btn btn-outline-danger d-flex align-items-center gap-1.5 fw-bold"
          onClick={handleDeleteCourse}
        >
          <i className="bi bi-trash-fill"></i>
          Delete Course Track
        </button>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show mb-4`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      {/* Course Details Panel (At the top, full width) */}
      <div className="card shadow-sm rounded-4 bg-white border-0 mb-4" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
        <div className="card-header bg-transparent border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0 text-dark"><i className="bi bi-info-circle text-primary me-2"></i>Course Parameters & Settings</h6>
          <button 
            type="button" 
            className="btn btn-xs btn-outline-primary py-1 px-2.5 rounded fw-semibold text-xs" 
            style={{ fontSize: '11px' }}
            onClick={() => setIsEditingDetails(!isEditingDetails)}
          >
            {isEditingDetails ? 'Cancel' : 'Edit Details'}
          </button>
        </div>
        
        <div className="card-body p-4">
          {!isEditingDetails ? (
            <div className="row g-4 align-items-start">
              <div className="col-md-7 border-end border-light pe-md-4">
                <span className="small text-muted d-block fw-semibold mb-1" style={{ fontSize: '11px' }}>Overview Description</span>
                <p className="text-dark small mb-0" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>{course.description || 'No description provided.'}</p>
              </div>
              <div className="col-md-5 ps-md-4">
                <div className="row g-3">
                  <div className="col-6">
                    <span className="small text-muted d-block fw-semibold mb-1" style={{ fontSize: '11px' }}>Category Track</span>
                    <span className="badge bg-secondary-subtle text-secondary fw-semibold mt-0.5" style={{ fontSize: '11px' }}>{course.category}</span>
                  </div>
                  <div className="col-6">
                    <span className="small text-muted d-block fw-semibold mb-1" style={{ fontSize: '11px' }}>Difficulty Level</span>
                    <span className="badge bg-primary-subtle text-primary fw-semibold mt-0.5" style={{ fontSize: '11px' }}>{course.difficulty}</span>
                  </div>
                  <div className="col-6">
                    <span className="small text-muted d-block fw-semibold mb-1" style={{ fontSize: '11px' }}>Status</span>
                    <span className={`badge ${course.status === 'Published' ? 'bg-success' : 'bg-warning text-dark'} fw-semibold mt-0.5`} style={{ fontSize: '11px' }}>{course.status}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpdateDetails}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-secondary">Course Title</label>
                  <input 
                    type="text" 
                    className="form-control form-control-sm"
                    required
                    value={course.title}
                    onChange={(e) => setCourse({ ...course, title: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-secondary">Category</label>
                  <select 
                    className="form-select form-select-sm"
                    value={course.category}
                    onChange={(e) => setCourse({ ...course, category: e.target.value })}
                  >
                    <option value="AI & Data Science">AI & Data Science</option>
                    <option value="Fullstack Development">Fullstack Development</option>
                    <option value="Cloud Engineering">Cloud Engineering</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                    <option value="System Design">System Design</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold text-secondary">Description</label>
                  <textarea 
                    className="form-control form-control-sm"
                    rows="3"
                    required
                    value={course.description}
                    onChange={(e) => setCourse({ ...course, description: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-secondary">Difficulty</label>
                  <select 
                    className="form-select form-select-sm"
                    value={course.difficulty}
                    onChange={(e) => setCourse({ ...course, difficulty: e.target.value })}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-secondary">Status</label>
                  <select 
                    className="form-select form-select-sm"
                    value={course.status}
                    onChange={(e) => setCourse({ ...course, status: e.target.value })}
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
                <div className="col-12 text-end mt-3">
                  <button type="submit" className="btn btn-primary btn-sm fw-bold py-1.5 px-4">
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Add Module Section */}
      <div className="card shadow-sm rounded-4 bg-white border-0 mb-4" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
        <div className="card-header bg-transparent border-bottom py-3 px-4">
          <h6 className="fw-bold mb-0 text-dark"><i className="bi bi-folder-plus text-primary me-2"></i>Create New Module</h6>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleAddModule}>
                <div className="row g-3 align-items-end">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Module Title</label>
                    <input 
                      type="text" 
                      className="form-control form-control-sm"
                      required
                      placeholder="e.g. Introduction to HTML & CSS"
                      value={newModuleTitle}
                      onChange={(e) => setNewModuleTitle(e.target.value)}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Parent Main Module (Optional)</label>
                    <select 
                      className="form-select form-select-sm"
                      value={newParentModuleId}
                      onChange={(e) => setNewParentModuleId(e.target.value)}
                    >
                      <option value="">None (Create as Main Module)</option>
                      {modules.map((m) => (
                        <option key={m.id} value={m.id}>📂 Under {m.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Timeline Cycle</label>
                    <select 
                      className="form-select form-select-sm"
                      value={newModuleCycle}
                      onChange={(e) => setNewModuleCycle(e.target.value)}
                    >
                      <option value="Growth Cycle 1">Growth Cycle 1 (Goal 1)</option>
                      <option value="Growth Cycle 2">Growth Cycle 2 (Goal 2)</option>
                      <option value="Growth Cycle 3">Growth Cycle 3 (Goal 3)</option>
                    </select>
                  </div>
                  <div className="col-md-2">
                    <button type="submit" className="btn btn-dark btn-sm w-100 py-1.5 fw-bold">
                      Add Module
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* Module List Grid */}
          <div className="mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h5 className="fw-bold text-dark mb-0">
                <i className="bi bi-list-nested text-secondary me-2"></i>
                Course Curriculum Structure ({modules.length} Modules)
              </h5>
              {modules.length > 0 && (
                <div className="d-flex gap-2">
                  <button 
                    type="button" 
                    className="btn btn-xs btn-outline-secondary py-1 px-2.5 rounded font-monospace fw-semibold" 
                    style={{ fontSize: '11px' }}
                    onClick={handleExpandAll}
                  >
                    <i className="bi bi-arrows-expand me-1"></i> Expand All
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-xs btn-outline-secondary py-1 px-2.5 rounded font-monospace fw-semibold" 
                    style={{ fontSize: '11px' }}
                    onClick={handleCollapseAll}
                  >
                    <i className="bi bi-arrows-collapse me-1"></i> Collapse All
                  </button>
                </div>
              )}
            </div>

            {modules.length === 0 ? (
              <div className="alert alert-light border border-dashed rounded-3 p-5 text-center text-muted shadow-sm">
                <i className="bi bi-folder-x display-4 d-block mb-3"></i>
                <h6 className="fw-bold mb-1">No Modules Registered</h6>
                <p className="small mb-0">Use the form above to add a module block and begin mapping topics.</p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3.5">
                {modules.map((mod, idx) => {
                  const isOpen = !!openModules[mod.id]; // Default closed (false)

                  return (
                    <div key={mod.id} className="card shadow-sm rounded-4 bg-white border-0 overflow-hidden mb-4" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
                      {/* Module Card Header */}
                      <div className="card-header bg-light border-bottom p-3 d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                          <button 
                            type="button" 
                            className="btn btn-sm btn-outline-secondary py-0.5 px-2 d-flex align-items-center gap-1.5 border-secondary border-opacity-20 bg-white shadow-xs"
                            onClick={() => toggleModuleOpen(mod.id)}
                            title={isOpen ? "Collapse Module" : "Expand Module"}
                          >
                            <i className={`bi bi-chevron-${isOpen ? 'up' : 'down'} text-dark fw-bold`}></i>
                            <span className="small fw-bold text-dark" style={{ fontSize: '10px' }}>{isOpen ? 'Close' : 'Open'}</span>
                          </button>

                          <span className="badge bg-secondary fw-semibold font-monospace" style={{ fontSize: '10px' }}>Module {idx + 1}</span>
                          
                          {editingModuleId === mod.id ? (
                            <div className="d-flex align-items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <input 
                                type="text" 
                                className="form-control form-control-sm py-0.5 px-2 fw-bold" 
                                style={{ fontSize: '0.94rem', width: '280px' }}
                                value={editingModuleTitle} 
                                onChange={(e) => setEditingModuleTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveModuleTitle(mod.id);
                                  if (e.key === 'Escape') handleCancelEditModule();
                                }}
                                autoFocus
                              />
                              <button 
                                type="button" 
                                className="btn btn-sm btn-success py-0.5 px-2"
                                onClick={() => handleSaveModuleTitle(mod.id)}
                                disabled={isSavingModuleTitle}
                                title="Save Title"
                              >
                                <i className="bi bi-check-lg"></i>
                              </button>
                              <button 
                                type="button" 
                                className="btn btn-sm btn-outline-secondary py-0.5 px-2"
                                onClick={handleCancelEditModule}
                                title="Cancel"
                              >
                                <i className="bi bi-x-lg"></i>
                              </button>
                            </div>
                          ) : (
                            <div className="d-flex align-items-center gap-1.5">
                              <h5 
                                className="mb-0 fw-bold text-dark cursor-pointer" 
                                onClick={() => toggleModuleOpen(mod.id)} 
                                style={{ fontSize: '0.94rem', userSelect: 'none' }}
                              >
                                {mod.title}
                              </h5>
                              <button 
                                type="button" 
                                className="btn btn-sm btn-link text-secondary p-0 ms-1"
                                style={{ fontSize: '0.85rem' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEditModule(mod);
                                }}
                                title="Edit Module Name"
                              >
                                <i className="bi bi-pencil-square text-primary"></i>
                              </button>
                            </div>
                          )}
                          {mod.is_locked && (
                            <span className="badge bg-danger text-white rounded-pill px-2 py-0.5 d-flex align-items-center gap-1 shadow-2xs" style={{ fontSize: '9px', fontWeight: 600 }}>
                              <i className="bi bi-lock-fill"></i> Locked
                            </span>
                          )}
                          {mod.learning_cycle && (
                            <span className="badge bg-primary-subtle text-primary rounded-pill px-2.5 py-1" style={{ fontSize: '9px' }}>{mod.learning_cycle}</span>
                          )}
                        </div>

                        <div className="d-flex align-items-center gap-2">
                          {/* Small Lock Toggle Switch */}
                          <div 
                            className={`d-flex align-items-center gap-1.5 px-2 py-1 rounded-pill border transition-all ${
                              mod.is_locked 
                                ? 'bg-danger-subtle border-danger border-opacity-25 text-danger' 
                                : 'bg-white border-secondary border-opacity-20 text-muted'
                            } shadow-xs cursor-pointer`}
                            style={{ cursor: 'pointer', userSelect: 'none' }}
                            onClick={() => handleToggleLock(mod.id, mod.is_locked)}
                            title={mod.is_locked ? "Module is locked for students. Click to unlock" : "Module is unlocked. Click to lock"}
                          >
                            <div className="form-check form-switch m-0 p-0 d-flex align-items-center" style={{ minHeight: 'auto' }}>
                              <input 
                                className="form-check-input m-0 cursor-pointer" 
                                type="checkbox" 
                                role="switch" 
                                id={`lock-switch-${mod.id}`}
                                checked={!!mod.is_locked}
                                onChange={() => {}}
                                style={{ 
                                  width: '26px', 
                                  height: '14px', 
                                  cursor: 'pointer',
                                  backgroundColor: mod.is_locked ? '#dc3545' : '#cbd5e1',
                                  borderColor: mod.is_locked ? '#dc3545' : '#cbd5e1'
                                }}
                              />
                            </div>
                            <span 
                              className="fw-bold d-flex align-items-center gap-1" 
                              style={{ fontSize: '10.5px', lineHeight: 1 }}
                            >
                              <i className={`bi ${mod.is_locked ? 'bi-lock-fill text-danger' : 'bi-unlock text-secondary'}`}></i>
                              <span>{mod.is_locked ? 'Locked' : 'Unlocked'}</span>
                            </span>
                          </div>

                          {/* Module Reordering Up & Down Swapping Buttons */}
                          <div className="btn-group btn-group-sm me-1">
                            <button
                              type="button"
                              className="btn btn-outline-secondary py-0.5 px-2 bg-white"
                              disabled={idx === 0}
                              onClick={() => handleMoveModule(idx, 'up')}
                              title="Move Module Up (becomes previous module)"
                            >
                              <i className="bi bi-arrow-up-short fs-6"></i>
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary py-0.5 px-2 bg-white"
                              disabled={idx === modules.length - 1}
                              onClick={() => handleMoveModule(idx, 'down')}
                              title="Move Module Down (becomes next module)"
                            >
                              <i className="bi bi-arrow-down-short fs-6"></i>
                            </button>
                          </div>

                          <button 
                            type="button" 
                            className="btn btn-link text-danger p-0 border-0 fs-6 ms-1" 
                            onClick={() => handleDeleteModule(mod.id)}
                            title="Delete Module"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </div>
                      
                      {/* Collapsible Card Body */}
                      {isOpen && (
                        <div className="card-body p-4 bg-light bg-opacity-25">
                          {/* Sub-Modules Header & Quick Add Control */}
                          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2 pb-2 border-bottom">
                            <span className="small text-dark fw-bold font-monospace text-uppercase" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
                              📂 Sub-Modules under {mod.title} ({mod.sub_modules ? mod.sub_modules.length : 0})
                            </span>

                            {/* Quick Add Sub-Module Control */}
                            <div className="d-flex align-items-center gap-2">
                              <input 
                                type="text" 
                                className="form-control form-control-sm bg-white border-secondary border-opacity-25" 
                                placeholder={`Add Sub-Module to ${mod.title}...`}
                                value={quickSubTitles[mod.id] || ''}
                                onChange={(e) => setQuickSubTitles(prev => ({ ...prev, [mod.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleQuickAddSubModule(mod);
                                  }
                                }}
                                style={{ minWidth: '220px', fontSize: '0.8rem' }}
                              />
                              <button 
                                type="button" 
                                className="btn btn-primary btn-sm px-3 py-1 fw-bold text-nowrap"
                                onClick={() => handleQuickAddSubModule(mod)}
                                style={{ fontSize: '0.78rem' }}
                              >
                                <i className="bi bi-plus-lg me-1"></i> Add Sub-Module
                              </button>
                            </div>
                          </div>

                          {(!mod.sub_modules || mod.sub_modules.length === 0) && (
                            <div className="alert alert-light border border-dashed rounded-3 p-3 text-center text-muted mb-4 shadow-xs">
                              <span className="small">No sub-modules added under <strong>{mod.title}</strong> yet. Type a title in the box above and click <strong>Add Sub-Module</strong>!</span>
                            </div>
                          )}

                          {mod.sub_modules && mod.sub_modules.length > 0 ? (
                            <div className="mb-4">
                              <div className="d-flex flex-column gap-3">
                                {mod.sub_modules.map((subMod, subIdx) => (
                                  <div key={subMod.id} className="card border rounded-3 bg-white p-3 shadow-xs">
                                    <div className="d-flex justify-content-between align-items-center mb-2.5">
                                        <div className="d-flex align-items-center gap-2">
                                          <span className="badge bg-dark fw-semibold" style={{ fontSize: '10px' }}>Sub-Module {subIdx + 1}</span>
                                          
                                          {editingModuleId === subMod.id ? (
                                            <div className="d-flex align-items-center gap-1.5">
                                              <input 
                                                type="text" 
                                                className="form-control form-control-sm py-0.5 px-2 fw-bold" 
                                                style={{ fontSize: '0.9rem', width: '260px' }}
                                                value={editingModuleTitle} 
                                                onChange={(e) => setEditingModuleTitle(e.target.value)}
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Enter') handleSaveModuleTitle(subMod.id);
                                                  if (e.key === 'Escape') handleCancelEditModule();
                                                }}
                                                autoFocus
                                              />
                                              <button 
                                                type="button" 
                                                className="btn btn-sm btn-success py-0.5 px-2"
                                                onClick={() => handleSaveModuleTitle(subMod.id)}
                                                disabled={isSavingModuleTitle}
                                                title="Save Title"
                                              >
                                                <i className="bi bi-check-lg"></i>
                                              </button>
                                              <button 
                                                type="button" 
                                                className="btn btn-sm btn-outline-secondary py-0.5 px-2"
                                                onClick={handleCancelEditModule}
                                                title="Cancel"
                                              >
                                                <i className="bi bi-x-lg"></i>
                                              </button>
                                            </div>
                                          ) : (
                                            <div className="d-flex align-items-center gap-1.5">
                                              <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '0.9rem' }}>{subMod.title}</h6>
                                              <button 
                                                type="button" 
                                                className="btn btn-sm btn-link text-secondary p-0 ms-1"
                                                style={{ fontSize: '0.82rem' }}
                                                onClick={() => handleStartEditModule(subMod)}
                                                title="Edit Sub-Module Name"
                                              >
                                                <i className="bi bi-pencil text-primary"></i>
                                              </button>
                                            </div>
                                          )}
                                          {subMod.is_locked && (
                                            <span className="badge bg-danger text-white rounded-pill px-2 py-0.5 d-flex align-items-center gap-1 shadow-2xs" style={{ fontSize: '8.5px', fontWeight: 600 }}>
                                              <i className="bi bi-lock-fill"></i> Locked
                                            </span>
                                          )}
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                          {/* Small Lock Toggle Switch for Sub-module */}
                                          <div 
                                            className={`d-flex align-items-center gap-1.5 px-2 py-0.5 rounded-pill border transition-all ${
                                              subMod.is_locked 
                                                ? 'bg-danger-subtle border-danger border-opacity-25 text-danger' 
                                                : 'bg-light border-secondary border-opacity-20 text-muted'
                                            } shadow-xs cursor-pointer`}
                                            style={{ cursor: 'pointer', userSelect: 'none' }}
                                            onClick={() => handleToggleLock(subMod.id, subMod.is_locked)}
                                            title={subMod.is_locked ? "Sub-Module is locked for students. Click to unlock" : "Sub-Module is unlocked. Click to lock"}
                                          >
                                            <div className="form-check form-switch m-0 p-0 d-flex align-items-center" style={{ minHeight: 'auto' }}>
                                              <input 
                                                className="form-check-input m-0 cursor-pointer" 
                                                type="checkbox" 
                                                role="switch" 
                                                id={`lock-switch-${subMod.id}`}
                                                checked={!!subMod.is_locked}
                                                onChange={() => {}}
                                                style={{ 
                                                  width: '22px', 
                                                  height: '12px', 
                                                  cursor: 'pointer',
                                                  backgroundColor: subMod.is_locked ? '#dc3545' : '#cbd5e1',
                                                  borderColor: subMod.is_locked ? '#dc3545' : '#cbd5e1'
                                                }}
                                              />
                                            </div>
                                            <span 
                                              className="fw-bold d-flex align-items-center gap-1" 
                                              style={{ fontSize: '10px', lineHeight: 1 }}
                                            >
                                              <i className={`bi ${subMod.is_locked ? 'bi-lock-fill text-danger' : 'bi-unlock text-secondary'}`}></i>
                                              <span>{subMod.is_locked ? 'Locked' : 'Unlocked'}</span>
                                            </span>
                                          </div>

                                          <div className="btn-group btn-group-sm me-2">
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary py-0.5 px-2 bg-white"
                                            disabled={subIdx === 0}
                                            onClick={() => handleMoveSubModule(mod, subIdx, 'up')}
                                            title="Move Sub-Module Up"
                                          >
                                            <i className="bi bi-arrow-up-short fs-6"></i>
                                          </button>
                                          <button
                                            type="button"
                                            className="btn btn-outline-secondary py-0.5 px-2 bg-white"
                                            disabled={subIdx === mod.sub_modules.length - 1}
                                            onClick={() => handleMoveSubModule(mod, subIdx, 'down')}
                                            title="Move Sub-Module Down"
                                          >
                                            <i className="bi bi-arrow-down-short fs-6"></i>
                                          </button>
                                        </div>
                                        <button 
                                          type="button"
                                          className="btn btn-link text-danger p-0 border-0 fs-6"
                                          onClick={() => handleDeleteModule(subMod.id)}
                                          title="Delete Sub-Module"
                                        >
                                          <i className="bi bi-trash"></i>
                                        </button>
                                      </div>
                                    </div>
                                    {/* Sub-Module Asset Buttons */}
                                    <div className="row g-2 mb-2">
                                      <div className="col-md-3 col-6">
                                        <Link 
                                          to={`/course/${courseId}/module/${subMod.id}/webinars`} 
                                          className="btn btn-outline-warning btn-sm w-100 py-1.5 text-dark fw-semibold text-truncate d-flex align-items-center justify-content-center gap-1.5"
                                          style={{ fontSize: '0.78rem' }}
                                        >
                                          <i className="bi bi-camera-video-fill text-warning"></i> Live Webinars ({subMod.live_classes?.length || 0})
                                        </Link>
                                      </div>
                                      <div className="col-md-3 col-6">
                                        <Link 
                                          to={`/course/${courseId}/module/${subMod.id}/cheatsheets`} 
                                          className="btn btn-outline-info btn-sm w-100 py-1.5 text-dark fw-semibold text-truncate d-flex align-items-center justify-content-center gap-1.5"
                                          style={{ fontSize: '0.78rem' }}
                                        >
                                          <i className="bi bi-file-earmark-text-fill text-info"></i> Cheat Sheets ({subMod.materials?.length || 0})
                                        </Link>
                                      </div>
                                      <div className="col-md-3 col-6">
                                        <Link 
                                          to={`/course/${courseId}/module/${subMod.id}/assessments`} 
                                          className="btn btn-outline-danger btn-sm w-100 py-1.5 text-dark fw-semibold text-truncate d-flex align-items-center justify-content-center gap-1.5"
                                          style={{ fontSize: '0.78rem' }}
                                        >
                                          <i className="bi bi-clipboard-check-fill text-danger"></i> Assessments ({subMod.assessments?.length || 0})
                                        </Link>
                                      </div>
                                      <div className="col-md-3 col-6">
                                        <Link 
                                          to={`/course/${courseId}/module/${subMod.id}/coding-labs`} 
                                          className="btn btn-outline-success btn-sm w-100 py-1.5 text-dark fw-semibold text-truncate d-flex align-items-center justify-content-center gap-1.5"
                                          style={{ fontSize: '0.78rem' }}
                                        >
                                          <i className="bi bi-code-slash text-success"></i> Coding Labs ({subMod.coding_practices?.length || 0})
                                        </Link>
                                      </div>
                                    </div>

                                    {/* Nested Curriculum Tree Organizer for this Sub-Module */}
                                    {(() => {
                                      const classes = subMod.live_classes || [];
                                      const materials = subMod.materials || [];
                                      const assessments = subMod.assessments || [];
                                      const coding = subMod.coding_practices || [];

                                      const unassignedMaterials = materials.filter(m => !m.live_class_id);
                                      const unassignedAssessments = assessments.filter(a => !a.live_class_id);
                                      const unassignedCoding = coding.filter(c => !c.live_class_id);

                                      if (classes.length === 0 && unassignedMaterials.length === 0 && unassignedAssessments.length === 0 && unassignedCoding.length === 0) {
                                        return null;
                                      }

                                      return (
                                        <div className="mt-3 pt-3 border-top">
                                          <span className="small text-muted d-block fw-bold mb-2.5 font-monospace text-uppercase" style={{ fontSize: '10px', letterSpacing: '0.5px' }}>
                                            🌳 {subMod.title} Topic Tree & Organizer ({classes.length} Webinars, {materials.length + assessments.length + coding.length} Assets)
                                          </span>

                                          <div className="d-flex flex-column gap-2.5 mb-2">
                                            {classes.map((lc) => {
                                               const classMaterials = materials.filter(m => m.live_class_id === lc.id);
                                               const classAssessments = assessments.filter(a => a.live_class_id === lc.id);
                                               const classCoding = coding.filter(c => c.live_class_id === lc.id).sort((a, b) => {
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

                                              return (
                                                <div key={lc.id} className="border border-secondary border-opacity-15 rounded-3 bg-light bg-opacity-50 p-2.5 shadow-xs">
                                                  <div className="d-flex justify-content-between align-items-center mb-2">
                                                    <div className="d-flex align-items-center gap-2">
                                                      <div className="bg-warning bg-opacity-10 text-warning-emphasis rounded-circle p-1.5 d-flex align-items-center justify-content-center" style={{ width: '24px', height: '24px' }}>
                                                        <i className="bi bi-camera-video-fill" style={{ fontSize: '0.7rem' }}></i>
                                                      </div>
                                                      <span className="fw-bold text-dark" style={{ fontSize: '0.85rem' }}>{lc.title}</span>
                                                      <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Webinar</span>
                                                    </div>
                                                  </div>

                                                  <div className="d-flex flex-column gap-1.5 ms-3 border-start ps-2.5 border-secondary border-opacity-20">
                                                    {classMaterials.length === 0 && classAssessments.length === 0 && classCoding.length === 0 && (
                                                      <span className="text-muted small italic py-0.5" style={{ fontSize: '11px' }}>No assets linked to this webinar yet.</span>
                                                    )}

                                                    {classMaterials.map(mat => (
                                                      <div key={mat.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.78rem' }}>
                                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                                          <i className="bi bi-file-earmark-arrow-down-fill text-info"></i>
                                                          <span className="text-dark fw-semibold text-truncate">{mat.title}</span>
                                                          <span className="text-muted text-xs font-monospace">Study Guide</span>
                                                        </div>
                                                        <select 
                                                          className="form-select form-select-xs py-0.5 px-1.5" 
                                                          style={{ fontSize: '10px', width: '160px' }}
                                                          value={mat.live_class_id || lc.id}
                                                          onChange={(e) => handleReorganizeAsset('material', mat.id, e.target.value)}
                                                        >
                                                          <option value="">Unassigned</option>
                                                          {classes.map(c => (
                                                            <option key={c.id} value={c.id}>{c.title}</option>
                                                          ))}
                                                        </select>
                                                      </div>
                                                    ))}

                                                    {classAssessments.map(ass => (
                                                      <div key={ass.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.78rem' }}>
                                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                                          <i className="bi bi-clipboard-check-fill text-danger"></i>
                                                          <span className="text-dark fw-semibold text-truncate">{ass.title}</span>
                                                          <span className="text-muted text-xs font-monospace">Quiz MCQ</span>
                                                        </div>
                                                        <select 
                                                          className="form-select form-select-xs py-0.5 px-1.5" 
                                                          style={{ fontSize: '10px', width: '160px' }}
                                                          value={ass.live_class_id || lc.id}
                                                          onChange={(e) => handleReorganizeAsset('assessment', ass.id, e.target.value)}
                                                        >
                                                          <option value="">Unassigned</option>
                                                          {classes.map(c => (
                                                            <option key={c.id} value={c.id}>{c.title}</option>
                                                          ))}
                                                        </select>
                                                      </div>
                                                    ))}

                                                    {classCoding.map(cp => (
                                                      <div key={cp.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.78rem' }}>
                                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                                          <i className="bi bi-code-slash text-dark"></i>
                                                          <span className="text-dark fw-semibold text-truncate">{cp.title}</span>
                                                          <span className="text-muted text-xs font-monospace">Coding Lab</span>
                                                        </div>
                                                        <select 
                                                          className="form-select form-select-xs py-0.5 px-1.5" 
                                                          style={{ fontSize: '10px', width: '160px' }}
                                                          value={cp.live_class_id || lc.id}
                                                          onChange={(e) => handleReorganizeAsset('coding_practice', cp.id, e.target.value)}
                                                        >
                                                          <option value="">Unassigned</option>
                                                          {classes.map(c => (
                                                            <option key={c.id} value={c.id}>{c.title}</option>
                                                          ))}
                                                        </select>
                                                      </div>
                                                    ))}
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>

                                          {/* Unassigned Pool for this Sub-Module */}
                                          {(unassignedMaterials.length > 0 || unassignedAssessments.length > 0 || unassignedCoding.length > 0) && (
                                            <div className="border border-dashed border-secondary border-opacity-25 rounded-3 p-2 bg-white mt-2">
                                              <span className="fw-bold text-secondary text-uppercase font-monospace d-block mb-1.5" style={{ fontSize: '10px' }}>
                                                📌 Unassigned Assets in {subMod.title}
                                              </span>
                                              <div className="d-flex flex-column gap-1.5">
                                                {unassignedMaterials.map(mat => (
                                                  <div key={mat.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border" style={{ fontSize: '0.78rem' }}>
                                                    <div className="d-flex align-items-center gap-2 text-truncate">
                                                      <i className="bi bi-file-earmark-arrow-down-fill text-info"></i>
                                                      <span className="text-dark fw-semibold text-truncate">{mat.title}</span>
                                                      <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Study Guide</span>
                                                    </div>
                                                    <select 
                                                      className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                                      style={{ fontSize: '10px', width: '160px' }}
                                                      value=""
                                                      onChange={(e) => handleReorganizeAsset('material', mat.id, e.target.value)}
                                                    >
                                                      <option value="">Assign to Class...</option>
                                                      {classes.map(c => (
                                                        <option key={c.id} value={c.id}>{c.title}</option>
                                                      ))}
                                                    </select>
                                                  </div>
                                                ))}
                                                {unassignedAssessments.map(ass => (
                                                  <div key={ass.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border" style={{ fontSize: '0.78rem' }}>
                                                    <div className="d-flex align-items-center gap-2 text-truncate">
                                                      <i className="bi bi-clipboard-check-fill text-danger"></i>
                                                      <span className="text-dark fw-semibold text-truncate">{ass.title}</span>
                                                      <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Quiz MCQ</span>
                                                    </div>
                                                    <select 
                                                      className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                                      style={{ fontSize: '10px', width: '160px' }}
                                                      value=""
                                                      onChange={(e) => handleReorganizeAsset('assessment', ass.id, e.target.value)}
                                                    >
                                                      <option value="">Assign to Class...</option>
                                                      {classes.map(c => (
                                                        <option key={c.id} value={c.id}>{c.title}</option>
                                                      ))}
                                                    </select>
                                                  </div>
                                                ))}
                                                {unassignedCoding.map(cp => (
                                                  <div key={cp.id} className="d-flex align-items-center justify-content-between bg-white p-1.5 rounded-2 border" style={{ fontSize: '0.78rem' }}>
                                                    <div className="d-flex align-items-center gap-2 text-truncate">
                                                      <i className="bi bi-code-slash text-dark"></i>
                                                      <span className="text-dark fw-semibold text-truncate">{cp.title}</span>
                                                      <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Coding Lab</span>
                                                    </div>
                                                    <select 
                                                      className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                                      style={{ fontSize: '10px', width: '160px' }}
                                                      value=""
                                                      onChange={(e) => handleReorganizeAsset('coding_practice', cp.id, e.target.value)}
                                                    >
                                                      <option value="">Assign to Class...</option>
                                                      {classes.map(c => (
                                                        <option key={c.id} value={c.id}>{c.title}</option>
                                                      ))}
                                                    </select>
                                                  </div>
                                                ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          {(!mod.sub_modules || mod.sub_modules.length === 0) && (
                            <>
                              <span className="small text-muted d-block fw-bold mb-2.5 font-monospace text-uppercase" style={{ fontSize: '10px', letterSpacing: '0.5px' }}>
                                Curriculum Asset Editors
                              </span>
                              <div className="row g-2">
                                <div className="col-md-4 col-sm-6">
                                  <Link 
                                    to={`/course/${courseId}/module/${mod.id}/webinars`} 
                                    className="btn btn-outline-dark w-100 p-3 text-start d-flex align-items-center gap-3 bg-white shadow-sm border border-secondary border-opacity-10 hover-border-primary transition-all rounded-3"
                                  >
                                    <div className="bg-warning bg-opacity-10 text-warning-emphasis rounded-circle p-2.5 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                                      <i className="bi bi-camera-video-fill fs-5"></i>
                                    </div>
                                    <div className="text-truncate">
                                      <span className="fw-bold d-block text-dark" style={{ fontSize: '0.82rem' }}>Live Webinars</span>
                                      <small className="text-muted" style={{ fontSize: '0.7rem' }}>Live classrooms ({mod.live_classes?.length || 0})</small>
                                    </div>
                                  </Link>
                                </div>

                                <div className="col-md-4 col-sm-6">
                                  <Link 
                                    to={`/course/${courseId}/module/${mod.id}/cheatsheets`} 
                                    className="btn btn-outline-dark w-100 p-3 text-start d-flex align-items-center gap-3 bg-white shadow-sm border border-secondary border-opacity-10 hover-border-primary transition-all rounded-3"
                                  >
                                    <div className="bg-info bg-opacity-10 text-info-emphasis rounded-circle p-2.5 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                                      <i className="bi bi-file-earmark-arrow-down-fill fs-5"></i>
                                    </div>
                                    <div className="text-truncate">
                                      <span className="fw-bold d-block text-dark" style={{ fontSize: '0.82rem' }}>Cheat Sheets</span>
                                      <small className="text-muted" style={{ fontSize: '0.7rem' }}>Resource slides ({mod.materials?.length || 0})</small>
                                    </div>
                                  </Link>
                                </div>

                                <div className="col-md-4 col-sm-6">
                                  <Link 
                                    to={`/course/${courseId}/module/${mod.id}/assessments`} 
                                    className="btn btn-outline-dark w-100 p-3 text-start d-flex align-items-center gap-3 bg-white shadow-sm border border-secondary border-opacity-10 hover-border-primary transition-all rounded-3"
                                  >
                                    <div className="bg-danger bg-opacity-10 text-danger rounded-circle p-2.5 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                                      <i className="bi bi-clipboard-check-fill fs-5"></i>
                                    </div>
                                    <div className="text-truncate">
                                      <span className="fw-bold d-block text-dark" style={{ fontSize: '0.82rem' }}>Assessments</span>
                                      <small className="text-muted" style={{ fontSize: '0.7rem' }}>Quiz checkpoints ({mod.assessments?.length || 0})</small>
                                    </div>
                                  </Link>
                                </div>

                                <div className="col-md-4 col-sm-6">
                                  <Link 
                                    to={`/course/${courseId}/module/${mod.id}/coding-labs`} 
                                    className="btn btn-outline-dark w-100 p-3 text-start d-flex align-items-center gap-3 bg-white shadow-sm border border-secondary border-opacity-10 hover-border-primary transition-all rounded-3"
                                  >
                                    <div className="bg-dark bg-opacity-10 text-dark rounded-circle p-2.5 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                                      <i className="bi bi-code-slash fs-5"></i>
                                    </div>
                                    <div className="text-truncate">
                                      <span className="fw-bold d-block text-dark" style={{ fontSize: '0.82rem' }}>Coding Labs</span>
                                      <small className="text-muted" style={{ fontSize: '0.7rem' }}>Code sandbox tests ({mod.coding_practices?.length || 0})</small>
                                    </div>
                                  </Link>
                                </div>
                              </div>
                            </>
                          )}

                          {/* Interactive Curriculum Tree Organizer (For Main Module assets when no sub-modules exist) */}
                          {(!mod.sub_modules || mod.sub_modules.length === 0) && (
                            <div className="mt-4 border-top pt-4">
                              <span className="small text-muted d-block fw-bold mb-3 font-monospace text-uppercase" style={{ fontSize: '10px', letterSpacing: '0.5px' }}>
                                🌳 Curriculum Tree Map & Organizer
                              </span>
                              
                              {(() => {
                                const allAvailableClasses = [
                                  ...(mod.live_classes || []),
                                  ...(mod.sub_modules || []).flatMap(s => s.live_classes || [])
                                ];
                                const allMaterials = [
                                  ...(mod.materials || []),
                                  ...(mod.sub_modules || []).flatMap(s => s.materials || [])
                                ];
                                const allAssessments = [
                                  ...(mod.assessments || []),
                                  ...(mod.sub_modules || []).flatMap(s => s.assessments || [])
                                ];
                                const allCoding = [
                                  ...(mod.coding_practices || []),
                                  ...(mod.sub_modules || []).flatMap(s => s.coding_practices || [])
                                ];

                                if (allAvailableClasses.length === 0) {
                                  return (
                                    <div className="alert alert-info py-3 px-3 rounded-3 mb-3 border-0 bg-light" style={{ fontSize: '0.82rem' }}>
                                      <i className="bi bi-info-circle me-1.5 text-info"></i> No live webinar classes created yet in this module. Go to <strong>Live Webinars</strong> to add one!
                                    </div>
                                  );
                                }

                                return (
                                  <div className="d-flex flex-column gap-3.5 mb-4">
                                    {allAvailableClasses.map((lc) => {
                                      const classMaterials = allMaterials.filter(m => m.live_class_id === lc.id);
                                      const classAssessments = allAssessments.filter(a => a.live_class_id === lc.id);
                                      const classCoding = allCoding.filter(c => c.live_class_id === lc.id);
                                      
                                      return (
                                        <div key={lc.id} className="border border-secondary border-opacity-15 rounded-3 bg-white p-3 shadow-xs">
                                          {/* Class Title Header */}
                                          <div className="d-flex justify-content-between align-items-center mb-2.5">
                                            <div className="d-flex align-items-center gap-2">
                                              <div className="bg-warning bg-opacity-10 text-warning-emphasis rounded-circle p-1.5 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                <i className="bi bi-camera-video-fill" style={{ fontSize: '0.75rem' }}></i>
                                              </div>
                                              <span className="fw-bold text-dark fs-6">{lc.title}</span>
                                              <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Webinar</span>
                                            </div>
                                          </div>
                                          
                                          {/* Children Assets List */}
                                          <div className="d-flex flex-column gap-2 ms-4 border-start ps-3 border-secondary border-opacity-20 mt-2">
                                            {classMaterials.length === 0 && classAssessments.length === 0 && classCoding.length === 0 && (
                                              <span className="text-muted small italic py-1">No assets linked to this class. Move assets here using the assigner below.</span>
                                            )}
                                            
                                            {/* Linked Materials */}
                                            {classMaterials.map(mat => (
                                              <div key={mat.id} className="d-flex align-items-center justify-content-between bg-light p-2 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.8rem' }}>
                                                <div className="d-flex align-items-center gap-2 text-truncate">
                                                  <i className="bi bi-file-earmark-arrow-down-fill text-info"></i>
                                                  <span className="text-dark fw-semibold text-truncate">{mat.title}</span>
                                                  <span className="text-muted text-xs font-monospace">Study Guide</span>
                                                </div>
                                                <div className="d-flex align-items-center gap-2">
                                                  <select 
                                                    className="form-select form-select-xs py-0.5 px-1.5" 
                                                    style={{ fontSize: '10px', width: '160px' }}
                                                    value={mat.live_class_id || lc.id}
                                                    onChange={(e) => handleReorganizeAsset('material', mat.id, e.target.value)}
                                                  >
                                                    <option value="">Unassigned</option>
                                                    {allAvailableClasses.map(c => (
                                                      <option key={c.id} value={c.id}>{c.title}</option>
                                                    ))}
                                                  </select>
                                                </div>
                                              </div>
                                            ))}

                                            {/* Linked Assessments */}
                                            {classAssessments.map(ass => (
                                              <div key={ass.id} className="d-flex align-items-center justify-content-between bg-light p-2 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.8rem' }}>
                                                <div className="d-flex align-items-center gap-2 text-truncate">
                                                  <i className="bi bi-clipboard-check-fill text-danger"></i>
                                                  <span className="text-dark fw-semibold text-truncate">{ass.title}</span>
                                                  <span className="text-muted text-xs font-monospace">Quiz MCQ</span>
                                                </div>
                                                <div className="d-flex align-items-center gap-2">
                                                  <select 
                                                    className="form-select form-select-xs py-0.5 px-1.5" 
                                                    style={{ fontSize: '10px', width: '160px' }}
                                                    value={ass.live_class_id || lc.id}
                                                    onChange={(e) => handleReorganizeAsset('assessment', ass.id, e.target.value)}
                                                  >
                                                    <option value="">Unassigned</option>
                                                    {allAvailableClasses.map(c => (
                                                      <option key={c.id} value={c.id}>{c.title}</option>
                                                    ))}
                                                  </select>
                                                </div>
                                              </div>
                                            ))}

                                            {/* Linked Coding Practices */}
                                            {classCoding.map(cp => (
                                              <div key={cp.id} className="d-flex align-items-center justify-content-between bg-light p-2 rounded-2 border border-secondary border-opacity-10" style={{ fontSize: '0.8rem' }}>
                                                <div className="d-flex align-items-center gap-2 text-truncate">
                                                  <i className="bi bi-code-slash text-dark"></i>
                                                  <span className="text-dark fw-semibold text-truncate">{cp.title}</span>
                                                  <span className="text-muted text-xs font-monospace">Coding Lab</span>
                                                </div>
                                                <div className="d-flex align-items-center gap-2">
                                                  <select 
                                                    className="form-select form-select-xs py-0.5 px-1.5" 
                                                    style={{ fontSize: '10px', width: '160px' }}
                                                    value={cp.live_class_id || lc.id}
                                                    onChange={(e) => handleReorganizeAsset('coding_practice', cp.id, e.target.value)}
                                                  >
                                                    <option value="">Unassigned</option>
                                                    {allAvailableClasses.map(c => (
                                                      <option key={c.id} value={c.id}>{c.title}</option>
                                                    ))}
                                                  </select>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              })()}

                            {/* Unassigned Assets Pool */}
                            {(() => {
                              const allAvailableClasses = [
                                ...(mod.live_classes || []),
                                ...(mod.sub_modules || []).flatMap(s => s.live_classes || [])
                              ];
                              const unassignedMaterials = [
                                ...(mod.materials || []),
                                ...(mod.sub_modules || []).flatMap(s => s.materials || [])
                              ].filter(m => !m.live_class_id);

                              const unassignedAssessments = [
                                ...(mod.assessments || []),
                                ...(mod.sub_modules || []).flatMap(s => s.assessments || [])
                              ].filter(a => !a.live_class_id);

                              const unassignedCoding = [
                                ...(mod.coding_practices || []),
                                ...(mod.sub_modules || []).flatMap(s => s.coding_practices || [])
                              ].filter(c => !c.live_class_id);
                              
                              if (unassignedMaterials.length === 0 && unassignedAssessments.length === 0 && unassignedCoding.length === 0) {
                                return null;
                              }

                              return (
                                <div className="border border-dashed border-secondary border-opacity-25 rounded-3 p-3 bg-white">
                                  <div className="d-flex align-items-center justify-content-between mb-2">
                                    <span className="fw-bold text-secondary text-uppercase font-monospace" style={{ fontSize: '10px' }}>
                                      📌 Unassigned Assets Pool (Assign to a Class)
                                    </span>
                                  </div>
                                  
                                  <div className="d-flex flex-column gap-2">
                                    {/* Unassigned Materials */}
                                    {unassignedMaterials.map(mat => (
                                      <div key={mat.id} className="d-flex align-items-center justify-content-between bg-white p-2 rounded-2 border" style={{ fontSize: '0.8rem' }}>
                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                          <i className="bi bi-file-earmark-arrow-down-fill text-info"></i>
                                          <span className="text-dark fw-semibold text-truncate">{mat.title}</span>
                                          <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Study Guide</span>
                                        </div>
                                        <div>
                                          <select 
                                            className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                            style={{ fontSize: '10px', width: '160px' }}
                                            value=""
                                            onChange={(e) => handleReorganizeAsset('material', mat.id, e.target.value)}
                                          >
                                            <option value="">Assign to Class...</option>
                                            {allAvailableClasses.map(c => (
                                              <option key={c.id} value={c.id}>{c.title}</option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>
                                    ))}

                                    {/* Unassigned Assessments */}
                                    {unassignedAssessments.map(ass => (
                                      <div key={ass.id} className="d-flex align-items-center justify-content-between bg-white p-2 rounded-2 border" style={{ fontSize: '0.8rem' }}>
                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                          <i className="bi bi-clipboard-check-fill text-danger"></i>
                                          <span className="text-dark fw-semibold text-truncate">{ass.title}</span>
                                          <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Quiz MCQ</span>
                                        </div>
                                        <div>
                                          <select 
                                            className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                            style={{ fontSize: '10px', width: '160px' }}
                                            value=""
                                            onChange={(e) => handleReorganizeAsset('assessment', ass.id, e.target.value)}
                                          >
                                            <option value="">Assign to Class...</option>
                                            {allAvailableClasses.map(c => (
                                              <option key={c.id} value={c.id}>{c.title}</option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>
                                    ))}

                                    {/* Unassigned Coding practices */}
                                    {unassignedCoding.map(cp => (
                                      <div key={cp.id} className="d-flex align-items-center justify-content-between bg-white p-2 rounded-2 border" style={{ fontSize: '0.8rem' }}>
                                        <div className="d-flex align-items-center gap-2 text-truncate">
                                          <i className="bi bi-code-slash text-dark"></i>
                                          <span className="text-dark fw-semibold text-truncate">{cp.title}</span>
                                          <span className="badge bg-secondary-subtle text-secondary py-0.5 px-1.5" style={{ fontSize: '9px' }}>Coding Lab</span>
                                        </div>
                                        <div>
                                          <select 
                                            className="form-select form-select-xs py-0.5 px-1.5 text-secondary fw-semibold border-secondary border-opacity-25" 
                                            style={{ fontSize: '10px', width: '160px' }}
                                            value=""
                                            onChange={(e) => handleReorganizeAsset('coding_practice', cp.id, e.target.value)}
                                          >
                                            <option value="">Assign to Class...</option>
                                            {allAvailableClasses.map(c => (
                                              <option key={c.id} value={c.id}>{c.title}</option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                               );
                             })()}
                           </div>
                         )}
                       </div>
                     )}
                   </div>
                 );
                })}
              </div>
            )}
          </div>
        </div>
      );
};

export default CourseWorkspace;
