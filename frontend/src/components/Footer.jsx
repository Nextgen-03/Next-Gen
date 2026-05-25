import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-dark text-light pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center" style={{width: '32px', height: '32px', color: 'var(--primary-contrast)'}}>
                <i className="bi bi-robot"></i>
              </div>
              <span className="fs-5 fw-bold">NextGen AI</span>
            </div>
            <p className="text-secondary mb-4">
              Empowering the next generation of innovators with world-class AI and Machine Learning education.
            </p>
            <div className="d-flex gap-3">
              <a href="#" className="btn btn-outline-light btn-sm rounded-circle" style={{width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <i className="bi bi-twitter-x"></i>
              </a>
              <a href="#" className="btn btn-outline-light btn-sm rounded-circle" style={{width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <i className="bi bi-linkedin"></i>
              </a>
              <a href="#" className="btn btn-outline-light btn-sm rounded-circle" style={{width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <i className="bi bi-github"></i>
              </a>
              <a href="#" className="btn btn-outline-light btn-sm rounded-circle" style={{width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <i className="bi bi-youtube"></i>
              </a>
            </div>
          </div>
          
          <div className="col-lg-2 col-md-6">
            <h5 className="mb-3 fw-bold">Platform</h5>
            <ul className="list-unstyled d-flex flex-column gap-2">
              <li><Link to="/courses" className="text-secondary text-decoration-none hover-white">Browse Courses</Link></li>
              <li><Link to="/assessments" className="text-secondary text-decoration-none hover-white">Assessments</Link></li>
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Learning Paths</a></li>
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Certificates</a></li>
            </ul>
          </div>
          
          <div className="col-lg-2 col-md-6">
            <h5 className="mb-3 fw-bold">Community</h5>
            <ul className="list-unstyled d-flex flex-column gap-2">
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Students</a></li>
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Mentors</a></li>
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Events</a></li>
              <li><a href="#" className="text-secondary text-decoration-none hover-white">Blog</a></li>
            </ul>
          </div>
          
          <div className="col-lg-4 col-md-6">
            <h5 className="mb-3 fw-bold">Subscribe to Newsletter</h5>
            <p className="text-secondary small mb-3">Get the latest news on AI trends and new courses.</p>
            <div className="input-group mb-3">
              <input type="email" className="form-control bg-dark border-secondary text-light shadow-none" placeholder="Email address" />
              <button className="btn btn-primary" type="button">Subscribe</button>
            </div>
          </div>
        </div>
        
        <hr className="border-secondary mt-5 mb-4" />
        
        <div className="row align-items-center">
          <div className="col-md-6 text-center text-md-start">
            <p className="text-secondary small mb-0">
              &copy; {new Date().getFullYear()} NextGen AI Learning Platform. All rights reserved.
            </p>
          </div>
          <div className="col-md-6 text-center text-md-end mt-3 mt-md-0">
            <div className="d-flex gap-3 justify-content-center justify-content-md-end small">
              <a href="#" className="text-secondary text-decoration-none">Privacy Policy</a>
              <a href="#" className="text-secondary text-decoration-none">Terms of Service</a>
              <a href="#" className="text-secondary text-decoration-none">Cookie Settings</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
