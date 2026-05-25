import React from 'react';

const Dashboard = () => {
  return (
    <div>
      <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-3 pb-2 mb-4 border-bottom">
        <h1 className="h2 fw-bold">Dashboard</h1>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div className="card h-100 bg-primary text-white">
            <div className="card-body">
              <h5 className="card-title"><i className="bi bi-people me-2"></i>Total Students</h5>
              <h2 className="mb-0 fw-bold">1,245</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 bg-success text-white">
            <div className="card-body">
              <h5 className="card-title"><i className="bi bi-journal-check me-2"></i>Active Courses</h5>
              <h2 className="mb-0 fw-bold">48</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 bg-warning text-dark">
            <div className="card-body">
              <h5 className="card-title"><i className="bi bi-file-earmark-play me-2"></i>Total Videos</h5>
              <h2 className="mb-0 fw-bold">356</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 bg-info text-white">
            <div className="card-body">
              <h5 className="card-title"><i className="bi bi-file-earmark-pdf me-2"></i>Documents</h5>
              <h2 className="mb-0 fw-bold">128</h2>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h5 className="card-title mb-4">Recent Courses Overview</h5>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>Course Name</th>
                  <th>Category</th>
                  <th>Students</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Machine Learning A-Z</td>
                  <td>AI & Data Science</td>
                  <td>450</td>
                  <td><span className="badge bg-success">Published</span></td>
                  <td><button className="btn btn-sm btn-outline-primary">Edit</button></td>
                </tr>
                <tr>
                  <td>Deep Learning Specialization</td>
                  <td>Neural Networks</td>
                  <td>320</td>
                  <td><span className="badge bg-success">Published</span></td>
                  <td><button className="btn btn-sm btn-outline-primary">Edit</button></td>
                </tr>
                <tr>
                  <td>Data Science Bootcamp</td>
                  <td>Analytics</td>
                  <td>210</td>
                  <td><span className="badge bg-warning text-dark">Draft</span></td>
                  <td><button className="btn btn-sm btn-outline-primary">Edit</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
