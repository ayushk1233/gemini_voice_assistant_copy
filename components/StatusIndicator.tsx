
import React from 'react';
import type { SessionStatus } from '../types';

interface StatusIndicatorProps {
  status: SessionStatus;
  isRecording: boolean;
  isAiSpeaking: boolean;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, isRecording, isAiSpeaking }) => {
  let text = 'Press and hold the button to talk';
  let color = 'text-gray-400';

  if (isAiSpeaking) {
    text = 'Assistant is speaking...';
    color = 'text-blue-400';
  } else if (status === 'CONNECTING') {
    text = 'Connecting...';
    color = 'text-yellow-400';
  } else if (status === 'LISTENING' || isRecording) {
    text = 'Listening...';
    color = 'text-red-400';
  } else if (status === 'PROCESSING') {
    text = 'Processing...';
    color = 'text-purple-400';
  }

  return (
    <div className="text-center h-8 my-2">
      <p className={`text-lg transition-colors duration-200 ${color}`}>{text}</p>
    </div>
  );
};
