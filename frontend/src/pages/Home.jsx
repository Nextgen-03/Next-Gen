import React, { useState, useEffect } from 'react';
import { reviews } from '../data/dummyData';

const Home = () => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleAuthChange = () => {
      try {
        const storedUser = localStorage.getItem('user');
        setUser(storedUser ? JSON.parse(storedUser) : null);
      } catch {
        setUser(null);
      }
    };
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  return (
    <div>
      {/* Full-width Welcoming Section */}
      <div className="welcome-banner py-5 mb-4">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-md-8 text-center text-md-start">
              <h1 className="display-5 fw-bold mb-2">Welcome Back, {user ? user.name : 'NextGenian'}! 👋</h1>
              <p className="lead text-secondary mb-0">
                Ready to level up your GenAI skills today? Let's pick up where you left off.
              </p>
              <hr className="my-4 border-secondary opacity-25" style={{ maxWidth: '400px' }} />
              <div className="d-flex align-items-center gap-2 justify-content-center justify-content-md-start text-primary fw-bold">
                <i className="bi bi-clock-history"></i>
                <span>Next up: Building Your First AI Agent (2 hours remaining)</span>
              </div>
            </div>
            
            <div className="col-md-4 d-flex justify-content-center">
              {/* Waving Animated Character SVG */}
              <svg width="150" height="150" viewBox="0 0 120 120">
                {/* Background soft circle */}
                <circle cx="60" cy="60" r="50" fill="var(--primary-color)" fillOpacity="0.15" />
                
                {/* Face/Head */}
                <circle cx="60" cy="50" r="23" fill="#fce0d6" stroke="#212529" strokeWidth="2.5" />
                
                {/* Hair */}
                <path d="M37 42 C35 30, 85 30, 83 42 C78 28, 42 28, 37 42 Z" fill="#212529" stroke="#212529" strokeWidth="2" />
                <path d="M37 42 Q30 32, 45 32 Q60 26, 75 32 Q90 32, 83 42" fill="#212529" stroke="#212529" strokeWidth="2" />
                
                {/* Glasses */}
                <circle cx="50" cy="48" r="8" fill="none" stroke="#212529" strokeWidth="2" />
                <circle cx="70" cy="48" r="8" fill="none" stroke="#212529" strokeWidth="2" />
                <line x1="58" y1="48" x2="62" y2="48" stroke="#212529" strokeWidth="2" />
                <line x1="42" y1="48" x2="35" y2="46" stroke="#212529" strokeWidth="2" />
                <line x1="78" y1="48" x2="85" y2="46" stroke="#212529" strokeWidth="2" />
                
                {/* Eyes */}
                <circle cx="50" cy="48" r="2" fill="#212529" />
                <circle cx="70" cy="48" r="2" fill="#212529" />
                
                {/* Smile */}
                <path d="M55 59 Q60 64, 65 59" fill="none" stroke="#212529" strokeWidth="2" strokeLinecap="round" />
                
                {/* Torso */}
                <path d="M30 100 C30 83, 90 83, 90 100 Z" fill="#212529" stroke="#212529" strokeWidth="2.5" />
                <path d="M48 83 L48 88 L72 88 L72 83 Z" fill="#fce0d6" />
                <path d="M48 83 C52 87, 68 87, 72 83" fill="none" stroke="#212529" strokeWidth="2" />

                {/* Animated Waving Arm */}
                <g className="waving-arm">
                  {/* Arm Sleeve */}
                  <path d="M22 83 C20 75, 30 73, 33 80 Z" fill="#212529" />
                  {/* Forearm */}
                  <path d="M23 80 L14 55 C13 53, 20 50, 22 55 L29 77 Z" fill="#fce0d6" stroke="#212529" strokeWidth="2" />
                  {/* Hand */}
                  <path d="M14 55 C9 53, 6 44, 11 41 C15 39, 20 46, 21 51 Z" fill="#fce0d6" stroke="#212529" strokeWidth="2" />
                  {/* Fingers */}
                  <path d="M9 44 C7 39, 11 36, 14 40" fill="none" stroke="#212529" strokeWidth="1.5" />
                  <path d="M12 43 C11 37, 15 35, 17 39" fill="none" stroke="#212529" strokeWidth="1.5" />
                  <path d="M14 44 C14 39, 18 37, 19 42" fill="none" stroke="#212529" strokeWidth="1.5" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Container for main content */}
      <div className="container py-4 mb-5 pb-5">
        
        {/* 3 Main Courses Section */}
        <div className="mb-5">
          <h2 className="fw-bold mb-4">Your Learning Tracks</h2>
          <div className="row g-4">
            {/* Gen AI Card */}
            <div className="col-lg-4 col-md-6">
              <div className="card hover-card h-100 border-primary border-2 shadow-sm" style={{ background: 'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.08) 0%, var(--bg-card) 100%)' }}>
                <div className="card-body p-4">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div className="bg-primary rounded p-3 d-flex align-items-center justify-content-center" style={{ color: 'var(--primary-contrast)' }}>
                      <i className="bi bi-robot fs-3"></i>
                    </div>
                    <div>
                      <span className="badge bg-primary mb-1">Active Track</span>
                      <h5 className="fw-bold mb-0">Gen AI Developer</h5>
                    </div>
                  </div>
                  <p className="text-secondary small">Master LLMs, Prompt Engineering, and build AI agents from scratch.</p>
                  <div className="progress mt-4" style={{ height: '8px' }}>
                    <div className="progress-bar bg-primary rounded-pill" style={{ width: '45%' }}></div>
                  </div>
                  <div className="d-flex justify-content-between mt-2 small fw-bold">
                    <span>Progress</span>
                    <span className="text-primary">45%</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Fullstack Card */}
            <div className="col-lg-4 col-md-6">
              <div className="card hover-card h-100 border-0 shadow-sm bg-white">
                <div className="card-body p-4">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div className="bg-dark text-white rounded p-3 d-flex align-items-center justify-content-center">
                      <i className="bi bi-code-slash fs-3"></i>
                    </div>
                    <div>
                      <h5 className="fw-bold mb-0">Fullstack Web Dev</h5>
                    </div>
                  </div>
                  <p className="text-secondary small">Learn MERN stack and build production-ready web applications.</p>
                  <button className="btn btn-outline-dark btn-sm mt-3 w-100 fw-bold">Explore Track</button>
                </div>
              </div>
            </div>

            {/* Digital Marketing Card */}
            <div className="col-lg-4 col-md-6">
              <div className="card hover-card h-100 border-0 shadow-sm bg-white">
                <div className="card-body p-4">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div className="bg-primary rounded p-3 d-flex align-items-center justify-content-center" style={{ color: 'var(--primary-contrast)' }}>
                      <i className="bi bi-megaphone fs-3"></i>
                    </div>
                    <div>
                      <h5 className="fw-bold mb-0">Digital Marketing</h5>
                    </div>
                  </div>
                  <p className="text-secondary small">Master SEO, SEM, and modern growth marketing strategies.</p>
                  <button className="btn btn-outline-dark btn-sm mt-3 w-100 fw-bold">Explore Track</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Student Reviews Carousel Section */}
        <div className="mb-5 mt-5">
          <h2 className="fw-bold mb-4 text-center">What Our Students Say</h2>
          
          <div id="reviewsCarousel" className="carousel slide py-4" data-bs-ride="carousel">
            <div className="carousel-inner">
              {reviews.map((review, index) => (
                <div className={`carousel-item ${index === 0 ? 'active' : ''}`} key={review.id}>
                  <div className="card border-0 shadow-sm mx-auto p-4" style={{ maxWidth: '600px', borderRadius: '15px' }}>
                    <div className="card-body text-center">
                      <img 
                        src={review.avatar} 
                        alt={review.name} 
                        className="rounded-circle mb-3 border border-2 border-primary" 
                        style={{ width: '80px', height: '80px', objectFit: 'cover' }} 
                      />
                      <h5 className="fw-bold mb-1">{review.name}</h5>
                      <p className="text-primary small mb-3">{review.role}</p>
                      <div className="mb-3 text-warning">
                        {[...Array(review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star-fill me-1"></i>
                        ))}
                        {[...Array(5 - review.rating)].map((_, i) => (
                          <i key={i} className="bi bi-star me-1"></i>
                        ))}
                      </div>
                      <p className="text-secondary fst-italic fs-5 mb-0">"{review.comment}"</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Carousel Controls */}
            <button className="carousel-control-prev" type="button" data-bs-target="#reviewsCarousel" data-bs-slide="prev">
              <span className="carousel-control-prev-icon bg-dark rounded-circle p-2" aria-hidden="true" style={{ width: '40px', height: '40px' }}></span>
              <span className="visually-hidden">Previous</span>
            </button>
            <button className="carousel-control-next" type="button" data-bs-target="#reviewsCarousel" data-bs-slide="next">
              <span className="carousel-control-next-icon bg-dark rounded-circle p-2" aria-hidden="true" style={{ width: '40px', height: '40px' }}></span>
              <span className="visually-hidden">Next</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Home;
