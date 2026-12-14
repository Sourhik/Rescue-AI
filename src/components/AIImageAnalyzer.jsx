import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Sparkles, Loader2, Check, AlertTriangle, ShieldAlert } from 'lucide-react';
import { aiApi } from '../services/api/authApi';
import { getDepartmentById } from '../data/departments';

export const AIImageAnalyzer = ({ descriptionHint = '', onApplyResult = null }) => {
  const fileRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    setAnalyzing(true);
    setError('');
    setResult(null);

    try {
      const res = await aiApi.analyzeImage(file, descriptionHint);
      setResult(res.data || null);
    } catch (err) {
      setError(err.message || 'AI image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="rounded-3xl bg-[#FFF8F8] border border-[#F4DFE1] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-blue-700 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Scene Image Analysis</span>
          </div>
          <h4 className="text-sm font-black text-[#292929]">
            Analyze Emergency Photo Before Submitting
          </h4>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={analyzing}
          className="px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 self-start sm:self-auto"
        >
          {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
          <span>{analyzing ? 'Analyzing Image...' : 'Upload & Analyze Photo'}</span>
        </button>
      </div>

      {previewUrl && (
        <div className="rounded-2xl overflow-hidden border border-[#F4DFE1] max-h-48 bg-slate-900 flex justify-center">
          <img src={previewUrl} alt="Uploaded scene preview" className="max-h-48 object-contain" />
        </div>
      )}

      {error && (
        <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl p-4 border border-blue-200 space-y-3 animate-scale-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-black uppercase text-blue-700">
                {result.mode === 'gemini-vision' ? 'Cloud Vision AI' : 'Demonstration Image Fallback'}
              </span>
              <div className="text-sm font-black text-[#292929]">{result.detectedSituation}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
                Priority: {result.prioritySuggestion}
              </span>
              {result.confidence != null && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {result.confidence}% confidence
                </span>
              )}
            </div>
          </div>

          <div className="text-xs text-[#292929]">
            <span className="text-[#929292] font-semibold">Possible Category: </span>
            <strong>{result.possibleCategory}</strong>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(result.recommendedDepartments || []).map((deptId) => {
              const d = getDepartmentById(deptId);
              return (
                <span
                  key={deptId}
                  className="text-[11px] font-extrabold px-2.5 py-1 rounded-xl bg-[#FCEBEC] text-[#D94F59]"
                >
                  {d.name}
                </span>
              );
            })}
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{result.medicalSafetyNotice}</span>
          </div>

          {onApplyResult && (
            <button
              type="button"
              onClick={() => onApplyResult(result)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Apply Recommended Departments & Priority</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
