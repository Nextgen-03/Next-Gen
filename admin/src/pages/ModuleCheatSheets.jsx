import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import { formatCheatSheetContent } from '../utils/cheatSheetFormatter';

const ModuleCheatSheets = () => {
  const { courseId, moduleId } = useParams();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Data State
  const [module, setModule] = useState(null);
  const [materials, setMaterials] = useState([]);

  // Form State
  const [title, setTitle] = useState('');
  const [type, setType] = useState('cheatsheet');
  const [content, setContent] = useState('');
  const [generateAssessment, setGenerateAssessment] = useState(true);
  
  // Editor State
  const [editorTab, setEditorTab] = useState('write'); // 'write' or 'preview'
  const [previewMaterial, setPreviewMaterial] = useState(null); // for showing a preview modal
  const [editingMaterialId, setEditingMaterialId] = useState(null);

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
        setMaterials(activeMod.materials || []);
      }
    } catch (err) {
      console.error(err);
      showMsg('Failed to load module materials data', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModuleData();
  }, [courseId, moduleId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      showMsg('Please write some content for the cheat sheet.', 'warning');
      return;
    }
    setLoading(true);

    try {
      if (editingMaterialId) {
        // Update mode
        await axios.put(`${API_URL}/api/materials/${editingMaterialId}`, {
          title,
          content
        }, getAuthHeaders());
        showMsg('Cheat Sheet updated successfully!');
        setEditingMaterialId(null);
      } else {
        // Create mode
        const formData = new FormData();
        formData.append('title', title);
        formData.append('type', type);
        formData.append('module_id', moduleId);
        formData.append('content', content);
        formData.append('generate_assessment', generateAssessment);

        await axios.post(`${API_URL}/api/courses/${courseId}/materials`, formData, {
          headers: {
            ...getAuthHeaders().headers,
            'Content-Type': 'multipart/form-data'
          }
        });
        showMsg('Cheat Sheet created successfully!');
      }
      setTitle('');
      setContent('');
      setEditorTab('write');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to save cheat sheet', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMaterial = async (id) => {
    if (!window.confirm('Delete this cheat sheet?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_URL}/api/materials/${id}`, getAuthHeaders());
      showMsg('Cheat sheet deleted successfully!');
      fetchModuleData();
    } catch (err) {
      console.error(err);
      showMsg('Failed to delete cheat sheet', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const insertFormat = (before, after = '') => {
    const textarea = document.getElementById('cheatSheetTextarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = before + selected + after;

    setContent(text.substring(0, start) + replacement + text.substring(end));
    
    // Restore selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 10);
  };

  const insertImage = () => {
    const url = prompt("Enter Image Link/URL (e.g. https://... or uploaded image link):");
    if (url && url.trim()) {
      const cleanUrl = url.trim();
      insertFormat(`\n<div class="my-3 text-center"><img src="${cleanUrl}" class="img-fluid rounded shadow-sm border" alt="Cheat Sheet Visual" style="max-height: 480px; object-fit: contain;" /></div>\n`);
    }
  };

  const insertLink = () => {
    const url = prompt("Enter Link URL (e.g. https://google.com):");
    if (url) {
      insertFormat(`<a href="${url}" target="_blank" rel="noreferrer">`, '</a>');
    }
  };

  if (!module) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading Module Cheat Sheets...</span>
        </div>
        <p className="mt-2 text-muted small">Loading Module Cheat Sheets...</p>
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
        <span className="badge bg-info text-info-emphasis rounded-pill mb-1.5 uppercase text-xs fw-semibold font-monospace tracking-wide">
          Module Resource & Cheat Sheets Manager
        </span>
        <h3 className="fw-bold mb-1 text-dark">{module.title}</h3>
        <p className="text-muted small mb-0">Create study guides, cheat sheets, and resource references using our rich text editor. Direct links to external images can be added and displayed.</p>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show mb-4`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ text: '', type: '' })}></button>
        </div>
      )}

      <div className="d-flex flex-column gap-4">
        {/* TOP: Add Material Form (Full Width) */}
        <div className="card shadow-sm rounded-4 bg-white border-0" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
          <div className="card-header bg-transparent border-bottom py-3 px-4">
            <h6 className="fw-bold mb-0 text-dark">
              {editingMaterialId ? 'Edit Cheat Sheet Guide' : 'Create Cheat Sheet Guide'}
            </h6>
          </div>
          <div className="card-body p-4">
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold text-secondary">Cheat Sheet Title</label>
                <input 
                  type="text" 
                  className="form-control form-control-sm"
                  placeholder="e.g. Python Functions Cheat Sheet"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {!editingMaterialId && (
                <div className="form-check form-switch mb-3">
                  <input 
                    className="form-check-input" 
                    type="checkbox" 
                    role="switch" 
                    id="autoGenAssessmentSwitch" 
                    checked={generateAssessment}
                    onChange={(e) => setGenerateAssessment(e.target.checked)}
                  />
                  <label className="form-check-label small fw-semibold text-secondary" htmlFor="autoGenAssessmentSwitch">
                    Auto-create and generate AI Assessment Quiz for this module from this Cheat Sheet
                  </label>
                </div>
              )}

              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label className="form-label small fw-semibold text-secondary mb-0">Cheat Sheet Content (HTML/Word Format)</label>
                  <div className="btn-group btn-group-xs">
                    <button 
                      type="button" 
                      className={`btn btn-xs py-1 px-2.5 ${editorTab === 'write' ? 'btn-dark' : 'btn-outline-dark'}`}
                      style={{ fontSize: '11px' }}
                      onClick={() => setEditorTab('write')}
                    >
                      Write
                    </button>
                    <button 
                      type="button" 
                      className={`btn btn-xs py-1 px-2.5 ${editorTab === 'preview' ? 'btn-dark' : 'btn-outline-dark'}`}
                      style={{ fontSize: '11px' }}
                      onClick={() => setEditorTab('preview')}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {editorTab === 'write' ? (
                  <div>
                    {/* Editor Toolbar */}
                    <div className="border border-bottom-0 rounded-top bg-light p-2 d-flex flex-wrap gap-1.5 align-items-center">
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<strong>', '</strong>')} title="Bold">
                        <i className="bi bi-type-bold"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<em>', '</em>')} title="Italic">
                        <i className="bi bi-type-italic"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<h3>', '</h3>')} title="Heading">
                        <i className="bi bi-type-h3"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<p>', '</p>')} title="Paragraph">
                        <i className="bi bi-paragraph"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<ul>\n  <li>', '</li>\n</ul>')} title="Bullet List">
                        <i className="bi bi-list-ul"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={() => insertFormat('<pre><code>', '</code></pre>')} title="Code Block">
                        <i className="bi bi-code-slash"></i>
                      </button>
                      <div className="border-start mx-1" style={{ height: '18px' }}></div>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={insertImage} title="Insert Image Link">
                        <i className="bi bi-image"></i>
                      </button>
                      <button type="button" className="btn btn-sm btn-light border-0 py-1 px-2" onClick={insertLink} title="Insert Link">
                        <i className="bi bi-link-45deg"></i>
                      </button>
                    </div>
                    <textarea 
                      id="cheatSheetTextarea"
                      className="form-control rounded-bottom" 
                      rows="22" 
                      style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, fontSize: '15px', fontFamily: 'monospace' }}
                      placeholder="Write study guide summary here... Use formatting buttons above to structure lists, code blocks, bold text, headings, or add image URLs."
                      required
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                    />
                  </div>
                ) : (
                  <div 
                    className="border rounded p-3 bg-light overflow-auto" 
                    style={{ height: '493px', fontSize: '15px', lineHeight: '1.6' }}
                  >
                    {content ? (
                      <div dangerouslySetInnerHTML={{ __html: formatCheatSheetContent(content) }} />
                    ) : (
                      <span className="text-muted italic">Nothing to preview yet.</span>
                    )}
                  </div>
                )}
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className={`btn ${editingMaterialId ? 'btn-warning' : 'btn-info'} btn-sm py-2 fw-bold text-white shadow-sm flex-grow-1`} disabled={loading}>
                  {editingMaterialId ? 'Update Cheat Sheet Notes' : 'Create Cheat Sheet Notes'}
                </button>
                {editingMaterialId && (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-secondary py-2 px-3 fw-bold"
                    onClick={() => {
                      setEditingMaterialId(null);
                      setTitle('');
                      setContent('');
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* BOTTOM: Resource List (Full Width) */}
        <div className="card shadow-sm rounded-4 bg-white border-0" style={{ boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)' }}>
          <div className="card-header bg-transparent border-bottom py-3 px-4">
            <h6 className="fw-bold mb-0 text-dark">Active Cheat Sheets ({materials.length})</h6>
          </div>
          <div className="card-body p-4">
            {materials.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                <i className="bi bi-file-earmark-arrow-down-fill display-6 d-block mb-3 text-secondary"></i>
                No cheat sheets created yet.
              </div>
            ) : (
              <ul className="list-group list-group-flush">
                {materials.map(mat => (
                  <li key={mat.id} className="list-group-item d-flex justify-content-between align-items-center py-3 px-0 border-light bg-transparent">
                    <div className="d-flex align-items-center gap-3 text-truncate">
                      <div className="bg-light text-info rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
                        <i className="bi bi-file-earmark-text-fill fs-5"></i>
                      </div>
                      <div className="text-truncate">
                        <h6 className="mb-0.5 fw-bold text-dark text-truncate" style={{ fontSize: '0.84rem' }}>{mat.title}</h6>
                        <small className="text-muted d-block">
                          <span className="badge bg-light text-info-emphasis border me-2">Rich Text</span>
                          <button 
                            className="btn btn-link p-0 text-decoration-none text-primary fw-bold" 
                            style={{ fontSize: '11px' }}
                            onClick={() => setPreviewMaterial(mat)}
                          >
                            <i className="bi bi-eye me-1"></i>Preview
                          </button>
                          <span className="text-muted mx-2">|</span>
                          <button 
                            className="btn btn-link p-0 text-decoration-none text-warning fw-bold" 
                            style={{ fontSize: '11px' }}
                            onClick={() => {
                              setEditingMaterialId(mat.id);
                              setTitle(mat.title);
                              setContent(mat.content || '');
                              setEditorTab('write');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            <i className="bi bi-pencil-square me-1"></i>Edit
                          </button>
                        </small>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline-danger border-0" 
                      onClick={() => handleDeleteMaterial(mat.id)}
                    >
                      <i className="bi bi-trash3"></i>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {previewMaterial && (
        <div className="modal d-block animate fade show" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow rounded-4">
              <div className="modal-header border-bottom py-3 px-4">
                <h5 className="modal-title fw-bold text-dark">
                  <i className="bi bi-file-earmark-text text-info me-2"></i>
                  {previewMaterial.title}
                </h5>
                <button type="button" className="btn-close" onClick={() => setPreviewMaterial(null)}></button>
              </div>
              <div className="modal-body p-4 overflow-auto" style={{ maxHeight: '500px' }}>
                <div 
                  className="cheat-sheet-preview-body"
                  style={{ fontSize: '16px', lineHeight: '1.7', color: '#2d3748' }}
                  dangerouslySetInnerHTML={{ __html: formatCheatSheetContent(previewMaterial.content || '<p class="text-muted italic">No content available.</p>') }}
                />
              </div>
              <div className="modal-footer border-top py-2.5 px-4 d-flex justify-content-end">
                <button type="button" className="btn btn-sm btn-secondary fw-semibold px-4" onClick={() => setPreviewMaterial(null)}>
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleCheatSheets;
