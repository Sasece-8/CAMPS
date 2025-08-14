const mongoose = require('mongoose');

const leaveApplicationSchema = new mongoose.Schema({
  studentName: String,
  rollNo: String,
  roomNo: String,
  purpose: String,
  departureDateTime: String,
  arrivalDateTime: String,
  noOfDays: Number,
  surityName: String,
  surityContact: String,
  studentSignature: String,
  document: String,

  // Add these for approval flow
  submissionStatus: { type: String, default: 'approved' },
  hostelAttendantStatus: { type: String, default: 'pending' },
  adminHodStatus: { type: String, default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('LeaveApplication', leaveApplicationSchema);
