import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Mic,
  MicOff,
  X,
  Check,
  BrainCircuit,
  Volume2,
  AlertTriangle,
  MapPin,
  Loader2,
} from 'lucide-react';
import { aiAssistantService } from '../services/aiAssistantService';
import { aiApi } from '../services/api/authApi';
import { getDepartmentById } from '../data/departments';
import { useGeolocation } from '../hooks/useGeolocation';
import { AIImageAnalyzer } from './AIImageAnalyzer';

export const AIAssistantModal = ({ isOpen, onClose, onApplyRecommendation }) => {
  const [activeTab, setActiveTab] = useState('text'); // 'text' | 'image'
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const recognitionRef = useRef(null);
  const { latitude, longitude } = useGeolocation(false);
  const hasLocation = latitude != null && longitude != null;

  useEffect(() => {
    if (!isOpen) {
      stopVoiceRecording();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setInputText('');
      setAiResult(null);
      setRecordingError('');
    }
  }, [isOpen]);

  const speakText = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const startVoiceRecording = () => {
    setRecordingError('');
    setIsRecording(true);

    const recognition = aiAssistantService.startSpeechRecognition(
      (transcript, isFinal) => {
        setInputText(transcript);
        if (isFinal) {
          setIsRecording(false);
          triggerAnalysis(transcript);
        }
      },
      (err) => {
        setRecordingError(err.message || 'Speech recognition unavailable. Please type your emergency.');
        setIsRecording(false);
      },
      () => {
        setIsRecording(false);
      }
    );

    recognitionRef.current = recognition;
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const triggerAnalysis = async (textToAnalyze = inputText) => {
    if (!textToAnalyze.trim()) return;
    setIsAnalyzing(true);

    try {
      const res = await aiApi.analyzeText(textToAnalyze, hasLocation);
      const data = res?.data;
      setAiResult(data);
      if (data?.speechSummary) speakText(data.speechSummary);
    } catch {
      const fallback = aiAssistantService.analyzeEmergency(textToAnalyze);
      const normalized = {
        mode: 'rule-based-fallback',
        ...fallback,
        priority: fallback.priority === 'SOS' ? 'Critical' : 'Medium',
        safetyPrecautions: ['Stay calm, move to a safe place, and await responder instructions.'],
        locationRequiredPrompt: hasLocation ? null : 'Please share or pin your incident location.',
        speechSummary: `${fallback.detectedEmergency} detected. ${fallback.reason}`,
      };
      setAiResult(normalized);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApply = () => {
    if (!aiResult) return;
    onApplyRecommendation({
      primaryDepartment: aiResult.primaryDepartment,
      additionalDepartments: aiResult.recommendedAdditional || [],
      emergencyType: aiResult.detectedEmergency,
      description: inputText || aiResult.detectedEmergency,
      priority: aiResult.priority === 'Critical' ? 'SOS' : aiResult.priority || 'Urgent',
      aiAnalysis: aiResult,
      isSOS: aiResult.priority === 'Critical',
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-[#F4DFE1] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#292929] to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E96F75]/25 text-[#E96F75] flex items-center justify-center border border-[#E96F75]/40">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-[#E96F75]">
                ResQue AI Triage Assistant
              </div>
              <h2 className="text-lg font-black text-white">Voice, Text & Image Analysis</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-6 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('text')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'text' ? 'bg-[#FCEBEC] text-[#D94F59]' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Text & Voice Triage
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('image')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'image' ? 'bg-[#FCEBEC] text-[#D94F59]' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Scene Image Analysis
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeTab === 'image' ? (
            <AIImageAnalyzer
              descriptionHint={inputText}
              onApplyResult={(imgRes) => {
                const depts = imgRes.recommendedDepartments || ['police'];
                onApplyRecommendation({
                  primaryDepartment: depts[0],
                  additionalDepartments: depts.slice(1),
                  emergencyType: imgRes.possibleCategory || imgRes.detectedSituation,
                  description: `${imgRes.detectedSituation} (${imgRes.possibleCategory})`,
                  priority: imgRes.prioritySuggestion === 'Critical' ? 'SOS' : 'Urgent',
                  aiAnalysis: imgRes,
                  isSOS: imgRes.prioritySuggestion === 'Critical',
                });
                onClose();
              }}
            />
          ) : (
            <>
              <div className="text-center py-4 bg-[#FFF8F8] rounded-2xl border border-[#F4DFE1]">
                <button
                  type="button"
                  onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                  className={`w-18 h-18 rounded-full mx-auto flex items-center justify-center transition-all shadow-lg ${
                    isRecording
                      ? 'bg-red-600 text-white ring-8 ring-red-200 animate-pulse'
                      : 'bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white hover:scale-105'
                  }`}
                >
                  {isRecording ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                </button>
                <div className="mt-2.5 text-xs font-black text-[#292929]">
                  {isRecording ? 'Listening... Speak Now' : 'Tap Microphone to Speak'}
                </div>
                <p className="text-[11px] text-[#929292] mt-0.5">
                  Example: &quot;Smoke is coming from the third floor and someone is injured.&quot;
                </p>
                {recordingError && <p className="text-xs text-red-600 font-semibold mt-2">{recordingError}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Describe Your Emergency
                </label>
                <textarea
                  rows={3}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type or speak what is happening..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75] resize-none"
                />
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => triggerAnalysis()}
                    disabled={!inputText.trim() || isAnalyzing}
                    className="px-4 py-2 bg-gradient-to-r from-[#E96F75] to-[#D94F59] disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5"
                  >
                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isAnalyzing ? 'Analyzing...' : 'Analyze with AI'}</span>
                  </button>
                </div>
              </div>

              {aiResult && (
                <div className="bg-[#FFF8F8] rounded-2xl p-5 border-2 border-[#E96F75]/40 space-y-3.5 animate-scale-up">
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#F4DFE1]">
                    <div>
                      <span className="text-[10px] font-black uppercase text-[#D94F59]">
                        {aiResult.mode === 'gemini-ai' ? 'Cloud AI Triage' : 'Rule-Based Demonstration Fallback'}
                      </span>
                      <h4 className="text-base font-black text-[#292929]">{aiResult.detectedEmergency}</h4>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black bg-[#D94F59] text-white px-2.5 py-0.5 rounded-full">
                        {aiResult.priority}
                      </span>
                      {aiResult.speechSummary && (
                        <button
                          type="button"
                          onClick={() => speakText(aiResult.speechSummary)}
                          className="p-1.5 rounded-xl bg-white border border-[#F4DFE1] text-[#D94F59]"
                          title="Read Aloud (Text-to-Speech)"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-[#929292] mb-1.5">
                      Recommended Departments:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[aiResult.primaryDepartment, ...(aiResult.recommendedAdditional || [])]
                        .filter(Boolean)
                        .map((deptId, idx) => {
                          const d = getDepartmentById(deptId);
                          return (
                            <span
                              key={deptId}
                              className={`text-xs font-extrabold px-3 py-1 rounded-xl ${
                                idx === 0
                                  ? 'bg-[#D94F59] text-white'
                                  : 'bg-[#FCEBEC] text-[#D94F59]'
                              }`}
                            >
                              {idx === 0 ? `Primary: ${d.name}` : d.name}
                            </span>
                          );
                        })}
                    </div>
                  </div>

                  {Array.isArray(aiResult.safetyPrecautions) && aiResult.safetyPrecautions.length > 0 && (
                    <div className="bg-white rounded-xl p-3 border border-[#F4DFE1] space-y-1">
                      <div className="text-[10px] font-black uppercase text-[#D94F59]">
                        Immediate Safety Precautions
                      </div>
                      <ul className="list-disc list-inside text-xs text-[#292929] space-y-0.5">
                        {aiResult.safetyPrecautions.map((p, idx) => (
                          <li key={idx}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {aiResult.locationRequiredPrompt && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{aiResult.locationRequiredPrompt}</span>
                    </div>
                  )}

                  <div className="text-[10px] text-[#929292] flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      {aiResult.disclaimer ||
                        'Assistive triage only — does not replace professional emergency operators.'}
                    </span>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleApply}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Use in Emergency Report</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
