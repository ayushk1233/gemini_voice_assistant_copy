
import { useState, useRef, useCallback, useEffect } from 'react';
import { decode, decodeAudioData } from '../utils/audioUtils';

const OUTPUT_SAMPLE_RATE = 24000;
const NUM_CHANNELS = 1;

export const useAudioPlayer = (onPlaybackEnd: () => void) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isPlayingRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: OUTPUT_SAMPLE_RATE,
      });
    }
    return audioContextRef.current;
  }, []);

  const processQueue = useCallback(() => {
    if (audioQueueRef.current.length === 0) {
      if (sourcesRef.current.size === 0) {
        setIsPlaying(false);
        onPlaybackEnd();
      }
      return;
    }
    
    setIsPlaying(true);
    const context = getAudioContext();
    const audioBuffer = audioQueueRef.current.shift()!;
    
    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);

    const currentTime = context.currentTime;
    const startTime = Math.max(currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;
    
    sourcesRef.current.add(source);
    source.onended = () => {
      sourcesRef.current.delete(source);
      processQueue();
    };
  }, [getAudioContext, onPlaybackEnd]);

  const addAudioChunk = useCallback(async (base64Chunk: string) => {
    try {
      const context = getAudioContext();
      const decodedChunk = decode(base64Chunk);
      const audioBuffer = await decodeAudioData(decodedChunk, context, OUTPUT_SAMPLE_RATE, NUM_CHANNELS);
      audioQueueRef.current.push(audioBuffer);

      if (!isPlayingRef.current) {
        processQueue();
      }
    } catch(e) {
      console.error("Error processing audio chunk:", e);
    }
  }, [getAudioContext, processQueue]);
  
  const interrupt = useCallback(() => {
    sourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch(e) {
        console.warn("Could not stop audio source", e);
      }
    });
    sourcesRef.current.clear();
    audioQueueRef.current = [];
    nextStartTimeRef.current = 0;
    if (audioContextRef.current && audioContextRef.current.state === 'running') {
        audioContextRef.current.suspend();
    }
    setIsPlaying(false);
    onPlaybackEnd();
  }, [onPlaybackEnd]);

  return { addAudioChunk, interrupt, isPlaying };
};
