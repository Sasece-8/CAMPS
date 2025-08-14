const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  rollNo: String,
  email: {
    type: String,
    unique: true
  },
  googleId: String
});

module.exports = mongoose.model('Student', studentSchema);
