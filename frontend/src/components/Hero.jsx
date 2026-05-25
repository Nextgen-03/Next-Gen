import React from 'react';
import { Link } from 'react-router-dom';

const Hero = () => {
  return (
    <section className="hero-section bg-white">
      <div className="container">
        <div className="row align-items-center g-5">
          <div className="col-lg-6 order-2 order-lg-1">
            <div className="badge bg-primary bg-opacity-10 text-primary mb-3 badge-modern fs-6">
              <i className="bi bi-stars me-2"></i>
              #1 Platform for AI Learning
            </div>
            <h1 className="display-4 fw-bold mb-4 lh-sm">
              Master the Future of <br />
              <span className="text-gradient">Artificial Intelligence</span>
            </h1>
            <p className="lead text-secondary mb-5 fs-5">
              Learn machine learning, deep learning, and data science from industry experts. 
              Build real-world projects and accelerate your career in AI.
            </p>
            <div className="d-flex flex-column flex-sm-row gap-3">
              <Link to="/courses" className="btn btn-primary btn-modern btn-lg px-4">
                Start Learning <i className="bi bi-arrow-right ms-2"></i>
              </Link>
              <a href="#featured" className="btn btn-outline-primary btn-modern btn-lg px-4 bg-white">
                Explore Courses
              </a>
            </div>
            
            <div className="d-flex align-items-center gap-4 mt-5 pt-3 border-top">
              <div className="d-flex -space-x-4">
                {[44, 32, 68, 12].map((num, i) => (
                  <img 
                    key={i}
                    src={`https://randomuser.me/api/portraits/${i % 2 === 0 ? 'women' : 'men'}/${num}.jpg`}
                    alt="User"
                    className="avatar border border-2 border-white rounded-circle shadow-sm"
                    style={{ marginLeft: i > 0 ? '-15px' : '0' }}
                  />
                ))}
              </div>
              <div>
                <div className="fw-bold fs-5">10,000+</div>
                <div className="text-muted small">Happy Students</div>
              </div>
            </div>
          </div>
          
          <div className="col-lg-6 order-1 order-lg-2">
            <div className="position-relative">
              <div className="position-absolute top-0 end-0 bg-warning rounded-circle opacity-50 blur-3xl" style={{width: '300px', height: '300px', filter: 'blur(50px)', transform: 'translate(20%, -20%)'}}></div>
              <div className="position-absolute bottom-0 start-0 bg-primary rounded-circle opacity-50 blur-3xl" style={{width: '300px', height: '300px', filter: 'blur(50px)', transform: 'translate(-20%, 20%)'}}></div>
              
              <img 
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80" 
                alt="Students learning" 
                className="img-fluid rounded-4 shadow-lg position-relative z-1 hover-card"
              />
              
              <div className="position-absolute top-50 start-0 translate-middle-y ms-n4 z-2 d-none d-lg-block">
                <div className="bg-white p-3 rounded-4 shadow-lg d-flex align-items-center gap-3 hover-card">
                  <div className="bg-success bg-opacity-10 text-success rounded-circle p-2 icon-circle">
                    <i className="bi bi-graph-up-arrow"></i>
                  </div>
                  <div>
                    <div className="fw-bold">Career Growth</div>
                    <div className="text-muted small">98% Success Rate</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
