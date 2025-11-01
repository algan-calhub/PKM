import React, { useState, useRef } from 'react';
import { Video as VideoIcon, X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const VideoBlock = ({ block, onUpdate, onDelete }) => {
  const [uploading, setUploading] = useState(false);
  const [videoUrl, setVideoUrl] = useState(block.content?.url || '');
  const [caption, setCaption] = useState(block.content?.caption || '');
  const fileInputRef = useRef(null);

  const handleUrlChange = (url) => {
    setVideoUrl(url);
    onUpdate(block.id, {
      content: { ...block.content, url, caption },
    });
  };

  const handleCaptionChange = (cap) => {
    setCaption(cap);
    onUpdate(block.id, {
      content: { ...block.content, url: videoUrl, caption: cap },
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      toast.error('Bitte nur Videodateien hochladen');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Video zu groß. Maximum: 50MB');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/upload/video`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      const fullUrl = `${process.env.REACT_APP_BACKEND_URL}${data.url}`;
      handleUrlChange(fullUrl);
      toast.success('Video hochgeladen');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Fehler beim Hochladen');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="my-4 group relative">
      {!videoUrl ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
          <VideoIcon size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-4">Video hochladen oder URL eingeben</p>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="mb-3 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center mx-auto"
          >
            <Upload size={16} className="mr-2" />
            {uploading ? 'Lädt hoch...' : 'Video hochladen'}
          </button>
          
          <div className="relative my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-gray-500">oder</span>
            </div>
          </div>
          
          <input
            type="text"
            placeholder="https://example.com/video.mp4 oder YouTube URL"
            value={videoUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      ) : (
        <div className="relative">
          <video
            src={videoUrl}
            controls
            className="w-full rounded-lg shadow-md"
            onError={() => {
              toast.error('Video konnte nicht geladen werden');
            }}
          />
          {caption && (
            <div className="text-center text-sm text-gray-600 mt-2 italic">
              {caption}
            </div>
          )}
          <button
            onClick={() => onDelete(block.id)}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-2 bg-white rounded-full shadow-lg hover:bg-red-50 transition-opacity"
          >
            <X size={16} className="text-red-600" />
          </button>
        </div>
      )}
      {videoUrl && (
        <input
          type="text"
          placeholder="Beschreibung hinzufügen..."
          value={caption}
          onChange={(e) => handleCaptionChange(e.target.value)}
          className="w-full mt-2 px-2 py-1 text-sm text-center border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
        />
      )}
    </div>
  );
};

export default VideoBlock;
