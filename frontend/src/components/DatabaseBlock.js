import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Settings, GripVertical, Plus, Trash2, MoreHorizontal } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import PropertyManager from './database/PropertyManager';
import TableView from './database/TableView';
import BoardView from './database/BoardView';
import ListView from './database/ListView';
import GalleryView from './database/GalleryView';
import TimelineView from './database/TimelineView';
import CalendarView from './database/CalendarView';
import { api } from '../App';
import { toast } from 'sonner';

const DatabaseBlock = ({ block, pageId, onUpdate, onDelete, onDragStart, onDrop }) => {
  const [currentView, setCurrentView] = useState(block.database_config?.views?.[0] || null);
  const [pages, setPages] = useState([]);
  const [showPropertyManager, setShowPropertyManager] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);

  const loadDatabasePages = async () => {
    try {
      const response = await api.get(`/pages?in_database=${block.id}`);
      setPages(response.data);
    } catch (error) {
      console.error('Failed to load database pages:', error);
    }
  };

  useEffect(() => {
    loadDatabasePages();
  }, [block.id]);

  const addPage = async () => {
    try {
      const titleProp = block.database_config?.properties?.find(p => p.type === 'title');
      
      // Create a page with initial block
      const response = await api.post('/pages', {
        title: '',
        in_database: block.id,
        properties: titleProp ? { [titleProp.name]: 'Unbenannt' } : { 'Name': 'Unbenannt' },
      });
      
      setPages([...pages, response.data]);
      toast.success('Zeile hinzugefügt');
    } catch (error) {
      console.error('Failed to add page:', error);
      toast.error('Fehler beim Hinzufügen');
    }
  };

  const updateDatabaseConfig = async (newConfig) => {
    try {
      await onUpdate(block.id, { database_config: newConfig });
      toast.success('Datenbank aktualisiert');
      setShowPropertyManager(false);
    } catch (error) {
      console.error('Failed to update database:', error);
      toast.error('Fehler beim Aktualisieren');
    }
  };

  const updatePageProperty = async (pageId, propertyName, value) => {
    try {
      const page = pages.find(p => p.id === pageId);
      const updatedProperties = { ...page.properties, [propertyName]: value };
      await api.patch(`/pages/${pageId}`, { properties: updatedProperties });
      setPages(pages.map(p => p.id === pageId ? { ...p, properties: updatedProperties } : p));
    } catch (error) {
      console.error('Failed to update property:', error);
      toast.error('Fehler beim Aktualisieren');
    }
  };

  const deletePage = async (pageId) => {
    try {
      await api.delete(`/pages/${pageId}`);
      setPages(pages.filter(p => p.id !== pageId));
      toast.success('Zeile gelöscht');
    } catch (error) {
      console.error('Failed to delete page:', error);
    }
  };
  
  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) onDragStart();
  };
  
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };
  
  const handleDragLeave = () => {
    setIsDragOver(false);
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (onDrop) onDrop();
  };

  if (!block.database_config) {
    // Initialize database config
    const defaultConfig = {
      properties: [
        { id: 'prop_1', name: 'Name', type: 'title' },
        { id: 'prop_2', name: 'Status', type: 'status', options: [
          { name: 'Not Started', color: 'gray' },
          { name: 'In Progress', color: 'blue' },
          { name: 'Done', color: 'green' },
        ]},
        { id: 'prop_3', name: 'Datum', type: 'date' }
      ],
      views: [
        { id: 'view_1', name: 'Tabelle', type: 'table' },
        { id: 'view_2', name: 'Board', type: 'board', group_by: 'prop_2' },
        { id: 'view_3', name: 'Liste', type: 'list' },
        { id: 'view_4', name: 'Galerie', type: 'gallery' },
        { id: 'view_5', name: 'Timeline', type: 'timeline' },
        { id: 'view_6', name: 'Kalender', type: 'calendar' },
      ],
      page_ids: []
    };
    onUpdate(block.id, { database_config: defaultConfig });
    return <div className="p-4 text-gray-400">Initialisiere Datenbank...</div>;
  }

  return (
    <div 
      className={`relative my-4 border rounded-lg p-4 bg-white shadow-sm group ${isDragOver ? 'border-t-2 border-blue-500' : ''}`}
      data-block-id={block.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Controls - positioned absolutely like normal blocks */}
      <div className="absolute -left-12 top-1 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <div 
          className="p-1 hover:bg-gray-200 rounded cursor-move"
          draggable
          onDragStart={handleDragStart}
        >
          <GripVertical size={14} className="text-gray-400" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 hover:bg-gray-200 rounded">
              <MoreHorizontal size={14} className="text-gray-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={onDelete} className="text-red-600">
              <Trash2 size={16} className="mr-2" />
              Datenbank löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          {editingTitle ? (
            <input
              autoFocus
              type="text"
              defaultValue={block.database_config?.name || 'Datenbank'}
              onBlur={(e) => {
                updateDatabaseConfig({ ...block.database_config, name: e.target.value });
                setEditingTitle(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.target.blur();
                }
              }}
              className="text-lg font-semibold text-gray-700 bg-transparent border-b-2 border-blue-500 outline-none px-1"
            />
          ) : (
            <h3 
              className="text-lg font-semibold text-gray-700 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
              onClick={() => setEditingTitle(true)}
            >
              {block.database_config?.name || 'Datenbank'}
            </h3>
          )}
        </div>
      </div>

      {block.database_config.views && block.database_config.views.length > 0 && (
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
          <div className="flex items-center space-x-1">
            {block.database_config.views.map(view => (
              <button
                key={view.id}
                onClick={() => setCurrentView(view)}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  currentView?.id === view.id
                    ? 'bg-gray-100 text-gray-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {view.name}
              </button>
            ))}
            <Dialog open={showPropertyManager} onOpenChange={setShowPropertyManager}>
              <DialogTrigger asChild>
                <button className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-md ml-2">
                  <Settings size={16} />
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Datenbank-Einstellungen</DialogTitle>
                </DialogHeader>
                <PropertyManager
                  database={{ properties: block.database_config.properties, views: block.database_config.views }}
                  onUpdateProperties={(props) => updateDatabaseConfig({ ...block.database_config, properties: props })}
                  onUpdateViews={(views) => updateDatabaseConfig({ ...block.database_config, views })}
                />
              </DialogContent>
            </Dialog>
            <button 
              onClick={async () => {
                if (window.confirm('Gesamte Datenbank löschen? Alle Einträge gehen unwiderruflich verloren.')) {
                  try {
                    // Delete all pages in this database
                    for (const page of pages) {
                      await api.delete(`/pages/${page.id}`);
                    }
                    // Delete the database block itself
                    onDelete();
                    toast.success('Datenbank gelöscht');
                  } catch (error) {
                    console.error('Failed to delete database:', error);
                    toast.error('Fehler beim Löschen der Datenbank');
                  }
                }
              }}
              className="opacity-0 group-hover:opacity-100 p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-opacity ml-2"
              title="Datenbank komplett löschen"
            >
              <Trash2 size={16} />
            </button>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <span>{pages.length} Einträge</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={addPage}
              className="h-7 px-2 text-xs"
            >
              <Plus size={14} className="mr-1" />
              Neu
            </Button>
          </div>
        </div>
      )}

      {currentView && (
        <>
          {currentView.type === 'table' && (
            <TableView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
              onUpdateDatabase={(updatedDb) => updateDatabaseConfig({ ...block.database_config, properties: updatedDb.properties })}
            />
          )}
          {currentView.type === 'board' && (
            <BoardView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              view={currentView}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
              onUpdateView={(updatedView) => {
                const newViews = block.database_config.views.map(v => v.id === updatedView.id ? updatedView : v);
                updateDatabaseConfig({ ...block.database_config, views: newViews });
              }}
            />
          )}
          {currentView.type === 'list' && (
            <ListView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
          {currentView.type === 'gallery' && (
            <GalleryView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
          {currentView.type === 'timeline' && (
            <TimelineView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              view={currentView}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
          {currentView.type === 'calendar' && (
            <CalendarView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              view={currentView}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
        </>
      )}
    </div>
  );
};

export default DatabaseBlock;
