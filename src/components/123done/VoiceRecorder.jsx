import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Mic, Square, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function VoiceRecorder({ onTranscription, variant = "ghost", className, showLabel = false }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  
  // Refs for Web Speech API
  const recognitionRef = useRef(null);
  
  // Refs for Fallback MediaRecorder
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    // Initialize Web Speech API if available (Chrome, Edge, Safari, etc.)
    if (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false; // We only want final results to avoid duplicating text
      recognition.lang = navigator.language || 'en-US'; // Automatically use browser language
      
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const transcript = event.results[i][0].transcript;
            if (transcript) {
                onTranscription(transcript.trim());
            }
          }
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
             toast.error("Microphone access denied. Please allow permission.");
             setIsRecording(false);
        }
        // If network error or no-speech, we might want to try fallback or just notify
      };

      recognition.onend = () => {
        // If we were supposed to be recording but it stopped (e.g. silence), update state
        // But for manual stop, we handle it in stopRecording
      };

      recognitionRef.current = recognition;
    }
  }, [onTranscription]);

  const startRecording = async () => {
    setIsRecording(true);

    // method 1: Web Speech API (Preferred)
    if (recognitionRef.current) {
        try {
            recognitionRef.current.start();
            toast.info("Listening...");
        } catch (e) {
            console.error("Speech API failed to start:", e);
            // Fallback to media recorder if speech API fails unexpectedly
            startMediaRecording();
        }
    } else {
        // method 2: Fallback MediaRecorder
        startMediaRecording();
    }
  };

  const startMediaRecording = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Check for supported mime types for better compatibility
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
            ? 'audio/webm;codecs=opus' 
            : 'audio/webm';
            
        const recorder = new MediaRecorder(stream, { mimeType });
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          stream.getTracks().forEach(track => track.stop());

          setIsTranscribing(true);
          toast.info("Processing audio...");

          try {
            const fileName = `recording-${Date.now()}.webm`;
            const audioFile = new File([audioBlob], fileName, { type: 'audio/webm' });
            
            // Upload
            const uploadResult = await base44.integrations.Core.UploadFile({ file: audioFile });
            
            if (!uploadResult?.file_url) {
                throw new Error("Upload failed");
            }

            // Transcribe
            const result = await base44.integrations.Core.InvokeLLM({
              prompt: "Transcribe the audio in this file exactly as spoken. Detect language automatically. Return ONLY the text. Do not add quotes or prefixes.",
              file_urls: [uploadResult.file_url]
            });

            // Handle response types (string or object)
            let text = typeof result === 'string' ? result : result?.content || "";
            text = text.trim().replace(/^["']|["']$/g, '');

            if (text && !text.toLowerCase().includes("error")) {
                onTranscription(text);
                toast.success("Transcribed!");
            } else {
                toast.warning("No clear speech detected");
            }
          } catch (error) {
            console.error('Transcription failed:', error);
            toast.error("Transcription failed. Please try again.");
          } finally {
            setIsTranscribing(false);
          }
        };

        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch (error) {
        console.error('MediaRecorder error:', error);
        toast.error("Microphone access failed.");
        setIsRecording(false);
      }
  };

  const stopRecording = () => {
    setIsRecording(false);
    
    // Stop Web Speech API
    if (recognitionRef.current) {
        recognitionRef.current.stop();
        toast.success("Recording stopped");
    }
    
    // Stop MediaRecorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
  };

  return (
    <Button
      type="button"
      onClick={isRecording ? stopRecording : startRecording}
      disabled={isTranscribing}
      variant={variant}
      size={showLabel ? "default" : "icon"}
      className={`${className || ''} ${isRecording ? "bg-red-50 text-red-600 hover:bg-red-100 border-red-200 animate-pulse" : ""}`}
    >
      {isTranscribing ? (
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
      ) : isRecording ? (
        <Square className="w-4 h-4 fill-current mr-2" />
      ) : (
        <Mic className="w-4 h-4 mr-2" />
      )}
      {(showLabel || isRecording || isTranscribing) && (
          <span>
              {isTranscribing ? 'Transcribing...' : isRecording ? 'Stop Recording' : 'Record'}
          </span>
      )}
    </Button>
  );
}