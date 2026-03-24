const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
  full_name: String,
  email: String,
  phone: String,
  linkedin: String,

  skills: [String],

 experience: [
  {
    duration: String,
    role: String,
    company: String,
    description: [String]
  }
],

  education: [String],

  fileName: String,
  fileType: String,
  fileData: Buffer
});

module.exports = mongoose.model("Resume", resumeSchema);