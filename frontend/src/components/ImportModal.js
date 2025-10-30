import React, { useState, useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { toast } from 'sonner';

const ImportModal = ({ isOpen, onClose, onImport }) => {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.name.endsWith('.md')) {
        setFile(selectedFile);
        if (!title) {
          setTitle(selectedFile.name.replace('.md', ''));
        }
      } else {
        toast.error('Nur Markdown-Dateien (.md) werden unterstützt');
      }
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error('Bitte wähle eine Datei aus');
      return;
    }

    setImporting(true);

    try {
      const content = await file.text();
      await onImport(content, title);
      toast.success('Seite erfolgreich importiert');
      onClose();
      setFile(null);
      setTitle('');
    } catch (error) {
      console.error('Import failed:', error);
      toast.error('Fehler beim Importieren');
    } finally {
      setImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Seite importieren</h2>
          <button
            onClick={() => {
              onClose();
              setFile(null);
              setTitle('');
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Markdown-Datei (.md)
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors"
            >
              <Upload size={32} className="mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600">
                {file ? file.name : 'Klicke hier oder ziehe eine Datei hinein'}
              </p>
              <p className="text-xs text-gray-400 mt-1">Nur .md Dateien</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".md"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Titel (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Wird aus Dateinamen generiert"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 mt-6">
          <button
            onClick={() => {
              onClose();
              setFile(null);
              setTitle('');
            }}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Abbrechen
          </button>
          <button
            onClick={handleImport}
            disabled={!file || importing}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {importing ? 'Importiere...' : 'Importieren'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;
