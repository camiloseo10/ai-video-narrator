import React, { useRef, useState, useCallback, useEffect } from 'react';
import { RECORD_RESOLUTIONS } from '../constants';

interface HeroProps {
  onVideoReady: (blob: Blob) => void;
}

type RecordingMode = 'camera-only' | 'screen-only' | 'screen-and-camera';
type CameraShape = 'circle' | 'rounded' | 'square';
type CursorHighlight = 'none' | 'yellow' | 'blue' | 'red';

const Hero: React.FC<HeroProps> = ({ onVideoReady }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [recordingMode, setRecordingMode] = useState<RecordingMode>('screen-and-camera');
  const [cameraShape, setCameraShape] = useState<CameraShape>('circle');
  const [cursorHighlight, setCursorHighlight] = useState<CursorHighlight>('yellow');
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicrophone, setSelectedMicrophone] = useState<string>('');
  const [selectedResolution, setSelectedResolution] = useState<string>(RECORD_RESOLUTIONS[0].id);

  const streamsRef = useRef<MediaStream[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const mousePosRef = useRef({ x: -100, y: -100 });
  const videoElementsRef = useRef<(HTMLVideoElement | null)[]>([]);
  const [fps, setFps] = useState(0);
  const fpsDataRef = useRef<{ last: number; count: number }>({ last: performance.now(), count: 0 });
  
  useEffect(() => {
    const getMics = async () => {
        if (isOptionsOpen) {
            try {
                // Request permission early to populate the list
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach(track => track.stop()); 

                const devices = await navigator.mediaDevices.enumerateDevices();
                const audioInputDevices = devices.filter(device => device.kind === 'audioinput');
                setMicrophones(audioInputDevices);
                if (audioInputDevices.length > 0 && !selectedMicrophone) {
                    setSelectedMicrophone(audioInputDevices[0].deviceId);
                }
            } catch (err) {
                console.error("Error enumerating devices:", err);
                setPermissionError('Could not get microphone list. Please grant permission and try again.');
                setIsOptionsOpen(false);
            }
        }
    };
    getMics();
  }, [isOptionsOpen, selectedMicrophone]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onVideoReady(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    // We use clientX/Y relative to the window for drawing on canvas
    mousePosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const cleanupStreams = useCallback(() => {
    streamsRef.current.forEach(stream => stream.getTracks().forEach(track => track.stop()));
    streamsRef.current = [];
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
    }
    videoElementsRef.current.forEach(video => video?.remove());
    videoElementsRef.current = [];
    window.removeEventListener('mousemove', handleMouseMove);
    setFps(0);
  }, [handleMouseMove]);
  
  const startRecording = useCallback(async () => {
    setPermissionError(null);
    setIsOptionsOpen(false);
    
    try {
        let finalStream: MediaStream;
        const audioConstraints = selectedMicrophone ? { audio: { deviceId: { exact: selectedMicrophone } } } : { audio: true };

        if (recordingMode === 'camera-only') {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, ...audioConstraints });
            streamsRef.current.push(stream);
            finalStream = stream;
        } else { // screen-only or screen-and-camera
            window.addEventListener('mousemove', handleMouseMove);
            
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: "never" } as any,
                audio: false,
            });
            streamsRef.current.push(screenStream);
            
            const micStream = await navigator.mediaDevices.getUserMedia(audioConstraints);
            streamsRef.current.push(micStream);

            const cameraStream = recordingMode === 'screen-and-camera'
                ? await navigator.mediaDevices.getUserMedia({ video: true })
                : null;
            if (cameraStream) streamsRef.current.push(cameraStream);

            {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) throw new Error('Could not get canvas context');

                const res = RECORD_RESOLUTIONS.find(r => r.id === selectedResolution) || RECORD_RESOLUTIONS[0];
                canvas.width = res.width;
                canvas.height = res.height;

            const setupVideoElement = (stream: MediaStream) => {
                const video = document.createElement('video');
                video.srcObject = stream;
                video.muted = true;
                (video as any).playsInline = true;
                video.autoplay = true;
                // Keep the video in the viewport but invisible to prevent browser throttling
                video.style.position = 'fixed';
                video.style.top = '0px';
                video.style.left = '0px';
                video.style.width = '1px';
                video.style.height = '1px';
                video.style.opacity = '0';
                video.style.pointerEvents = 'none'; // Prevent it from capturing mouse events
                document.body.appendChild(video);
                videoElementsRef.current.push(video);
                return video;
            };

            const screenVideo = setupVideoElement(screenStream);
            const cameraVideo = cameraStream ? setupVideoElement(cameraStream) : null;
            
                const draw = () => {
                    if (!ctx) return;
                    // Draw screen as the base layer. readyState is a good safety check.
                if (screenVideo.readyState >= 2) {
                    const sw = screenVideo.videoWidth || canvas.width;
                    const sh = screenVideo.videoHeight || canvas.height;
                    const s = Math.max(canvas.width / sw, canvas.height / sh);
                    const dw = sw * s;
                    const dh = sh * s;
                    const dx = (canvas.width - dw) / 2;
                    const dy = (canvas.height - dh) / 2;
                    ctx.drawImage(screenVideo, dx, dy, dw, dh);
                }

                if (cursorHighlight !== 'none') {
                    const canvasX = (mousePosRef.current.x / window.innerWidth) * canvas.width;
                    const canvasY = (mousePosRef.current.y / window.innerHeight) * canvas.height;
                    
                    switch(cursorHighlight) {
                        case 'yellow': ctx.fillStyle = 'rgba(255, 255, 0, 0.4)'; break;
                        case 'blue': ctx.fillStyle = 'rgba(0, 0, 255, 0.4)'; break;
                        case 'red': ctx.fillStyle = 'rgba(255, 0, 0, 0.4)'; break;
                    }
                    ctx.beginPath();
                    ctx.arc(canvasX, canvasY, 20, 0, Math.PI * 2);
                    ctx.fill();
                }

                if (recordingMode === 'screen-and-camera' && cameraVideo && cameraVideo.readyState >= 2) {
                    const cameraWidth = canvas.width * 0.2;
                    const cameraHeight = cameraWidth * (cameraVideo.videoHeight / cameraVideo.videoWidth);
                    const cameraX = canvas.width - cameraWidth - 20;
                    const cameraY = canvas.height - cameraHeight - 20;

                    ctx.save();
                    ctx.beginPath();
                    if (cameraShape === 'circle') {
                        ctx.arc(cameraX + cameraWidth / 2, cameraY + cameraHeight / 2, Math.min(cameraWidth, cameraHeight) / 2, 0, Math.PI * 2);
                    } else if (cameraShape === 'rounded') {
                        const radius = 20;
                        ctx.moveTo(cameraX + radius, cameraY);
                        ctx.lineTo(cameraX + cameraWidth - radius, cameraY);
                        ctx.quadraticCurveTo(cameraX + cameraWidth, cameraY, cameraX + cameraWidth, cameraY + radius);
                        ctx.lineTo(cameraX + cameraWidth, cameraY + cameraHeight - radius);
                        ctx.quadraticCurveTo(cameraX + cameraWidth, cameraY + cameraHeight, cameraX + cameraWidth - radius, cameraY + cameraHeight);
                        ctx.lineTo(cameraX + radius, cameraY + cameraHeight);
                        ctx.quadraticCurveTo(cameraX, cameraY + cameraHeight, cameraX, cameraY + cameraHeight - radius);
                        ctx.lineTo(cameraX, cameraY + radius);
                        ctx.quadraticCurveTo(cameraX, cameraY, cameraX + radius, cameraY);
                    } else {
                        ctx.rect(cameraX, cameraY, cameraWidth, cameraHeight);
                    }
                    ctx.closePath();
                    ctx.clip();
                        ctx.drawImage(cameraVideo, cameraX, cameraY, cameraWidth, cameraHeight);
                        ctx.restore();
                    }
                const now = performance.now();
                fpsDataRef.current.count += 1;
                if (now - fpsDataRef.current.last >= 1000) {
                    setFps(fpsDataRef.current.count);
                    fpsDataRef.current.count = 0;
                    fpsDataRef.current.last = now;
                }
                
                    // Re-schedule the next frame draw, synchronized with the screen video element.
                    // This is the robust way to capture frames.
                    if (streamsRef.current.length > 0) { // Only continue if we are still recording
                      if ('requestVideoFrameCallback' in screenVideo) {
                          (screenVideo as any).requestVideoFrameCallback(draw);
                      } else {
                          animationFrameRef.current = requestAnimationFrame(draw);
                      }
                    }
                };

            const videoReadyPromises: Promise<void>[] = [];
            const waitForPlaying = (video: HTMLVideoElement) => {
                return new Promise<void>(resolve => {
                    const done = () => resolve();
                    video.onplaying = done;
                    video.oncanplay = done;
                    video.play().catch(e => {
                      console.error("Video play failed, this can happen.", e);
                      done();
                    });
                });
            };

                videoReadyPromises.push(waitForPlaying(screenVideo));
                if(cameraVideo) {
                    videoReadyPromises.push(waitForPlaying(cameraVideo));
                }
                
                await Promise.all(videoReadyPromises);
                fpsDataRef.current = { last: performance.now(), count: 0 };

                // Start the reliable draw loop.
                if ('requestVideoFrameCallback' in screenVideo) {
                    (screenVideo as any).requestVideoFrameCallback(draw);
                } else {
                    animationFrameRef.current = requestAnimationFrame(draw);
                }
                
                const canvasStream = canvas.captureStream(30);
                const canvasTracks = canvasStream.getVideoTracks();
                finalStream = new MediaStream([
                    ...(canvasTracks.length ? canvasTracks : screenStream.getVideoTracks()),
                    ...micStream.getAudioTracks(),
                ]);
            }
        }
      
        setIsRecording(true);
        recordedChunksRef.current = [];
        const recorder = new MediaRecorder(finalStream, { mimeType: 'video/webm;codecs=vp8,opus' });
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                recordedChunksRef.current.push(event.data);
            }
        };
                recorder.onstop = () => {
                    const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
                    onVideoReady(blob);
                    cleanupStreams();
                };
        recorder.start();

    } catch (err) {
      console.error("Error starting recording:", err);
      cleanupStreams();
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          setPermissionError('Recording permission was denied. Please allow camera and microphone access in your browser settings and try again.');
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
          setPermissionError('No camera or microphone found. Please ensure your devices are connected and enabled.');
      } else {
          setPermissionError('Could not start recording. This can happen if permissions are denied or no device is found.');
      }
    }
  }, [onVideoReady, recordingMode, cameraShape, selectedMicrophone, cleanupStreams, handleMouseMove, cursorHighlight, selectedResolution]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
    }
  }, []);
  
  const ModeButton: React.FC<{ mode: RecordingMode; label: string; icon: string }> = ({ mode, label, icon }) => (
      <button onClick={() => setRecordingMode(mode)} className={`flex-1 p-3 text-sm rounded-lg border-2 transition-colors ${recordingMode === mode ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-300 hover:bg-gray-100'}`}>
          <span className="text-2xl">{icon}</span>
          <span className="block mt-1 font-semibold">{label}</span>
      </button>
  );

  const ShapeButton: React.FC<{ shape: CameraShape; label: string }> = ({ shape, label }) => (
      <button onClick={() => setCameraShape(shape)} className={`flex-1 p-2 text-xs rounded-md border-2 transition-colors ${cameraShape === shape ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-300 hover:bg-gray-100'}`}>
          <div className={`w-8 h-8 mx-auto border-2 ${cameraShape === shape ? 'border-white' : 'border-gray-500'} bg-gray-300 ${shape === 'circle' ? 'rounded-full' : shape === 'rounded' ? 'rounded-lg' : 'rounded-sm'}`}></div>
          <span className="block mt-1 font-semibold">{label}</span>
      </button>
  );

  const HighlightButton: React.FC<{ color: CursorHighlight; displayColor: string; }> = ({ color, displayColor }) => (
    <button onClick={() => setCursorHighlight(color)} className={`flex-1 p-2 rounded-md border-2 transition-colors text-center ${cursorHighlight === color ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-300 hover:bg-gray-100'}`}>
      {color === 'none' ? <span className="font-bold text-lg">✕</span> : <div className={`w-6 h-6 mx-auto rounded-full ${displayColor}`}></div> }
      <span className="block text-xs mt-1 font-semibold capitalize">{color === 'none' ? 'None' : color}</span>
    </button>
  );

  return (
    <section className="py-20 md:py-32 text-center">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-white px-4 py-1 rounded-full text-sm font-medium border shadow-sm">
          NarrateAI - Flawless Narration
        </div>
        <h1 className="mt-6 text-4xl md:text-6xl font-extrabold tracking-tight">
          Create Perfect Video Tutorials in{' '}
          <span className="relative inline-block">
            <span className="absolute inset-0 bg-blue-500 rounded-lg transform -skew-y-2 z-0"></span>
            <span className="relative z-10 text-white px-2">minutes with AI</span>
          </span>
        </h1>
        <p className="mt-8 text-lg text-gray-600 max-w-2xl mx-auto">
          Record your screen, camera, or both with customizable layouts and cursor effects.
        </p>
        <div className="mt-10 flex flex-col justify-center items-center gap-4">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="video/*" />
             <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                <button onClick={handleUploadClick} className="w-full sm:w-auto flex-1 bg-white text-brand-dark px-6 py-3 rounded-full font-semibold border-2 border-gray-200 hover:border-gray-400 transition-colors shadow-sm">
                    Upload Video
                </button>
                <button onClick={isRecording ? stopRecording : () => setIsOptionsOpen(!isOptionsOpen)} className={`w-full sm:w-auto flex-1 text-white px-6 py-3 rounded-full font-semibold transition-colors shadow-lg ${isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-dark hover:bg-gray-800'}`}>
                    {isRecording ? 'Stop Recording' : 'Record Video →'}
                </button>
             </div>
             {isOptionsOpen && !isRecording && (
                <div className="mt-4 p-4 border rounded-xl bg-white shadow-lg w-full max-w-md text-left transition-all duration-300 ease-in-out">
                    <p className="font-bold text-gray-700 mb-3">Recording Options</p>
                    <div className="flex gap-2 mb-4">
                        <ModeButton mode="screen-and-camera" label="Screen & Cam" icon="👨‍💻" />
                        <ModeButton mode="screen-only" label="Screen Only" icon="🖥️" />
                        <ModeButton mode="camera-only" label="Camera Only" icon="📷" />
                    </div>

                    <div className="mb-4">
                        <label htmlFor="mic-select" className="block text-sm font-semibold text-gray-600 mb-2">Microphone</label>
                        <select id="mic-select" value={selectedMicrophone} onChange={(e) => setSelectedMicrophone(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 transition bg-white text-brand-dark" disabled={microphones.length === 0}>
                            {microphones.length > 0 ? ( microphones.map(mic => ( <option key={mic.deviceId} value={mic.deviceId}>{mic.label}</option> )) ) : ( <option>Loading microphones...</option> )}
                        </select>
                    </div>

                    {recordingMode !== 'camera-only' && (
                       <div className="mb-4">
                           <p className="text-sm font-semibold text-gray-600 mb-2">Cursor Focus</p>
                            <div className="flex gap-2">
                                <HighlightButton color="none" displayColor="" />
                                <HighlightButton color="yellow" displayColor="bg-yellow-400/70" />
                                <HighlightButton color="blue" displayColor="bg-blue-500/70" />
                                <HighlightButton color="red" displayColor="bg-red-500/70" />
                           </div>
                           <p className="text-xs text-gray-500 mt-2">Highlights your cursor for better visibility. Changing the cursor arrow itself is not supported by browsers.</p>
                       </div>
                    )}

                    {recordingMode !== 'camera-only' && (
                       <div className="mb-4">
                           <label htmlFor="resolution-select" className="block text-sm font-semibold text-gray-600 mb-2">Output Resolution</label>
                           <select id="resolution-select" value={selectedResolution} onChange={(e) => setSelectedResolution(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 transition bg-white text-brand-dark">
                             {RECORD_RESOLUTIONS.map(r => (
                               <option key={r.id} value={r.id}>{r.name}</option>
                             ))}
                           </select>
                       </div>
                    )}
                    
                    {recordingMode === 'screen-and-camera' && (
                        <div className="mb-4">
                           <p className="text-sm font-semibold text-gray-600 mb-2">Camera Shape</p>
                           <div className="flex gap-2">
                               <ShapeButton shape="circle" label="Circle"/>
                               <ShapeButton shape="rounded" label="Rounded"/>
                               <ShapeButton shape="square" label="Square"/>
                           </div>
                        </div>
                    )}

                    <button onClick={startRecording} className="w-full text-white px-6 py-3 rounded-full font-semibold transition-colors shadow-lg bg-red-500 hover:bg-red-600">
                        Start Recording
                    </button>
                </div>
             )}
        </div>
        {permissionError && (
          <div className="mt-6 p-4 bg-red-100 text-red-800 border border-red-200 rounded-lg max-w-2xl mx-auto text-left">
            <p className="font-bold">Recording Error</p>
            <p className="text-sm">{permissionError}</p>
          </div>
        )}
      </div>
      {isRecording && recordingMode !== 'camera-only' && (
        <div className="fixed bottom-6 right-6 bg-black/80 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-3">
          <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
          <span className="text-sm font-semibold">Screen capture active</span>
          <span className="text-xs text-white/80">FPS: {fps}</span>
        </div>
      )}
    </section>
  );
};

export default Hero;
