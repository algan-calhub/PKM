import { useState, useEffect } from 'react';
import { api } from '../App';
import { Button } from './ui/button';
import { Clock, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';

const VersionHistory = ({ pageId }) => {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen && pageId) {
      fetchVersions();
    }
  }, [isOpen, pageId]);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/pages/${pageId}/versions`);
      setVersions(response.data);
    } catch (error) {
      console.error('Failed to fetch versions:', error);
      toast.error('Fehler beim Laden der Versionen');
    } finally {
      setLoading(false);
    }
  };

  const createVersion = async () => {
    try {
      await api.post(`/pages/${pageId}/versions`);
      toast.success('Version gespeichert');
      fetchVersions();
    } catch (error) {
      console.error('Failed to create version:', error);
      toast.error('Fehler beim Erstellen der Version');
    }
  };

  const restoreVersion = async (versionId, versionNumber) => {
    if (!window.confirm(`Version ${versionNumber} wiederherstellen? Die aktuelle Version wird automatisch gespeichert.`)) {
      return;
    }

    try {
      await api.post(`/pages/${pageId}/restore/${versionId}`);
      toast.success('Version wiederhergestellt');
      setIsOpen(false);
      // Reload page to show restored content
      window.location.reload();
    } catch (error) {
      console.error('Failed to restore version:', error);
      toast.error('Fehler beim Wiederherstellen');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Gerade eben';
    if (diffMins < 60) return `Vor ${diffMins} Minute${diffMins > 1 ? 'n' : ''}`;
    if (diffHours < 24) return `Vor ${diffHours} Stunde${diffHours > 1 ? 'n' : ''}`;
    if (diffDays < 7) return `Vor ${diffDays} Tag${diffDays > 1 ? 'en' : ''}`;
    
    return date.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" title="Versionsverlauf">
          <Clock size={16} className="mr-2" />
          Versionen
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center">
              <Clock size={20} className="mr-2" />
              Versionsverlauf
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={createVersion}
              className="ml-4"
            >
              Aktuelle Version speichern
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Clock size={48} className="mx-auto mb-4 opacity-50" />
              <p>Noch keine gespeicherten Versionen</p>
              <p className="text-sm mt-2">Erstellen Sie eine Version, um Änderungen nachzuverfolgen</p>
            </div>
          ) : (
            <div className="space-y-3">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-blue-400 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="font-semibold text-gray-900">
                          Version {version.version_number}
                        </span>
                        <span className="text-sm text-gray-500">
                          {formatDate(version.created_at)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700 font-medium mb-2">
                        {version.title || 'Unbenannte Seite'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {version.content_snapshot?.blocks?.length || 0} Blöcke
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => restoreVersion(version.id, version.version_number)}
                      className="ml-4"
                    >
                      <RotateCcw size={14} className="mr-2" />
                      Wiederherstellen
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VersionHistory;
