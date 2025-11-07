
import React, { useEffect, useRef } from 'react';
import type { Message } from '../types';
import { Role } from '../types';

interface TranscriptViewProps {
  transcript: Message[];
}

export const TranscriptView: React.FC<TranscriptViewProps> = ({ transcript }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  return (
    <div className="flex-grow bg-gray-800 rounded-lg p-4 overflow-y-auto shadow-inner">
      <div className="space-y-4">
        {transcript.map((message, index) => (
            message.text.trim() && (
                 <div key={index} className={`flex ${message.role === Role.USER ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-prose rounded-lg px-4 py-2 ${message.role === Role.USER ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                        <p className="text-base">{message.text}</p>
                    </div>
                 </div>
            )
        ))}
         <div ref={endOfMessagesRef} />
      </div>
       {transcript.length === 0 && (
            <div className="flex items-center justify-center h-full">
                <p className="text-gray-500 text-center">Your conversation will appear here.</p>
            </div>
        )}
    </div>
  );
};
