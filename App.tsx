
import React, { useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Features from './components/Features';
import Pricing from './components/Pricing';
import FAQ from './components/FAQ';
import Footer from './components/Footer';
import Editor from './components/Editor';
import { AppState } from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.LANDING);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);


  const handleVideoReady = (blob: Blob) => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setVideoBlob(blob);
    setVideoUrl(URL.createObjectURL(blob));
    setAppState(AppState.EDITING);
  };

  const handleReset = () => {
    if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
    }
    setVideoBlob(null);
    setVideoUrl(null);
    setAppState(AppState.LANDING);
  };

  return (
    <div className="bg-brand-gray min-h-screen font-sans">
      <Header />
      <main>
        {appState === AppState.LANDING && (
          <>
            <Hero onVideoReady={handleVideoReady} />
            <Features />
            <Pricing />
            <FAQ />
          </>
        )}
        {appState === AppState.EDITING && videoBlob && videoUrl && (
          <Editor videoBlob={videoBlob} videoUrl={videoUrl} onReset={handleReset} />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default App;
