
import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { LiveServerMessage } from '@google/genai';
import { geminiService } from './services/geminiService';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { TalkButton } from './components/TalkButton';
import { StatusIndicator } from './components/StatusIndicator';
import { TranscriptView } from './components/TranscriptView';
import type { SessionStatus, Message } from './types';
import { Role } from './types';

export default function App() {
  const [status, setStatus] = useState<SessionStatus>('IDLE');
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [history, setHistory] = useState<Message[]>([]);

  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const handlePlaybackEnd = useCallback(() => {
    setStatus('IDLE');
  }, []);

  const { addAudioChunk, interrupt, isPlaying: isAiSpeaking } = useAudioPlayer(handlePlaybackEnd);
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();

  const handleGeminiMessage = useCallback((message: LiveServerMessage) => {
    if (message.serverContent) {
      if (message.serverContent.inputTranscription) {
        const text = message.serverContent.inputTranscription.text;
        currentInputTranscriptionRef.current += text;
        // Show live user transcript
        setTranscript([...history, { role: Role.USER, text: currentInputTranscriptionRef.current }]);
      }
      if (message.serverContent.outputTranscription) {
        const text = message.serverContent.outputTranscription.text;
        currentOutputTranscriptionRef.current += text;
         // Show live model transcript
        setTranscript([...history, { role: Role.USER, text: currentInputTranscriptionRef.current }, {role: Role.MODEL, text: currentOutputTranscriptionRef.current}]);
      }
      if (message.serverContent.modelTurn?.parts[0]?.inlineData?.data) {
        setStatus('SPEAKING');
        const audioData = message.serverContent.modelTurn.parts[0].inlineData.data;
        addAudioChunk(audioData);
      }
       if (message.serverContent.interrupted) {
        interrupt();
      }
      if (message.serverContent.turnComplete) {
        if(currentInputTranscriptionRef.current || currentOutputTranscriptionRef.current){
             const newHistory: Message[] = [
                ...history,
                { role: Role.USER, text: currentInputTranscriptionRef.current },
                { role: Role.MODEL, text: currentOutputTranscriptionRef.current },
            ];
            setHistory(newHistory);
            setTranscript(newHistory);
            currentInputTranscriptionRef.current = '';
            currentOutputTranscriptionRef.current = '';
        }
      }
    }
  }, [addAudioChunk, history, interrupt]);

  const handleGeminiError = useCallback((error: Error) => {
    console.error('Gemini Error:', error);
    alert(`An error occurred: ${error.message}`);
    setStatus('IDLE');
    stopRecording();
  }, [stopRecording]);

  const handleGeminiClose = useCallback(() => {
    console.log('Gemini session closed.');
    stopRecording();
    if(status !== 'SPEAKING') {
      setStatus('IDLE');
    }
  }, [stopRecording, status]);

  const handlePress = async () => {
    if (status !== 'IDLE' || isAiSpeaking) return;
    
    interrupt();
    setStatus('CONNECTING');
    
    try {
      await geminiService.connect({
        onMessage: handleGeminiMessage,
        onError: handleGeminiError,
        onClose: handleGeminiClose,
      }, history);
      
      await startRecording();
      setStatus('LISTENING');
    } catch(e) {
      handleGeminiError(e as Error);
    }
  };

  const handleRelease = () => {
    if (status !== 'LISTENING') return;
    stopRecording();
    setStatus('PROCESSING');
  };
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      geminiService.closeSession();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4 font-sans">
        <div className="w-full max-w-2xl flex flex-col h-[80vh]">
            <h1 className="text-4xl font-bold text-center text-gray-200 mb-2">Gemini AI Voice Assistant</h1>
            <StatusIndicator status={status} isRecording={isRecording} isAiSpeaking={isAiSpeaking} />
            <TranscriptView transcript={transcript} />
            <div className="flex justify-center mt-auto pt-4">
                <TalkButton 
                    status={status} 
                    isAiSpeaking={isAiSpeaking}
                    onMouseDown={handlePress}
                    onMouseUp={handleRelease}
                    onTouchStart={handlePress}
                    onTouchEnd={handleRelease}
                />
            </div>
        </div>
    </div>
  );
}
