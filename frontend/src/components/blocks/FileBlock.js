import React, { useState, useRef } from 'react';
import { FileText, Upload, Download, X } from 'lucide-react';
import { toast } from 'sonner';

const FileBlock = ({ block, onUpdate, onDelete }) => {
  const [uploading, setUploading] = useState(false);
  const [fileUrl, setFileUrl] = useState(block.content?.url || '');
  const [fileName, setFileName] = useState(block.content?.fileName || '');
  const [fileSize, setFileSize] = useState(block.content?.fileSize || 0);
  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Datei zu groß. Maximum: 50MB');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/upload/file`,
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
      
      setFileUrl(fullUrl);
      setFileName(data.filename);
      setFileSize(data.size);
      
      onUpdate(block.id, {
        content: { url: fullUrl, fileName: data.filename, fileSize: data.size },
      });
      
      toast.success('Datei hochgeladen');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Fehler beim Hochladen');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="my-4 group relative">
      {!fileUrl ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-4">Datei hochladen</p>
          
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center mx-auto"
          >
            <Upload size={16} className="mr-2" />
            {uploading ? 'Lädt hoch...' : 'Datei hochladen'}
          </button>
          
          <p className="text-xs text-gray-500 mt-2">Maximum: 50MB</p>
        </div>
      ) : (
        <div className="border border-gray-300 rounded-lg p-4 hover:border-gray-400 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <div className="flex-shrink-0">
                <FileText size={32} className="text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {fileName}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(fileSize)}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 flex-shrink-0">
              <a
                href={fileUrl}
                download
                className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                title="Herunterladen"
              >
                <Download size={16} />
              </a>
              <button
                onClick={() => onDelete(block.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded"
                title="Löschen"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileBlock;
