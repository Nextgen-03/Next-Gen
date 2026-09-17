import React from 'react';
import AttendanceTracker from '../components/AttendanceTracker';

const Attendance = () => {
  return (
    <div className="container-fluid px-md-4 py-4 mb-5 pb-5">
      <div className="row justify-content-center">
        <div className="col-12">
          <AttendanceTracker />
        </div>
      </div>
    </div>
  );
};

export default Attendance;
