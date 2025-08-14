const mongoose = require('mongoose');

const academicLeaveSchema = new mongoose.Schema({
  date: String,
  studentName: {
    type: String,
    required: true
  },
  branchSemester: {
    type: String,
    required: true
  },
  rollNo: {
    type: String,
    required: true
  },
  daysRequested: {
    type: Number,
    required: true,
    min: 1
  },
  leaveFrom: String,
  leaveTo: String,
  reason: {
    type: String,
    required: true
  },
  signature: {
    type: String,
    required: true
  },
  approval: {
    type: String,
    enum: ['approved', 'notApproved'],
    default: null
  },
  submittedAt: {
    type: String,
    default: new Date(Date.now()).toString()
  },

  submissionStatus: { type: String, default: 'approved' },
  adminHodStatus: { type: String, default: 'pending' }
});

module.exports = mongoose.model('AcademicLeave', academicLeaveSchema);




