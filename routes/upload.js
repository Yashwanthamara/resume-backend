const express = require("express");
const router = express.Router();
const multer = require("multer");
const Resume = require("../models/Resume");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

// Storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});

const upload = multer({ storage });

// ================================
// 🔥 UPDATED ROUTE
// ================================
router.post("/upload", upload.single("resume"), async (req, res) => {
  try {
    const filePath = req.file.path;

    // Prepare form-data
    const formData = new FormData();
    formData.append("file", fs.createReadStream(filePath));

    // Call LIVE Python parser
    const response = await axios.post(
      "https://resume-parser-9yra.onrender.com/parse",
      formData,
      {
        headers: formData.getHeaders(),
      }
    );

    const parsedData = response.data;

    // Fallback name
    if (!parsedData.full_name) {
      parsedData.full_name = parsedData.email
        ? parsedData.email.split("@")[0]
        : "Unknown";
    }

    // Save file buffer
    const fileBuffer = fs.readFileSync(filePath);

    const resume = new Resume({
      ...parsedData,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      fileData: fileBuffer
    });

    await resume.save();

    // Delete temp file
    fs.unlinkSync(filePath);

    res.json({ data: resume });

  } catch (error) {
    console.error("UPLOAD ERROR:", error.message);
    res.status(500).json({ error: "Parsing failed" });
  }
});

module.exports = router;