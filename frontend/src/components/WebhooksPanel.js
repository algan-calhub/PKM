import React, { useState, useEffect } from 'react';
import { Webhook, Plus, Trash2, X, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const WebhooksPanel = ({ isOpen, onClose }) => {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [creating, setCreating] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(null);

  const availableEvents = [
    { value: 'page.created', label: 'Seite erstellt' },
    { value: 'page.updated', label: 'Seite aktualisiert' },
    { value: 'page.deleted', label: 'Seite gelöscht' },
  ];

  useEffect(() => {
    if (isOpen) {
      fetchWebhooks();
    }
  }, [isOpen]);

  const fetchWebhooks = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/webhooks`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setWebhooks(data);
      }
    } catch (error) {
      console.error('Failed to fetch webhooks:', error);
      toast.error('Fehler beim Laden der Webhooks');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWebhook = async () => {
    if (!newWebhookUrl.trim()) {
      toast.error('Bitte gib eine URL ein');
      return;
    }

    if (selectedEvents.length === 0) {
      toast.error('Bitte wähle mindestens ein Event aus');
      return;
    }

    // Basic URL validation
    try {
      new URL(newWebhookUrl);
    } catch {
      toast.error('Ungültige URL');
      return;
    }

    setCreating(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/webhooks`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            url: newWebhookUrl,
            events: selectedEvents,
          }),
        }
      );

      if (response.ok) {
        toast.success('Webhook erstellt');
        fetchWebhooks();
        setShowCreateForm(false);
        setNewWebhookUrl('');
        setSelectedEvents([]);
      } else {
        toast.error('Fehler beim Erstellen des Webhooks');
      }
    } catch (error) {
      console.error('Failed to create webhook:', error);
      toast.error('Fehler beim Erstellen des Webhooks');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteWebhook = async (webhookId) => {
    if (!window.confirm('Webhook löschen?')) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/webhooks/${webhookId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (response.ok) {
        toast.success('Webhook gelöscht');
        fetchWebhooks();
      } else {
        toast.error('Fehler beim Löschen');
      }
    } catch (error) {
      console.error('Failed to delete webhook:', error);
      toast.error('Fehler beim Löschen');
    }
  };

  const handleTestWebhook = async (webhookId) => {
    setTestingWebhook(webhookId);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/webhooks/${webhookId}/test`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          toast.success(`Test erfolgreich! Status: ${data.status_code}`);
        } else {
          toast.error(`Test fehlgeschlagen: ${data.error}`);
        }
      } else {
        toast.error('Fehler beim Testen');
      }
    } catch (error) {
      console.error('Failed to test webhook:', error);
      toast.error('Fehler beim Testen');
    } finally {
      setTestingWebhook(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold flex items-center">
                <Webhook className="mr-2" size={24} />
                Webhooks
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Erhalte Benachrichtigungen über Events in deiner App
              </p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Create Webhook Button */}
          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="w-full mb-4 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors flex items-center justify-center text-gray-600"
            >
              <Plus size={20} className="mr-2" />
              Neuen Webhook erstellen
            </button>
          )}

          {/* Create Webhook Form */}
          {showCreateForm && (
            <div className="mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h3 className="font-semibold mb-3">Neuen Webhook erstellen</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Webhook URL
                  </label>
                  <input
                    type="url"
                    value={newWebhookUrl}
                    onChange={(e) => setNewWebhookUrl(e.target.value)}
                    placeholder="https://example.com/webhook"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Events
                  </label>
                  <div className="space-y-2">
                    {availableEvents.map((event) => (
                      <label key={event.value} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedEvents.includes(event.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedEvents([...selectedEvents, event.value]);
                            } else {
                              setSelectedEvents(selectedEvents.filter(e => e !== event.value));
                            }
                          }}
                          className="mr-2"
                        />
                        <span className="text-sm">{event.label}</span>
                        <code className="ml-2 text-xs bg-gray-100 px-2 py-1 rounded">
                          {event.value}
                        </code>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                  <p className="text-xs text-blue-800">
                    <strong>Hinweis:</strong> Der Webhook erhält eine Signatur im Header 
                    <code className="bg-blue-100 px-1 rounded mx-1">X-Webhook-Signature</code>
                    zur Verifizierung. Das Secret wird nach der Erstellung angezeigt.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleCreateWebhook}
                    disabled={creating}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creating ? 'Erstelle...' : 'Erstellen'}
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewWebhookUrl('');
                      setSelectedEvents([]);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Webhooks List */}
          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-gray-500">Lade...</div>
            ) : webhooks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Noch keine Webhooks erstellt
              </div>
            ) : (
              webhooks.map((webhook) => (
                <div
                  key={webhook.id}
                  className="p-4 border border-gray-200 rounded-lg hover:border-gray-300"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded break-all">
                          {webhook.url}
                        </code>
                        {webhook.active ? (
                          <span className="flex items-center text-xs text-green-600">
                            <CheckCircle size={14} className="mr-1" />
                            Aktiv
                          </span>
                        ) : (
                          <span className="flex items-center text-xs text-gray-400">
                            <AlertCircle size={14} className="mr-1" />
                            Inaktiv
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-gray-600 mb-2">
                        <strong>Events:</strong>{' '}
                        {webhook.events.map(e => (
                          <span key={e} className="inline-block bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs mr-1">
                            {e}
                          </span>
                        ))}
                      </div>

                      <div className="text-xs text-gray-500">
                        <strong>Secret:</strong> <code className="bg-gray-100 px-1 rounded">{webhook.secret?.substring(0, 16)}...</code>
                      </div>

                      <div className="text-xs text-gray-400 mt-2">
                        Erstellt: {new Date(webhook.created_at).toLocaleDateString('de-DE')}
                        {webhook.last_triggered_at && (
                          <span className="ml-3">
                            Zuletzt ausgelöst: {new Date(webhook.last_triggered_at).toLocaleDateString('de-DE')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleTestWebhook(webhook.id)}
                        disabled={testingWebhook === webhook.id}
                        className="px-3 py-1 text-sm border border-blue-500 text-blue-600 rounded hover:bg-blue-50 disabled:opacity-50"
                      >
                        {testingWebhook === webhook.id ? 'Teste...' : 'Testen'}
                      </button>
                      <button
                        onClick={() => handleDeleteWebhook(webhook.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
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

export default WebhooksPanel;
