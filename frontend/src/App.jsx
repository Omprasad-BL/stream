
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import VideoPlayer from './components/VideoPlayer';

const API_BASE = "http://localhost:5000/api";

const App = () => {
  const [files, setFiles] = useState([]);
  const [activeMedia, setActiveMedia] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadFiles('video');
  }, []);

  const loadFiles = async (type) => {
    const res = await axios.get(`${API_BASE}/files/${type}`);
    setFiles(res.data);
  };

  const handleFileSelection = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);

    let thumbnailBase64 = "";

    if (file.type.startsWith('video/')) {
      thumbnailBase64 = await generateVideoThumb(file);
    } else {
      thumbnailBase64 = "https://via.placeholder.com/150?text=PDF";
    }

    const formData = new FormData();
    formData.append('myFile', file);
    formData.append('thumbnail', thumbnailBase64);

    try {
      await axios.post(`${API_BASE}/upload`, formData);
      loadFiles(file.type.startsWith('video/') ? 'video' : 'pdf');
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const generateVideoThumb = (file) => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.src = URL.createObjectURL(file);
      video.muted = true;
      video.play();

      video.onloadeddata = () => {
        video.currentTime = 1;
      };

      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        canvas.getContext('2d').drawImage(video, 0, 0, 320, 180);
        const data = canvas.toDataURL('image/jpeg', 0.6);
        URL.revokeObjectURL(video.src);
        resolve(data);
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {/* NAV */}
      <header className="flex justify-between items-center p-5 border-b border-gray-800">
        <div className="text-red-500 font-bold text-xl">MEDIA VAULT</div>

        <div className="flex items-center gap-5">
          <button onClick={() => loadFiles('video')} className="hover:text-red-400">Videos</button>
          <button onClick={() => loadFiles('pdf')} className="hover:text-red-400">PDFs</button>

          <label className="bg-white text-black px-4 py-2 rounded-full cursor-pointer font-semibold">
            {uploading ? "Uploading..." : "+ Upload"}
            <input type="file" hidden onChange={handleFileSelection} />
          </label>
        </div>
      </header>

      {/* GRID */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6 p-6">
        {files.map((f) => (
          <div key={f._id} onClick={() => setActiveMedia(f)} className="cursor-pointer group">
            <div className="aspect-video rounded-xl overflow-hidden bg-gray-800">
              <img src={f.thumbnail} alt="thumb" className="w-full h-full object-cover group-hover:scale-105 transition" />
            </div>

            <div className="flex gap-3 mt-2">
              <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center">
                {f.name[0]}
              </div>

              <div>
                <p className="text-sm font-semibold">{f.name}</p>
                <p className="text-xs text-gray-400">Fetched Metadata</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* PLAYER OVERLAY */}
      {activeMedia && (
        <div className="fixed inset-0 bg-black z-[9999] flex items-center justify-center p-4">
          <div className="w-full max-w-5xl">

            <button
              onClick={() => setActiveMedia(null)}
              className="mb-3 text-blue-400 hover:text-blue-300"
            >
              ← Back
            </button>

            <div className="w-full aspect-video bg-black rounded-xl overflow-hidden">
              {activeMedia.category === 'video' ? (
                <VideoPlayer
                  src={`${API_BASE}/view/${activeMedia._id}`}
                  title={activeMedia.name}
                />
              ) : (
                <iframe
                  src={`${API_BASE}/view/${activeMedia._id}`}
                  className="w-full h-full border-none"
                />
              )}
            </div>

            <h2 className="mt-3 text-lg font-semibold">{activeMedia.name}</h2>
            <p className="text-gray-400 text-sm">Streaming from backend</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;