import React from 'react';

const CourseCard = ({ course }) => {
  return (
    <div className="card h-100 hover-card">
      <div className="card-img-top-wrapper position-relative">
        <img src={course.image} className="card-img-top" alt={course.title} style={{height: '200px', objectFit: 'cover'}} />
        <div className="position-absolute top-0 end-0 m-3">
          <span className={`badge bg-${course.color} badge-modern shadow`}>
            {course.status}
          </span>
        </div>
      </div>
      
      <div className="card-body d-flex flex-column p-4">
        <div className="d-flex align-items-center mb-3">
          <div className={`bg-${course.color} bg-opacity-10 text-${course.color} rounded-circle p-2 me-3`}>
            <i className={`bi ${course.icon} fs-5`}></i>
          </div>
          <span className="text-secondary fw-semibold small text-uppercase tracking-wider">
            {course.category}
          </span>
        </div>
        
        <h5 className="card-title fw-bold mb-3">{course.title}</h5>
        
        <div className="row g-3 mb-4 text-muted small">
          <div className="col-6 d-flex align-items-center gap-2">
            <i className="bi bi-clock-history"></i> {course.hours} Hours
          </div>
          <div className="col-6 d-flex align-items-center gap-2">
            <i className="bi bi-journal-code"></i> {course.projects} Projects
          </div>
        </div>
        
        <div className="mt-auto">
          <div className="d-flex justify-content-between align-items-center mb-2 small">
            <span className="fw-semibold">Progress</span>
            <span className="text-primary fw-bold">{course.progress}%</span>
          </div>
          <div className="progress mb-4 bg-secondary bg-opacity-25">
            <div 
              className={`progress-bar bg-${course.color}`} 
              role="progressbar" 
              style={{ width: `${course.progress}%` }} 
              aria-valuenow={course.progress} 
              aria-valuemin="0" 
              aria-valuemax="100"
            ></div>
          </div>
          
          <button className={`btn btn-outline-${course.color} btn-modern w-100`}>
            {course.progress > 0 ? 'Continue Learning' : 'Start Learning'} 
            <i className="bi bi-arrow-right ms-2"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
