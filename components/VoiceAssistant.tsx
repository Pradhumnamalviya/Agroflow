
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, Type, FunctionDeclaration, LiveServerMessage } from '@google/genai';
import { Mic, MicOff, Volume2, X, Sparkles, AlertCircle, FileText, Zap, Loader2 } from 'lucide-react';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { FarmData, BudgetResult, Language } from '../types';
import { queryPathwayLiveRAG } from '../services/pathway';

interface VoiceAssistantProps {
  inlineTrigger?: boolean;
  farmData?: FarmData | null;
  budgetResult?: BudgetResult | null;
  language: Language;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ inlineTrigger = false, farmData, budgetResult, language }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPathwaySearching, setIsPathwaySearching] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("Tap to talk to your Farm Advisor...");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const queryPathwayTool: FunctionDeclaration = {
    name: 'query_pathway_manuals',
    parameters: {
      type: Type.OBJECT,
      description: 'Search the farmers uploaded PDF manuals and documents for agricultural advice, irrigation specs, and crop maintenance.',
      properties: {
        query: {
          type: Type.STRING,
          description: 'The specific question or topic to search for in the manuals.',
        },
      },
      required: ['query'],
    },
  };

  const startAssistant = async () => {
    try {
      setIsConnecting(true);
      setErrorMessage(null);

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const farmContext = farmData ? `
        Farmer: ${farmData.farmerName}. Farm: ${farmData.farmName} in ${farmData.location}. 
        Crop: ${farmData.crop}. Soil Moisture: ${farmData.soilMoisture}%.
      ` : "";

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsActive(true);
            setLastTranscript("How can I help you today?");
            
            if (audioContextRef.current) {
              const source = audioContextRef.current.createMediaStreamSource(stream);
              const scriptProcessor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
              scriptProcessor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                sessionPromise.then(session => session.sendRealtimeInput({ media: createBlob(inputData) }));
              };
              source.connect(scriptProcessor);
              scriptProcessor.connect(audioContextRef.current.destination);
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // 1. Handle Tool Calls
            if (message.toolCall?.functionCalls) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'query_pathway_manuals') {
                  setIsPathwaySearching(true);
                  const queryText = (fc.args as any).query as string;
                  const result = await queryPathwayLiveRAG(queryText, farmData || {});
                  setIsPathwaySearching(false);
                  
                  sessionPromise.then(session => {
                    session.sendToolResponse({
                      functionResponses: [{
                        id: fc.id,
                        name: fc.name,
                        response: { result: result.answer, source: result.sources[0]?.doc_id || "General Knowledge" },
                      }]
                    });
                  });
                }
              }
            }

            // 2. Handle Interruption (reset queue)
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(src => src.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }

            // 3. Handle Transcriptions
            if (message.serverContent?.outputTranscription?.text) {
               setLastTranscript(message.serverContent.outputTranscription.text);
            }

            // 4. Handle Audio Output (Iterate through all parts)
            const parts = message.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              const audioData = part.inlineData?.data;
              if (typeof audioData === 'string' && outContextRef.current) {
                const ctx = outContextRef.current;
                
                // CRITICAL: Ensure context is resumed (browser security)
                if (ctx.state === 'suspended') {
                  await ctx.resume();
                }

                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
                
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                
                source.onended = () => {
                  sourcesRef.current.delete(source);
                };

                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }
            }
          },
          onerror: (e) => {
            setErrorMessage("Voice session encountered an error.");
            cleanup();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [queryPathwayTool] }],
          systemInstruction: `You are the AgroFlow Voice Assistant. 
            Keep answers helpful and spoken-style. 
            If technical data is needed, query the manuals.
            Current Farm Context: ${farmContext}
            Language: ${language}.`,
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          outputAudioTranscription: {},
        }
      });
      
      sessionRef.current = await sessionPromise;
    } catch (err) {
      setIsConnecting(false);
      setErrorMessage("Voice connection failed.");
      cleanup();
    }
  };

  const cleanup = () => {
    sourcesRef.current.forEach(s => { try { s.stop(); } catch (e) {} });
    sourcesRef.current.clear();
    
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    
    if (outContextRef.current && outContextRef.current.state !== 'closed') {
      outContextRef.current.close().catch(console.error);
      outContextRef.current = null;
    }
    
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    
    setIsActive(false);
    setIsConnecting(false);
    setIsPathwaySearching(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => isActive ? cleanup() : startAssistant()}
        disabled={isConnecting}
        className={`p-3 rounded-full shadow-lg transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center relative ${
          isActive 
            ? 'bg-red-500 text-white ring-4 ring-red-100' 
            : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'
        }`}
      >
        {isConnecting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isActive ? (
          <MicOff className="w-4 h-4" />
        ) : (
          <Mic className="w-4 h-4" />
        )}

        {isActive && !isPathwaySearching && (
          <div className="absolute -inset-1 rounded-full border border-red-400/30 animate-ping"></div>
        )}
      </button>

      {(isActive || isConnecting) && (
        <div className="fixed bottom-24 right-4 md:bottom-8 md:right-8 w-64 bg-white/95 backdrop-blur-md p-4 rounded-3xl shadow-2xl border border-gray-100 z-[100] animate-in slide-in-from-right-4">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${isPathwaySearching ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500'}`}></div>
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                {isPathwaySearching ? 'RAG Active' : 'AgroFlow Live'}
              </span>
            </div>
            <button onClick={cleanup} className="p-1 text-gray-300 hover:text-gray-500 transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="space-y-3">
            <p className="text-emerald-900 font-bold italic text-xs leading-relaxed min-h-[30px]">
              "{lastTranscript}"
            </p>

            {isPathwaySearching && (
              <div className="bg-blue-50 p-2 rounded-xl flex items-center space-x-2 border border-blue-100">
                <Zap className="w-3 h-3 text-blue-600" />
                <span className="text-[9px] font-bold text-blue-700">Reading Knowledge Base...</span>
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-50 p-2 rounded-lg flex items-center space-x-2 text-red-600">
                <AlertCircle className="w-3 h-3" />
                <p className="text-[9px] font-bold">{errorMessage}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceAssistant;
