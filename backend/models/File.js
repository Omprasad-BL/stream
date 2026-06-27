const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contentType: { type: String, required: true }, // e.g., 'video/mp4'
  size: { type: Number, required: true },        // size in bytes
  data: { type: Buffer, required: true },  
 thumbnail: String,     // The actual binary data
  category: { type: String, enum: ['video', 'pdf', 'other'], required: true },
  uploadDate: { type: Date, default: Date.now }
});

module.exports = mongoose.model('File', FileSchema);


