import React from 'react';

const ReviewCard = ({ review }) => {
  return (
    <div className="review-card hover-card">
      <div className="d-flex align-items-center mb-4">
        <img src={review.avatar} alt={review.name} className="avatar me-3" />
        <div>
          <h6 className="mb-0 fw-bold">{review.name}</h6>
          <small className="text-muted">{review.role}</small>
        </div>
      </div>
      <div className="mb-3 text-warning">
        {[...Array(review.rating)].map((_, i) => (
          <i key={i} className="bi bi-star-fill me-1"></i>
        ))}
      </div>
      <p className="text-secondary fst-italic mb-0">"{review.comment}"</p>
    </div>
  );
};

export default ReviewCard;
