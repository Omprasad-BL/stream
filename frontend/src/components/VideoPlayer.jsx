import React, { useRef, useState, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw
} from "lucide-react";

const formatTime = (time) => {
  if (!time && time !== 0) return "0:00";
  const m = Math.floor(time / 60);
  const s = Math.floor(time % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
};

const AdvancedVideoPlayer = ({ src, poster }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  const [overlayType, setOverlayType] = useState(null); // play, pause, left, right

  let lastTap = useRef(0);
  let hideTimeout = useRef(null);

// check device type
  const [isMobile, setIsMobile] = useState(false);

useEffect(() => {
  const check = () => setIsMobile(window.innerWidth < 768);
  check();
  window.addEventListener("resize", check);
  return () => window.removeEventListener("resize", check);
}, []);

  // AUTO PLAY ON LOAD (YouTube behavior)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  }, [src]);

  const resetControlsTimer = () => {
    setShowControls(true);
    clearTimeout(hideTimeout.current);
    hideTimeout.current = setTimeout(() => {
      setShowControls(false);
    }, 2000);
  };

  useEffect(() => {
    resetControlsTimer();
  }, []);

  const showOverlay = (type) => {
    setOverlayType(type);
    setTimeout(() => setOverlayType(null), 700);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
      showOverlay("play");
    } else {
      video.pause();
      setIsPlaying(false);
      showOverlay("pause");
    }
  };

  const handleTap = (e) => {
    const now = Date.now();
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;

    if (now - lastTap.current < 300) {
      const video = videoRef.current;

      if (x < rect.width / 2) {
        video.currentTime -= 5;
        showOverlay("left");
      } else {
        video.currentTime += 5;
        showOverlay("right");
      }

      // AUTO PLAY AFTER SEEK (YouTube behavior)
      video.play();
      setIsPlaying(true);
    } else {
      togglePlay();
    }

    resetControlsTimer();
    lastTap.current = now;
  };

  const handleProgress = () => {
    const video = videoRef.current;
    setProgress((video.currentTime / video.duration) * 100 || 0);
    setCurrentTime(video.currentTime);
  };

  const handleLoaded = () => {
    setDuration(videoRef.current.duration);
  };

  const handleSeek = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    video.currentTime = (e.target.value / 100) * video.duration;
  };

  const handleVolume = (e) => {
    e.stopPropagation();
    const v = e.target.value;
    videoRef.current.volume = v;
    setVolume(v);
    setMuted(v == 0);
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    videoRef.current.muted = !muted;
    setMuted(!muted);
  };

  const toggleFullScreen = (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullScreen(true);
    } else {
      document.exitFullscreen();
      setIsFullScreen(false);
    }
  };

  const changeSpeed = (speed, e) => {
    e.stopPropagation();
    videoRef.current.playbackRate = speed;
    setPlaybackRate(speed);
    setShowSettings(false);
  };

  const toggleSettings = (e) => {
    e.stopPropagation();
    setShowSettings(!showSettings);
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      }
      if (e.code === "ArrowRight") {
        videoRef.current.currentTime += 5;
        showOverlay("right");
      }
      if (e.code === "ArrowLeft") {
        videoRef.current.currentTime -= 5;
        showOverlay("left");
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-5xl mx-auto bg-black rounded-xl overflow-hidden "
      onMouseMove={resetControlsTimer}
      onClick={handleTap}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        onTimeUpdate={handleProgress}
        onLoadedMetadata={handleLoaded}
        className="w-full h-full object-contain"
      />

      {/* OVERLAY ICONS */}
      {overlayType === "play" || overlayType === "pause" ? (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className="bg-black/40 p-6 rounded-full text-white">
            {overlayType === "play" ? <Play size={isMobile ? 32 : 50} /> : <Pause size={isMobile ? 32 : 50} />}
          </div>
        </div>
      ) : null}

      {overlayType === "left" && (
        <div className="absolute  top-1/2 -translate-y-1/2 z-50 pointer-events-none left-[30%] md:left-[20%]
">
          <div className="bg-black/40 p-4 rounded-full text-white">
            <RotateCcw  size={isMobile ? 32 : 50}/>
          </div>
        </div>
      )}

      {overlayType === "right" && (
        <div className="absolute top-1/2 -translate-y-1/2 z-50 pointer-events-none right-[30%] md:right-[20%]">
          <div className="bg-black/40 p-4 rounded-full text-white">
            <RotateCw  size={isMobile ? 32 : 50} />
          </div>
        </div>
      )}

      {/* CONTROLS */}
      {showControls && (
        <div
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 md:p-3 z-50"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="range"
            min="0"
            max="100"
            value={progress}
            onChange={handleSeek}
            className="w-full accent-red-500 cursor-pointer"
          />

          <div className="flex justify-between items-center mt-2 text-white text-sm">
            <div className="flex items-center gap-3">
              <button onClick={(e) => { e.stopPropagation(); togglePlay(); }}>
                {isPlaying ? <Pause/> : <Play />}
              </button>

              <button onClick={toggleMute}>
                {muted || volume === 0 ? <VolumeX className="w-14 md:w-20" /> : <Volume2 />}
              </button>

              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={handleVolume}
                className="w-20"
              />

              <span className="text-xs md:text-sm">{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>

            <div className="flex items-center gap-4">
              <button onClick={(e)=>e.stopPropagation()}>CC</button>

              <div className="relative">
                <button onClick={toggleSettings}>
                  <Settings />
                </button>
                {showSettings && (
                  <div
                    className="absolute bottom-10 right-0 bg-gray-800 rounded-lg p-2 text-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {[0.5, 1, 1.25, 1.5, 2].map((s) => (
                      <p
                        key={s}
                        onClick={(e) => changeSpeed(s, e)}
                        className="cursor-pointer hover:text-red-400"
                      >
                        {s}x
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={toggleFullScreen}>
                {isFullScreen ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedVideoPlayer;
