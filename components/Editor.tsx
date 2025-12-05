import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { transcribeVideo, optimizeTranscript, generateSpeech, translateTranscript } from '../services/geminiService';
import { NEURAL_VOICES, SUPPORTED_LANGUAGES } from '../constants';

interface EditorProps {
  videoBlob: Blob;
  videoUrl: string;
  onReset: () => void;
}

function base64ToArrayBuffer(b64: string) {
  const binaryString = atob(b64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes.buffer;
}

function decodePcmInt16ToBuffer(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): AudioBuffer {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = Math.floor(dataInt16.length / numChannels);
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let ch = 0; ch < numChannels; ch++) {
    const channelData = buffer.getChannelData(ch);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + ch] / 32768.0;
    }
  }
  return buffer;
}


const Editor: React.FC<EditorProps> = ({ videoBlob, videoUrl, onReset }) => {
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [optimizedTranscript, setOptimizedTranscript] = useState('');
  const [translatedTranscript, setTranslatedTranscript] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState(SUPPORTED_LANGUAGES[0].id);
  const [selectedVoice, setSelectedVoice] = useState(NEURAL_VOICES.find(v => v.lang === SUPPORTED_LANGUAGES[0].id)?.id || NEURAL_VOICES[0].id);
  
  const [isTranscribing, setIsTranscribing] = useState(true);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [transcriptionNotice, setTranscriptionNotice] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    const processVideo = async () => {
        if (!videoBlob) return;
        if (videoDuration === null) return;
        setIsTranscribing(true);
        setError(null);
        setTranscriptionNotice(null);
        try {
            const LONG_THRESHOLD = 300;
            const LIMIT_SECONDS = 120;
            const shouldLimit = videoDuration > LONG_THRESHOLD;
            const transcript = await transcribeVideo(videoBlob, shouldLimit ? LIMIT_SECONDS : undefined);
            setOriginalTranscript(transcript);
            if (shouldLimit) {
              setTranscriptionNotice(`Transcription limited to the first ${Math.round(LIMIT_SECONDS/60)} minutes due to video length.`);
            }
        } catch (err: any) {
            setError(err.message || 'Failed to transcribe video.');
            setOriginalTranscript('Could not transcribe the video. You can manually paste your script here to proceed.');
        } finally {
            setIsTranscribing(false);
        }
    };
    processVideo();
  }, [videoBlob, videoDuration]);

  useEffect(() => {
    const availableVoices = NEURAL_VOICES.filter(v => v.lang === selectedLanguage);
    if (availableVoices.length > 0) {
      if (!availableVoices.some(v => v.id === selectedVoice)) {
        setSelectedVoice(availableVoices[0].id);
      }
    }
    setTranslatedTranscript('');
  }, [selectedLanguage, selectedVoice]);

  const handleVideoMetadata = () => {
    if (videoRef.current) {
        setVideoDuration(videoRef.current.duration);
    }
  };

  const handleOptimize = useCallback(async () => {
    if (!originalTranscript) return;
    setIsOptimizing(true);
    setError(null);
    try {
      const result = await optimizeTranscript(originalTranscript);
      setOptimizedTranscript(result);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsOptimizing(false);
    }
  }, [originalTranscript]);
  
  const handleTranslate = useCallback(async () => {
    if (!optimizedTranscript) return;
    setIsTranslating(true);
    setError(null);
    try {
        const result = await translateTranscript(optimizedTranscript, selectedLanguage);
        setTranslatedTranscript(result);
    } catch (err: any) {
        setError(err.message || 'An unknown error occurred during translation.');
    } finally {
        setIsTranslating(false);
    }
  }, [optimizedTranscript, selectedLanguage]);

  const handleGenerateVideo = useCallback(async () => {
    const scriptToGenerate = translatedTranscript || optimizedTranscript;
    if (!scriptToGenerate || !videoRef.current) return;
    const videoElement = videoRef.current;

    setIsGeneratingVideo(true);
    setError(null);
    if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    setGeneratedVideoUrl(null);
    
    try {
        const base64Audio = await generateSpeech(scriptToGenerate, selectedVoice, videoDuration);
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        let audioBuffer: AudioBuffer;
        try {
          const arrayBuffer = base64ToArrayBuffer(base64Audio);
          audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        } catch (e) {
          const bytes = new Uint8Array(base64ToArrayBuffer(base64Audio));
          audioBuffer = decodePcmInt16ToBuffer(bytes, audioContext, 24000, 1);
        }
        
        const audioDestination = audioContext.createMediaStreamDestination();
        const audioSource = audioContext.createBufferSource();
        audioSource.buffer = audioBuffer;
        audioSource.connect(audioDestination);
        const newAudioTrack = audioDestination.stream.getAudioTracks()[0];

        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth;
        canvas.height = videoElement.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');
        
        const canvasStream = canvas.captureStream(30);
        const canvasVideoTrack = canvasStream.getVideoTracks()[0];
        
        const combinedStream = new MediaStream([canvasVideoTrack, newAudioTrack]);
        const recorder = new MediaRecorder(combinedStream, {
            mimeType: 'video/webm; codecs=vp9,opus',
            videoBitsPerSecond: 3000000,
        });
        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) chunks.push(event.data);
        };

        const drawFrame = () => {
            if (videoElement.paused || videoElement.ended || !ctx) {
                return;
            }
            ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
            
            // Use the more reliable requestVideoFrameCallback if available.
            if ('requestVideoFrameCallback' in videoElement) {
                (videoElement as any).requestVideoFrameCallback(drawFrame);
            } else {
                animationFrameId.current = requestAnimationFrame(drawFrame);
            }
        };

        recorder.onstop = () => {
            if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            const finalVideoBlob = new Blob(chunks, { type: 'video/webm' });
            const url = URL.createObjectURL(finalVideoBlob);
            setGeneratedVideoUrl(url);
            
            if(audioContext.state !== 'closed') {
                audioSource.stop();
                audioContext.close();
            }
            videoElement.onended = null;
            videoElement.onpause = null;
            videoElement.pause();
            videoElement.currentTime = 0;
            videoElement.muted = false;
            setIsGeneratingVideo(false);
        };

        const stopRecordingAndCleanup = () => {
            if (recorder.state === 'recording') recorder.stop();
        };

        videoElement.onended = stopRecordingAndCleanup;
        videoElement.onpause = stopRecordingAndCleanup;

        recorder.start();
        videoElement.currentTime = 0;
        videoElement.muted = true;
        await videoElement.play();
        audioSource.start(0);

        // Start the rendering loop
        if ('requestVideoFrameCallback' in videoElement) {
            (videoElement as any).requestVideoFrameCallback(drawFrame);
        } else {
            animationFrameId.current = requestAnimationFrame(drawFrame);
        }

    } catch (err: any) {
        setError(err.message || 'An unknown error occurred during video generation.');
        setIsGeneratingVideo(false);
    }
  }, [optimizedTranscript, translatedTranscript, selectedVoice, videoDuration, generatedVideoUrl]);


  const scriptForSpeech = useMemo(() => translatedTranscript || optimizedTranscript, [translatedTranscript, optimizedTranscript]);
  const availableVoices = useMemo(() => NEURAL_VOICES.filter(v => v.lang === selectedLanguage), [selectedLanguage]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <button onClick={onReset} className="mb-4 text-blue-600 hover:underline">
        &larr; Start over
      </button>
      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-bold mb-4">Your Video</h2>
          <video 
            ref={videoRef}
            src={videoUrl} 
            controls 
            className="w-full rounded-lg shadow-lg aspect-video bg-black"
            onLoadedMetadata={handleVideoMetadata}
            crossOrigin="anonymous"
          ></video>
        </div>
        <div className="space-y-6">
          <div>
            <label htmlFor="original" className="block text-xl font-bold mb-2">
              1. Original Script
            </label>
            <textarea
              id="original"
              rows={5}
              value={originalTranscript}
              onChange={(e) => setOriginalTranscript(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition disabled:bg-gray-100 disabled:cursor-wait bg-white text-brand-dark"
              placeholder={isTranscribing ? "Transcribing audio from video..." : "Your script will appear here."}
              disabled={isTranscribing}
            />
            {transcriptionNotice && (
              <p className="mt-2 text-xs text-gray-500">{transcriptionNotice}</p>
            )}
          </div>
          <button
            onClick={handleOptimize}
            disabled={isTranscribing || isOptimizing || !originalTranscript}
            className="w-full py-3 px-4 rounded-full font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-600 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isOptimizing || isTranscribing ? (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : null}
            {isTranscribing ? 'Transcribing...' : isOptimizing ? 'Optimizing...' : '✨ Optimize with AI'}
          </button>
          <div>
            <label htmlFor="optimized" className="block text-xl font-bold mb-2">
              2. AI-Optimized Script
            </label>
            <textarea
              id="optimized"
              rows={5}
              value={optimizedTranscript}
              onChange={(e) => setOptimizedTranscript(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg bg-white text-brand-dark"
              placeholder="AI-optimized script will appear here..."
            />
          </div>

          <div className="p-4 border rounded-lg bg-gray-100">
            <h3 className="text-lg font-bold mb-3">2a. Translate Script <span className="text-sm font-normal text-gray-500">(Optional)</span></h3>
            <div className="flex items-end gap-4">
                <div className="flex-grow">
                    <label htmlFor="language" className="block text-sm font-medium mb-1 text-gray-600">
                        Target Language
                    </label>
                    <select
                        id="language"
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition bg-white text-brand-dark"
                    >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.id} value={lang.id}>{lang.name}</option>
                        ))}
                    </select>
                </div>
                <button
                    onClick={handleTranslate}
                    disabled={isTranslating || !optimizedTranscript}
                    className="py-3 px-6 rounded-lg font-semibold text-white bg-gray-600 hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                    {isTranslating ? (
                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    ) : 'Translate'}
                </button>
            </div>
            {translatedTranscript && (
                <textarea
                  id="translated"
                  rows={5}
                  value={translatedTranscript}
                  readOnly
                  className="w-full p-3 mt-4 border border-gray-300 rounded-lg bg-white text-brand-dark"
                  placeholder="Translated script will appear here..."
                />
            )}
          </div>

          <div>
                <label htmlFor="voice" className="block text-xl font-bold mb-2">
                    3. Choose Neural Voice
                </label>
                <select
                    id="voice"
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition bg-white text-brand-dark"
                >
                    {availableVoices.map((voice) => (
                        <option key={voice.id} value={voice.id}>{voice.name}</option>
                    ))}
                </select>
            </div>

            <div className="border-t pt-6">
                <h3 className="text-xl font-bold mb-2">4. Finalize Video</h3>
                 <button
                    onClick={handleGenerateVideo}
                    disabled={isGeneratingVideo || !scriptForSpeech}
                    className="w-full py-3 px-4 rounded-full font-semibold text-white bg-brand-dark hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                    {isGeneratingVideo ? (
                      <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Generating Video...</span>
                      </>
                    ) : '🎬 Generate & Download Video'
                    }
                </button>
            </div>
         
          {error && <p className="text-red-500 text-center">{error}</p>}
          {generatedVideoUrl && (
            <div className="p-4 border rounded-lg bg-green-50">
                <h3 className="font-bold mb-2 text-green-800">New Video Ready!</h3>
                <video controls src={generatedVideoUrl} className="w-full rounded-md"></video>
                <a 
                    href={generatedVideoUrl} 
                    download="narrated-video-1080p.webm" 
                    className="block text-center mt-4 w-full py-2 px-4 rounded-full font-semibold text-white bg-green-600 hover:bg-green-700 transition-colors"
                >
                    Download Video (1080p)
                </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Editor;