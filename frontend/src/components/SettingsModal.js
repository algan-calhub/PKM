import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

const SettingsModal = ({ isOpen, onClose }) => {
  const { settings, updateSettings } = useSettings();
  const [localSettings, setLocalSettings] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const fontSizes = [
    { value: 'small', label: 'Klein' },
    { value: 'medium', label: 'Mittel' },
    { value: 'large', label: 'Groß' },
  ];

  const accentColors = [
    { value: '#3B82F6', label: 'Blau' },
    { value: '#10B981', label: 'Grün' },
    { value: '#F59E0B', label: 'Orange' },
    { value: '#EF4444', label: 'Rot' },
    { value: '#8B5CF6', label: 'Lila' },
    { value: '#EC4899', label: 'Pink' },
    { value: '#14B8A6', label: 'Türkis' },
    { value: '#6B7280', label: 'Grau' },
  ];

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    const result = await updateSettings(localSettings);
    
    if (result.success) {
      setMessage('Einstellungen gespeichert!');
      setTimeout(() => {
        setMessage('');
        onClose();
      }, 1500);
    } else {
      setMessage('Fehler beim Speichern');
    }

    setSaving(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Einstellungen</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-6">
          {/* Font Size */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Schriftgröße
            </label>
            <div className="grid grid-cols-3 gap-2">
              {fontSizes.map((size) => (
                <button
                  key={size.value}
                  onClick={() =>
                    setLocalSettings({ ...localSettings, font_size: size.value })
                  }
                  className={`px-4 py-3 rounded-md border-2 transition-all ${
                    localSettings.font_size === size.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-medium">{size.label}</div>
                  <div
                    className="text-gray-500 mt-1"
                    style={{
                      fontSize:
                        size.value === 'small'
                          ? '12px'
                          : size.value === 'medium'
                          ? '14px'
                          : '16px',
                    }}
                  >
                    Aa
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Akzentfarbe
            </label>
            <div className="grid grid-cols-4 gap-3">
              {accentColors.map((color) => (
                <button
                  key={color.value}
                  onClick={() =>
                    setLocalSettings({ ...localSettings, accent_color: color.value })
                  }
                  className="relative"
                >
                  <div
                    className={`w-full h-12 rounded-md transition-all ${
                      localSettings.accent_color === color.value
                        ? 'ring-2 ring-offset-2 ring-gray-400'
                        : 'hover:ring-2 hover:ring-offset-2 hover:ring-gray-300'
                    }`}
                    style={{ backgroundColor: color.value }}
                  >
                    {localSettings.accent_color === color.value && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Check size={20} className="text-white" />
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-center mt-1 text-gray-600">
                    {color.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Dark Mode */}
          <div>
            <label className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Dark Mode</span>
              <button
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    dark_mode: !localSettings.dark_mode,
                  })
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  localSettings.dark_mode ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    localSettings.dark_mode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>
            <p className="text-xs text-gray-500 mt-1">
              {localSettings.dark_mode
                ? 'Dunkles Theme aktiviert (in Entwicklung)'
                : 'Helles Theme aktiviert'}
            </p>
          </div>

          {/* Message */}
          {message && (
            <div
              className={`text-sm p-3 rounded ${
                message.includes('Fehler')
                  ? 'text-red-600 bg-red-50'
                  : 'text-green-600 bg-green-50'
              }`}
            >
              {message}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Abbrechen
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Speichern...' : 'Speichern'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
