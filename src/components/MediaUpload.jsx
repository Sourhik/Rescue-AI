import React, { useRef } from 'react';
import { Camera, Video, Trash2, UploadCloud, FileText } from 'lucide-react';

export const MediaUpload = ({ media = [], onMediaChange }) => {
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newMediaItems = files.map((file) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      const url = URL.createObjectURL(file);

      return {
        id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        name: file.name,
        type: isVideo ? 'video' : isImage ? 'image' : 'file',
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        url
      };
    });

    onMediaChange([...media, ...newMediaItems]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemove = (id, e) => {
    e.stopPropagation();
    const updated = media.filter((item) => item.id !== id);
    onMediaChange(updated);
  };

  return (
    <div className="media-upload-container">
      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
        Incident Photos / Videos (Optional Evidence)
      </label>

      {/* Upload Drop Area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-300 hover:border-red-400 bg-slate-50/60 hover:bg-red-50/20 rounded-2xl p-5 text-center cursor-pointer transition-all duration-200 group"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="w-12 h-12 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center text-slate-600 group-hover:text-red-600 group-hover:border-red-200 group-hover:scale-105 transition-all">
            <UploadCloud className="w-6 h-6" />
          </div>

          <div className="text-sm font-semibold text-slate-800">
            <span className="text-red-600 underline decoration-red-300 underline-offset-2">Click to upload</span> or drag and drop photos & videos
          </div>

          <p className="text-xs text-slate-500">
            Supports JPG, PNG, MP4, MOV (Max 25MB each)
          </p>

          <div className="flex items-center gap-3 mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200">
              <Camera className="w-3.5 h-3.5 text-blue-600" /> Photo Evidence
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-white px-2.5 py-1 rounded-md border border-slate-200">
              <Video className="w-3.5 h-3.5 text-red-600" /> Video Recording
            </span>
          </div>
        </div>
      </div>

      {/* Media Previews List */}
      {media.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-600 mb-2">
            Uploaded Media ({media.length} files):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {media.map((item) => (
              <div
                key={item.id}
                className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm aspect-video flex items-center justify-center"
              >
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : item.type === 'video' ? (
                  <video
                    src={item.url}
                    className="w-full h-full object-cover"
                    controls={false}
                  />
                ) : (
                  <div className="p-3 text-center text-white text-xs">
                    <FileText className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                    <span className="truncate block max-w-[100px]">{item.name}</span>
                  </div>
                )}

                {/* Media Type Badge */}
                <span className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-md text-[10px] text-white px-1.5 py-0.5 rounded font-medium flex items-center gap-1">
                  {item.type === 'video' ? <Video className="w-3 h-3 text-red-400" /> : <Camera className="w-3 h-3 text-blue-400" />}
                  {item.type}
                </span>

                {/* Delete Button */}
                <button
                  type="button"
                  onClick={(e) => handleRemove(item.id, e)}
                  className="absolute top-1.5 right-1.5 w-7 h-7 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center justify-center opacity-90 hover:opacity-100 shadow-md transition-all active:scale-90"
                  title="Remove Media"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                {/* File info overlay on bottom */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 text-[10px] text-slate-200 truncate">
                  {item.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
