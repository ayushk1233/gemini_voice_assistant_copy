
import React from 'react';
import type { SessionStatus } from '../types';

interface TalkButtonProps {
  status: SessionStatus;
  isAiSpeaking: boolean;
  onMouseDown: () => void;
  onMouseUp: () => void;
  onTouchStart: () => void;
  onTouchEnd: () => void;
}

const MicIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z" />
    </svg>
);

export const TalkButton: React.FC<TalkButtonProps> = ({ status, isAiSpeaking, ...props }) => {
  const isListening = status === 'LISTENING';
  const isDisabled = status !== 'IDLE' && status !== 'LISTENING';

  const baseClasses = 'relative rounded-full p-8 transition-all duration-200 ease-in-out focus:outline-none focus:ring-4 shadow-lg flex items-center justify-center';
  const colorClasses = isListening 
    ? 'bg-red-500 text-white focus:ring-red-400' 
    : isDisabled 
    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
    : 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500';

  return (
    <button
      className={`${baseClasses} ${colorClasses}`}
      disabled={isDisabled}
      {...props}
    >
        { isListening && <div className="absolute inset-0 rounded-full bg-red-500 animate-ping"></div> }
        <MicIcon />
    </button>
  );
};
