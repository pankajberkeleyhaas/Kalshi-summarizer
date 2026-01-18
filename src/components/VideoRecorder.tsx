'use client';

import { useState, useRef } from 'react';
import { Video, StopCircle, Play, Camera, Trash2 } from 'lucide-react';

interface VideoRecorderProps {
    onRecordingComplete: (base64: string) => void;
}

export default function VideoRecorder({ onRecordingComplete }: VideoRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = stream;
            if (videoRef.current) videoRef.current.srcObject = stream;

            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            const chunks: Blob[] = [];

            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                setPreviewUrl(url);

                // Convert to base64 for "storage"
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = () => {
                    onRecordingComplete(reader.result as string);
                };
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            console.error('Error starting video:', err);
            alert('Could not access camera/microphone');
        }
    };

    const stopRecording = () => {
        mediaRecorderRef.current?.stop();
        streamRef.current?.getTracks().forEach(track => track.stop());
        setIsRecording(false);
    };

    const clear = () => {
        setPreviewUrl(null);
        onRecordingComplete('');
    };

    return (
        <div className="space-y-4">
            <div className="relative aspect-video rounded-2xl bg-black/40 border border-white/10 overflow-hidden flex items-center justify-center">
                {!previewUrl ? (
                    <>
                        <video ref={videoRef} autoPlay muted className="w-full h-full object-cover" />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            {!isRecording && <Camera className="w-12 h-12 text-white/20" />}
                        </div>
                    </>
                ) : (
                    <video src={previewUrl} controls className="w-full h-full object-cover" />
                )}
            </div>

            <div className="flex justify-center gap-4">
                {!isRecording && !previewUrl && (
                    <button onClick={startRecording} className="glow-btn bg-red-500 shadow-red-500/20 flex items-center gap-2">
                        <Video className="w-4 h-4" /> Start Recording
                    </button>
                )}
                {isRecording && (
                    <button onClick={stopRecording} className="glow-btn bg-white text-black flex items-center gap-2">
                        <StopCircle className="w-4 h-4" /> Stop Recording
                    </button>
                )}
                {previewUrl && (
                    <button onClick={clear} className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 flex items-center gap-2">
                        <Trash2 className="w-4 h-4" /> Retake
                    </button>
                )}
            </div>
        </div>
    );
}
