import { useState, useEffect } from 'react';
import { 
  Trash2, 
  ArchiveRestore, 
  Clock, 
  FileText, 
  FolderIcon, 
  Layers,
  X,
  AlertCircle 
} from 'lucide-react';
import { api } from '../App';
import { toast } from 'sonner';
import { Button } from './ui/button';

const TrashPanel = ({ isOpen, onClose }) => {
  const [trashItems, setTrashItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchTrashItems = async () => {
    setLoading(true);
    try {
      const response = await api.get('/trash');
      setTrashItems(response.data);
    } catch (error) {
      console.error('Failed to fetch trash items:', error);
      toast.error('Fehler beim Laden des Papierkorbs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTrashItems();
    }
  }, [isOpen]);

  const getItemIcon = (itemType) => {
    switch (itemType) {
      case 'page': return <FileText size={16} className="text-gray-500" />;
      case 'folder': return <FolderIcon size={16} className="text-yellow-600" />;
      case 'project': return <Layers size={16} className="text-blue-600" />;
      default: return <FileText size={16} className="text-gray-500" />;
    }
  };

  const getTimeRemaining = (expiresAt) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) return 'Abgelaufen';
    
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (diffDays > 0) {
      return `${diffDays}d ${diffHours}h verbleibend`;
    } else if (diffHours > 0) {
      return `${diffHours}h verbleibend`;
    } else {
      return 'Weniger als 1h verbleibend';
    }
  };

  const restoreItem = async (trashId, itemName) => {
    try {
      await api.post(`/trash/${trashId}/restore`);
      toast.success(`${itemName} wiederhergestellt`);
      fetchTrashItems();
    } catch (error) {
      console.error('Failed to restore item:', error);
      toast.error('Fehler beim Wiederherstellen');
    }
  };

  const permanentlyDelete = async (trashId, itemName) => {
    if (!window.confirm(`"${itemName}" endgültig löschen? Diese Aktion kann nicht rückgängig gemacht werden.`)) {
      return;
    }
    
    try {
      await api.delete(`/trash/${trashId}`);
      toast.success(`${itemName} endgültig gelöscht`);
      fetchTrashItems();
    } catch (error) {
      console.error('Failed to permanently delete item:', error);
      toast.error('Fehler beim endgültigen Löschen');
    }
  };

  const getFormattedDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('de-DE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Trash2 size={20} className="text-red-600" />
            <h2 className="text-xl font-semibold text-gray-900">Papierkorb</h2>
            <span className="text-sm text-gray-500">({trashItems.length} Elemente)</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-md"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="text-gray-500 mt-2">Lade Papierkorb...</p>
            </div>
          ) : trashItems.length === 0 ? (
            <div className="text-center py-12">
              <Trash2 size={48} className="text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Papierkorb ist leer</h3>
              <p className="text-gray-500">Gelöschte Elemente erscheinen hier und werden automatisch nach 30 Tagen entfernt.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {trashItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  {/* Item Info */}
                  <div className="flex items-center space-x-3 flex-1">
                    {getItemIcon(item.item_type)}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {item.item_name}
                      </h4>
                      <div className="flex items-center space-x-4 mt-1">
                        <span className="text-xs text-gray-500 capitalize">
                          {item.item_type === 'page' ? 'Seite' : 
                           item.item_type === 'folder' ? 'Ordner' : 'Projekt'}
                        </span>
                        <span className="text-xs text-gray-500">
                          Gelöscht: {getFormattedDate(item.deleted_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Time Remaining */}
                  <div className="flex items-center space-x-2 mr-4">
                    <Clock size={14} className="text-gray-400" />
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {getTimeRemaining(item.expires_at)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => restoreItem(item.id, item.item_name)}
                      className="text-green-600 border-green-600 hover:bg-green-50"
                    >
                      <ArchiveRestore size={14} className="mr-1" />
                      Wiederherstellen
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => permanentlyDelete(item.id, item.item_name)}
                      className="text-red-600 border-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} className="mr-1" />
                      Endgültig löschen
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {trashItems.length > 0 && (
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <AlertCircle size={16} />
              <span>Elemente werden automatisch nach 30 Tagen endgültig gelöscht</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (window.confirm('Alle Elemente im Papierkorb endgültig löschen?')) {
                  // TODO: Implement bulk delete
                  toast.info('Bulk-Delete noch nicht implementiert');
                }
              }}
            >
              Papierkorb leeren
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrashPanel;