const express = require("express");
const router = express.Router();
const multer = require("multer");
const Resume = require("../models/Resume");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  }
});

const upload = multer({ storage });

router.post("/upload", upload.single("resume"), async (req, res) => {
  try {
    const filePath = path.resolve(req.file.path);

    exec(`python ../resume_parser/main.py "${filePath}"`, async (error, stdout) => {

      if (error) {
        return res.status(500).json({ error: "Python error" });
      }

      let parsedData;

      try {
        const match = stdout.match(/\{[\s\S]*\}/);
        parsedData = JSON.parse(match[0]);
      } catch (err) {
        console.log("RAW OUTPUT:", stdout);
        return res.status(500).json({ error: "Invalid JSON" });
      }

      if (!parsedData.full_name) {
        parsedData.full_name = parsedData.email
          ? parsedData.email.split("@")[0]
          : "Unknown";
      }

      const fileBuffer = fs.readFileSync(filePath);

      const resume = new Resume({
        ...parsedData,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileType: req.file.mimetype,
        fileData: fileBuffer
      });

      await resume.save();

      res.json({ data: resume });

    });

  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;