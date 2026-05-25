import React from 'react';

const StatsCard = ({ stat }) => {
  return (
    <div className="card dashboard-card hover-card h-100">
      <div className="card-body p-4 d-flex align-items-center gap-4">
        <div className={`bg-${stat.color} bg-opacity-10 text-${stat.color} icon-circle-lg rounded-circle d-flex align-items-center justify-content-center`}>
          <i className={`bi ${stat.icon}`}></i>
        </div>
        <div>
          <h3 className="fw-bold mb-1">{stat.value}</h3>
          <div className="text-muted fw-semibold">{stat.title}</div>
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
