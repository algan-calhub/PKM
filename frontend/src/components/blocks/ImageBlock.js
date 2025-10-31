import React, { useState } from 'react';
import { ImageIcon, X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const ImageBlock = ({ block, onUpdate, onDelete }) => {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(block.content?.url || '');
  const [caption, setCaption] = useState(block.content?.caption || '');

  const handleUrlChange = (url) => {
    setImageUrl(url);
    onUpdate(block.id, {
      content: { ...block.content, url, caption },
    });
  };

  const handleCaptionChange = (cap) => {
    setCaption(cap);
    onUpdate(block.id, {
      content: { ...block.content, url: imageUrl, caption: cap },
    });
  };

  return (
    <div className="my-4 group relative">
      {!imageUrl ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
          <ImageIcon size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-4">Bild-URL eingeben oder hochladen</p>
          <input
            type="text"
            placeholder="https://example.com/image.jpg"
            value={imageUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      ) : (
        <div className="relative">
          <img
            src={imageUrl}
            alt={caption || 'Image'}
            className="w-full rounded-lg shadow-md"
            onError={() => {
              toast.error('Bild konnte nicht geladen werden');
              setImageUrl('');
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
      {imageUrl && (
        <input
          type="text"
          placeholder="Bildunterschrift hinzufügen..."
          value={caption}
          onChange={(e) => handleCaptionChange(e.target.value)}
          className="w-full mt-2 px-2 py-1 text-sm text-center border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
        />
      )}
    </div>
  );
};

export default ImageBlock;
