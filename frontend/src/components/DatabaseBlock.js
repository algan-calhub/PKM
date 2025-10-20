import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Settings, GripVertical, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import PropertyManager from './database/PropertyManager';
import TableView from './database/TableView';
import BoardView from './database/BoardView';
import ListView from './database/ListView';
import GalleryView from './database/GalleryView';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { api } from '../App';
import { toast } from 'sonner';

const DatabaseBlock = ({ block, pageId, onUpdate, onDelete, onDragStart, onDrop }) => {
  const [currentView, setCurrentView] = useState(block.database_config?.views?.[0] || null);
  const [pages, setPages] = useState([]);
  const [showPropertyManager, setShowPropertyManager] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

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
        ]}
      ],
      views: [
        { id: 'view_1', name: 'Tabelle', type: 'table' },
        { id: 'view_2', name: 'Board', type: 'board', group_by: 'prop_2' },
      ],
      page_ids: []
    };
    onUpdate(block.id, { database_config: defaultConfig });
    return <div className="p-4 text-gray-400">Initialisiere Datenbank...</div>;
  }

  return (
    <div 
      className={`my-4 group ${isDragOver ? 'border-t-2 border-blue-500' : ''}`}
      data-block-id={block.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <div 
            className="p-1 hover:bg-gray-200 rounded cursor-move opacity-0 group-hover:opacity-100"
            draggable
            onDragStart={handleDragStart}
          >
            <GripVertical size={14} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold">Datenbank</h3>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // Add new property directly
              const newProp = {
                id: `prop_${Date.now()}`,
                name: 'Neue Spalte',
                type: 'text'
              };
              const newProps = [...(block.database_config?.properties || []), newProp];
              updateDatabaseConfig({ ...block.database_config, properties: newProps });
              toast.success('Spalte hinzugefügt');
            }}
            data-testid="quick-add-column"
          >
            <Plus size={16} className="mr-1" />
            Spalte
          </Button>
          <Dialog open={showPropertyManager} onOpenChange={setShowPropertyManager}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                data-testid="manage-properties-button"
              >
                <Settings size={16} className="mr-2" />
                Einstellungen
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Datenbank verwalten</DialogTitle>
              </DialogHeader>
              <PropertyManager
                database={{ properties: block.database_config.properties, views: block.database_config.views }}
                onUpdateProperties={(props) => updateDatabaseConfig({ ...block.database_config, properties: props })}
                onUpdateViews={(views) => updateDatabaseConfig({ ...block.database_config, views })}
              />
            </DialogContent>
          </Dialog>
          <Button onClick={addPage} size="sm">Neue Zeile</Button>
        </div>
      </div>

      {block.database_config.views && block.database_config.views.length > 0 && (
        <Tabs value={currentView?.id} onValueChange={(viewId) => {
          const view = block.database_config.views.find(v => v.id === viewId);
          setCurrentView(view);
        }}>
          <TabsList className="mb-4">
            {block.database_config.views.map(view => (
              <TabsTrigger key={view.id} value={view.id}>
                {view.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {currentView && (
        <>
          {currentView.type === 'table' && (
            <TableView
              database={{ properties: block.database_config.properties }}
              pages={pages}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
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
        </>
      )}
    </div>
  );
};

export default DatabaseBlock;
