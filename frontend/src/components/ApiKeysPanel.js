import React, { useState, useEffect } from 'react';
import { Key, Copy, Trash2, Plus, Eye, EyeOff, X } from 'lucide-react';
import { toast } from 'sonner';

const ApiKeysPanel = ({ isOpen, onClose }) => {
  const [apiKeys, setApiKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyPermissions, setNewKeyPermissions] = useState(['read', 'write']);
  const [expiresInDays, setExpiresInDays] = useState('');
  const [createdKey, setCreatedKey] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchApiKeys();
      // Reset created key when opening
      setCreatedKey(null);
      setShowCreateModal(false);
    } else {
      // Reset all states when closing
      setCreatedKey(null);
      setShowCreateModal(false);
      setNewKeyName('');
      setExpiresInDays('');
      setNewKeyPermissions(['read', 'write']);
    }
  }, [isOpen]);

  const fetchApiKeys = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/api-keys`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setApiKeys(data);
      }
    } catch (error) {
      console.error('Failed to fetch API keys:', error);
      toast.error('Fehler beim Laden der API-Keys');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateKey = async () => {
    if (!newKeyName.trim()) {
      toast.error('Bitte gib einen Namen ein');
      return;
    }

    setCreating(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/api-keys`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            name: newKeyName,
            permissions: newKeyPermissions,
            expires_in_days: expiresInDays ? parseInt(expiresInDays) : null,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCreatedKey(data);
        toast.success('API-Key erstellt');
        fetchApiKeys();
        setNewKeyName('');
        setExpiresInDays('');
      } else {
        toast.error('Fehler beim Erstellen des API-Keys');
      }
    } catch (error) {
      console.error('Failed to create API key:', error);
      toast.error('Fehler beim Erstellen des API-Keys');
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeKey = async (keyId) => {
    if (!window.confirm('API-Key widerrufen? Diese Aktion kann nicht rückgängig gemacht werden.')) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/api-keys/${keyId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (response.ok) {
        toast.success('API-Key widerrufen');
        fetchApiKeys();
      } else {
        toast.error('Fehler beim Widerrufen');
      }
    } catch (error) {
      console.error('Failed to revoke API key:', error);
      toast.error('Fehler beim Widerrufen');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('In Zwischenablage kopiert');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold flex items-center">
                <Key className="mr-2" size={24} />
                API-Keys
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Verwalte API-Keys für externen Zugriff auf deine Seiten
              </p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Create Key Button */}
          {!showCreateModal && !createdKey && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full mb-4 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors flex items-center justify-center text-gray-600"
            >
              <Plus size={20} className="mr-2" />
              Neuen API-Key erstellen
            </button>
          )}

          {/* Create Key Form */}
          {showCreateModal && !createdKey && (
            <div className="mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="font-semibold mb-3">Neuen API-Key erstellen</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="z.B. Meine App Integration"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Berechtigungen
                  </label>
                  <div className="flex gap-2">
                    {['read', 'write', 'delete'].map((perm) => (
                      <label key={perm} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={newKeyPermissions.includes(perm)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewKeyPermissions([...newKeyPermissions, perm]);
                            } else {
                              setNewKeyPermissions(newKeyPermissions.filter(p => p !== perm));
                            }
                          }}
                          className="mr-1"
                        />
                        <span className="text-sm capitalize">{perm}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gültig für (Tage, optional)
                  </label>
                  <input
                    type="number"
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(e.target.value)}
                    placeholder="Nie ablaufend"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleCreateKey}
                    disabled={creating}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creating ? 'Erstelle...' : 'Erstellen'}
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateModal(false);
                      setNewKeyName('');
                      setExpiresInDays('');
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Show Created Key */}
          {createdKey && (
            <div className="mb-4 p-4 border-2 border-green-500 rounded-lg bg-green-50">
              <h3 className="font-semibold text-green-800 mb-2 flex items-center">
                <Key className="mr-2" size={16} />
                API-Key erfolgreich erstellt!
              </h3>
              <p className="text-sm text-green-700 mb-3">
                Kopiere diesen Key jetzt - er wird nur einmal angezeigt!
              </p>
              <div className="flex items-center gap-2 bg-white p-3 rounded border border-green-300">
                <code className="flex-1 text-sm font-mono break-all">
                  {createdKey.key}
                </code>
                <button
                  onClick={() => copyToClipboard(createdKey.key)}
                  className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 flex items-center"
                >
                  <Copy size={14} className="mr-1" />
                  Kopieren
                </button>
              </div>
              <button
                onClick={() => {
                  setCreatedKey(null);
                  setShowCreateModal(false);
                }}
                className="mt-3 text-sm text-green-700 hover:text-green-800"
              >
                Schließen
              </button>
            </div>
          )}

          {/* Keys List */}
          <div className="space-y-2">
            {loading ? (
              <div className="text-center py-8 text-gray-500">Lade...</div>
            ) : apiKeys.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Noch keine API-Keys erstellt
              </div>
            ) : (
              apiKeys.map((key) => (
                <div
                  key={key.id}
                  className="p-4 border border-gray-200 rounded-lg hover:border-gray-300"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{key.name}</h4>
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {key.key}
                        </code>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        <span>Berechtigungen: {key.permissions?.join(', ')}</span>
                        {key.expires_at && (
                          <span className="ml-3">
                            Läuft ab: {new Date(key.expires_at).toLocaleDateString('de-DE')}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Erstellt: {new Date(key.created_at).toLocaleDateString('de-DE')}
                        {key.last_used_at && ` • Zuletzt verwendet: ${new Date(key.last_used_at).toLocaleDateString('de-DE')}`}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRevokeKey(key.id)}
                      className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiKeysPanel;
