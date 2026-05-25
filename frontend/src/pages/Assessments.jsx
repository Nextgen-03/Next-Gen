import React from 'react';
import { assessments } from '../data/dummyData';

const Assessments = () => {
  return (
    <div className="container py-5 mt-4">
      <div className="d-flex justify-content-between align-items-center mb-5">
        <div>
          <h1 className="display-5 fw-bold mb-2">My Assessments</h1>
          <p className="lead text-secondary mb-0">Track your progress and test your knowledge.</p>
        </div>
        <div className="d-none d-md-block">
          <div className="bg-white px-4 py-3 rounded-4 shadow-sm border d-flex align-items-center gap-3">
            <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-2">
              <i className="bi bi-trophy fs-4"></i>
            </div>
            <div>
              <div className="text-muted small fw-semibold">Global Rank</div>
              <div className="fw-bold fs-5">#1,452</div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {assessments.map(assessment => (
          <div className="col-lg-6" key={assessment.id}>
            <div className="card dashboard-card hover-card h-100">
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-start mb-4">
                  <div className="d-flex gap-3">
                    <div className="bg-primary rounded-circle p-3 d-flex align-items-center justify-content-center" style={{width: '60px', height: '60px', color: 'var(--primary-contrast)'}}>
                      <i className={`bi ${assessment.icon} fs-3`}></i>
                    </div>
                    <div>
                      <h4 className="fw-bold mb-1">{assessment.title}</h4>
                      <span className={`badge rounded-pill border ${
                        assessment.difficulty === 'Beginner' 
                          ? 'bg-light text-dark border-secondary border-opacity-25' 
                          : assessment.difficulty === 'Intermediate' 
                          ? 'bg-primary text-dark border-primary' 
                          : 'bg-dark text-white border-secondary'
                      }`}>
                        {assessment.difficulty}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="row g-3 mb-4">
                  <div className="col-6">
                    <div className="bg-light rounded-3 p-3 text-center">
                      <div className="text-muted small mb-1"><i className="bi bi-list-ol me-1"></i> Questions</div>
                      <div className="fw-bold">{assessment.questions}</div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-light rounded-3 p-3 text-center">
                      <div className="text-muted small mb-1"><i className="bi bi-stopwatch me-1"></i> Duration</div>
                      <div className="fw-bold">{assessment.duration}</div>
                    </div>
                  </div>
                </div>
                
                <button className="btn btn-outline-dark btn-modern w-100 fw-semibold">
                  Start Test <i className="bi bi-arrow-right-circle ms-2"></i>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Assessments;
