
import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY || (process.env as any).GEMINI_API_KEY;

let ai: GoogleGenAI | null = null;
const getClient = () => {
  if (!API_KEY) throw new Error("Missing API key");
  if (!ai) ai = new GoogleGenAI({ apiKey: API_KEY });
  return ai;
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;
        // remove the data url prefix e.g. "data:video/webm;base64,"
        resolve(base64data.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
};

const extractAudioFromVideo = (videoBlob: Blob, maxSeconds?: number): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(videoBlob);
    const video = document.createElement('video');
    video.src = url;
    (video as any).playsInline = true;
    video.crossOrigin = 'anonymous';
    video.style.position = 'fixed';
    video.style.left = '0';
    video.style.top = '0';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0';
    document.body.appendChild(video);

    let recorder: MediaRecorder | null = null;
    const chunks: BlobPart[] = [];
    const cleanup = () => {
      try { recorder && recorder.state !== 'inactive' && recorder.stop(); } catch {}
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    };

    video.oncanplay = () => {
      const stream = (video as any).captureStream?.() || (video as any).mozCaptureStream?.();
      const audioTracks = stream ? stream.getAudioTracks() : [];
      if (!stream || audioTracks.length === 0) {
        cleanup();
        reject(new Error('No audio track available'));
        return;
      }
      const audioStream = new MediaStream(audioTracks);
      try {
        recorder = new MediaRecorder(audioStream, { mimeType: 'audio/webm' });
      } catch {
        recorder = new MediaRecorder(audioStream);
      }
      recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        const out = new Blob(chunks, { type: 'audio/webm' });
        cleanup();
        resolve(out);
      };
      recorder.start();
      video.muted = true;
      video.currentTime = 0;
      video.play().catch(err => { cleanup(); reject(err); });
      if (maxSeconds && maxSeconds > 0) {
        setTimeout(() => {
          try { recorder && recorder.stop(); } catch {}
          video.pause();
        }, Math.floor(maxSeconds * 1000));
      }
    };
    video.onended = () => { try { recorder && recorder.stop(); } catch {} };
    video.onerror = () => { cleanup(); reject(new Error('Video could not be played')); };
  });
};

export const transcribeVideo = async (videoBlob: Blob, maxSeconds?: number): Promise<string> => {
    try {
      if (maxSeconds && maxSeconds > 0) {
        const audioOnly = await extractAudioFromVideo(videoBlob, maxSeconds);
        const base64Audio = await blobToBase64(audioOnly);
        const audioPart = {
          inlineData: {
            mimeType: 'audio/webm',
            data: base64Audio,
          },
        };
      const responseA = await getClient().models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [{ role: 'user', parts: [audioPart, { text: 'Transcribe this audio only.' }] }],
        });
        const ta = typeof (responseA as any).text === 'function' ? await (responseA as any).text() : (responseA as any).text;
        return (ta || '').trim();
      }
      const base64Data = await blobToBase64(videoBlob);
      const videoPart = {
        inlineData: {
          mimeType: videoBlob.type,
          data: base64Data,
        },
      };
      const textPart = {
        text: "Transcribe the audio from this video precisely. Do not add any extra text, summary, or explanations. Only provide the raw transcription."
      };
  
      const response = await getClient().models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { role: 'user', parts: [videoPart] },
          { role: 'user', parts: [textPart] },
        ],
      });
      const t = typeof (response as any).text === 'function' ? await (response as any).text() : (response as any).text;
      return (t || '').trim();
    } catch (error) {
      try {
        const audioOnly = await extractAudioFromVideo(videoBlob, maxSeconds);
        const base64Audio = await blobToBase64(audioOnly);
        const audioPart = {
          inlineData: {
            mimeType: 'audio/webm',
            data: base64Audio,
          },
        };
        const response2 = await getClient().models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [{ role: 'user', parts: [audioPart, { text: 'Transcribe this audio only.' }] }],
        });
        const t2 = typeof (response2 as any).text === 'function' ? await (response2 as any).text() : (response2 as any).text;
        return (t2 || '').trim();
      } catch (err2) {
        console.error("Error transcribing video:", error, err2);
        throw new Error("Failed to transcribe video with AI.");
      }
    }
};

export const optimizeTranscript = async (transcript: string): Promise<string> => {
  try {
    const prompt = `You are an expert script editor for video tutorials. Your task is to refine the following raw transcript.
    - Remove all filler words (e.g., "um", "uh", "ah", "like", "you know").
    - Eliminate unnecessary repetitions and redundant phrases.
    - Correct grammatical errors and improve sentence structure for clarity and flow.
    - Shorten long, rambling sentences to be more concise and direct.
    - Maintain a natural, conversational, and engaging tone suitable for a tutorial.
    - Do not add any extra commentary or explanations. Only return the refined script.

    Original Transcript:
    "${transcript}"

    Refined Script:`;

    const response = await getClient().models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    const t = typeof (response as any).text === 'function' ? await (response as any).text() : (response as any).text;
    return (t || '').trim();
  } catch (error) {
    console.error("Error optimizing transcript:", error);
    throw new Error("Failed to optimize transcript with AI.");
  }
};

export const translateTranscript = async (transcript: string, targetLanguage: string): Promise<string> => {
    const chunkText = (text: string, size: number) => {
      const chunks: string[] = [];
      let i = 0;
      while (i < text.length) {
        let end = Math.min(i + size, text.length);
        // try to break at sentence boundary
        const slice = text.slice(i, end);
        const lastPunct = slice.lastIndexOf('.') !== -1 ? slice.lastIndexOf('.') : slice.lastIndexOf('\n');
        if (end < text.length && lastPunct > size * 0.6) {
          end = i + lastPunct + 1;
        }
        chunks.push(text.slice(i, end));
        i = end;
      }
      return chunks;
    };

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    const maxChunkSize = 3500; // conservative char limit per request
    const parts = chunkText(transcript, maxChunkSize);
    let result = '';
    for (let m = 0; m < models.length; m++) {
      try {
        const translations: string[] = [];
        for (const part of parts) {
          const prompt = `Translate into ${targetLanguage}. Keep it natural and tutorial-friendly. Return only the translated text.\n\n${part}`;
          const response = await getClient().models.generateContent({
            model: models[m],
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
          });
          const t = typeof (response as any).text === 'function' ? await (response as any).text() : (response as any).text;
          translations.push((t || '').trim());
        }
        result = translations.join('\n');
        break;
      } catch (err) {
        if (m === models.length - 1) {
          console.error(`Error translating transcript to ${targetLanguage}:`, err);
          throw new Error(`Failed to translate transcript to ${targetLanguage} with AI.`);
        }
        // try next model
      }
    }
    return result;
  };

export const generateSpeech = async (text: string, voice: string, duration: number | null): Promise<string> => {
    const maxChars = 3500;
    const trimmedText = text.length > maxChars ? text.slice(0, maxChars) : text;
    const prompt = duration
        ? `Please narrate the following text to fit a total duration of approximately ${Math.round(duration)} seconds. Adjust pacing and pauses naturally to meet this timing without sounding rushed or too slow. Text: "${trimmedText}"`
        : trimmedText;
    const models = ["gemini-2.5-flash-preview-tts", "gemini-2.0-flash-preview-tts"];
    const voices = [voice, "Kore", "Puck"];
    for (const model of models) {
        for (const v of voices) {
            try {
                const response = await getClient().models.generateContent({
                    model,
                    contents: [{ role: 'user', parts: [{ text: prompt }] }],
                    config: {
                        responseModalities: [Modality.AUDIO],
                        speechConfig: {
                            voiceConfig: {
                                prebuiltVoiceConfig: { voiceName: v },
                            },
                        },
                    },
                });
                const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
                if (base64Audio) {
                    return base64Audio;
                }
            } catch (err) {
                // continue to next voice/model
            }
        }
    }
    throw new Error("Failed to generate speech with AI.");
};
