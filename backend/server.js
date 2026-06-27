require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const File = require('./models/File');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
// 1. Multer Setup: Store file in memory as a Buffer
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB Limit
}) ;

// 2. Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.error("Connection Error:", err));



/** * POST: Upload File + Thumbnail
 */
app.post('/api/upload', upload.single('myFile'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send('No file uploaded.');

    // 1. Capture the thumbnail string sent from the frontend body
    const { thumbnail } = req.body; 
    const { mimetype, originalname, buffer, size } = req.file;
    
    let category = 'other';
    if (mimetype.startsWith('video/')) category = 'video';
    else if (mimetype === 'application/pdf') category = 'pdf';
    
    // IF IT'S A PDF, GENERATE REAL IMAGE ON BACKEND
    if (mimetype === 'application/pdf') {
      const outputImages = await pdf2img.convert(buffer, { width: 300, height: 400 });
      // Take the first page and convert to Base64 string
      thumbnail = `data:image/png;base64,${outputImages[0].toString('base64')}`;
    }

    // 2. Add 'thumbnail' to the new document
    const newFile = new File({
      name: originalname,
      contentType: mimetype,
      size: size,
      data: buffer, 
      thumbnail: thumbnail, // <--- This maps the string to the DB field
      category: category
    });

    await newFile.save();
    res.status(201).json({ message: "File saved successfully", category });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Updated GET List - Now we pull the thumbnail metadata but NOT the 5MB data
app.get('/api/files/:type', async (req, res) => {
  try {
    // Select name, category, and thumbnail. EXCLUDE the heavy 'data' buffer.
    const files = await File.find({ category: req.params.type }).select('name category thumbnail');
    res.json(files);
  } catch (error) {
    res.status(500).send(error.message);
  }
});


// server.js - Updated View/Stream Endpoint
app.get('/api/view/:id', async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).send('Not found');

    const fileSize = file.data.length;
    const range = req.headers.range;

    if (range && file.category === 'video') {
      // Logic for "Partial Content" (YouTube style seeking)
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      
      const fileChunk = file.data.slice(start, end + 1);
      
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': file.contentType,
      });
      res.end(fileChunk);
    } else {
      // Standard full delivery for PDFs
      res.set({
        'Content-Type': file.contentType,
        'Content-Length': fileSize,
        'Accept-Ranges': 'bytes'
      });
      res.send(file.data);
    }
  } catch (err) {
    res.status(500).send(err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));