import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Plus,
  Settings,
  Table as TableIcon,
  Kanban,
  Calendar as CalendarIcon,
  MoreHorizontal,
  Trash2,
  Edit2,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import TableView from '../components/database/TableView';
import BoardView from '../components/database/BoardView';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';

const DatabasePage = ({ user, onLogout }) => {
  const { databaseId } = useParams();
  const navigate = useNavigate();
  const [database, setDatabase] = useState(null);
  const [pages, setPages] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState(null);

  useEffect(() => {
    fetchDatabase();
  }, [databaseId]);

  const fetchDatabase = async () => {
    try {
      const [dbRes, pagesRes] = await Promise.all([
        api.get(`/databases/${databaseId}`),
        api.get(`/databases/${databaseId}/pages`),
      ]);
      setDatabase(dbRes.data);
      setTitle(dbRes.data.title);
      setPages(pagesRes.data);
      if (dbRes.data.views.length > 0) {
        setCurrentView(dbRes.data.views[0]);
      }
    } catch (error) {
      console.error('Failed to fetch database:', error);
      toast.error('Fehler beim Laden der Datenbank');
    } finally {
      setLoading(false);
    }
  };

  const updateTitle = async () => {
    if (title !== database.title) {
      try {
        await api.patch(`/databases/${databaseId}`, { title });
        toast.success('Titel aktualisiert');
      } catch (error) {
        console.error('Failed to update title:', error);
        toast.error('Fehler beim Aktualisieren des Titels');
      }
    }
  };

  const addPage = async () => {
    try {
      const response = await api.post('/pages', {
        title: 'Unbenannt',
        database_id: databaseId,
        properties: {},
      });
      setPages([...pages, response.data]);
      toast.success('Seite hinzugefügt');
    } catch (error) {
      console.error('Failed to add page:', error);
      toast.error('Fehler beim Hinzufügen der Seite');
    }
  };

  const deletePage = async (pageId) => {
    if (!window.confirm('Möchten Sie diese Seite wirklich löschen?')) return;

    try {
      await api.delete(`/pages/${pageId}`);
      setPages(pages.filter((p) => p.id !== pageId));
      toast.success('Seite gelöscht');
    } catch (error) {
      console.error('Failed to delete page:', error);
      toast.error('Fehler beim Löschen der Seite');
    }
  };

  const updatePageProperty = async (pageId, propertyName, value) => {
    try {
      const page = pages.find((p) => p.id === pageId);
      const updatedProperties = {
        ...page.properties,
        [propertyName]: value,
      };

      await api.patch(`/pages/${pageId}`, { properties: updatedProperties });

      setPages(
        pages.map((p) =>
          p.id === pageId ? { ...p, properties: updatedProperties } : p
        )
      );
    } catch (error) {
      console.error('Failed to update property:', error);
      toast.error('Fehler beim Aktualisieren der Eigenschaft');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!database) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Datenbank nicht gefunden</p>
          <Button onClick={() => navigate('/')}>Zurück zum Workspace</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white">
      <Sidebar user={user} onLogout={onLogout} currentDatabaseId={databaseId} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-gray-200 bg-white px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/')}
              data-testid="back-to-workspace"
              size="sm"
            >
              <ArrowLeft size={16} className="mr-2" />
              Zurück
            </Button>
            <Button
              onClick={addPage}
              data-testid="add-database-page"
              className="bg-blue-600 hover:bg-blue-700 text-white"
              size="sm"
            >
              <Plus size={16} className="mr-2" />
              Neue Zeile
            </Button>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={updateTitle}
            placeholder="Unbenannte Datenbank"
            data-testid="database-title-input"
            className="text-4xl font-bold w-full outline-none mb-4 placeholder-gray-300"
          />

          {database.views.length > 0 && (
            <Tabs value={currentView?.id} onValueChange={(viewId) => {
              const view = database.views.find(v => v.id === viewId);
              setCurrentView(view);
            }}>
              <TabsList>
                {database.views.map((view) => (
                  <TabsTrigger
                    key={view.id}
                    value={view.id}
                    data-testid={`view-tab-${view.type}`}
                  >
                    {view.type === 'table' && <TableIcon size={16} className="mr-2" />}
                    {view.type === 'board' && <Kanban size={16} className="mr-2" />}
                    {view.name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>

        <div className="flex-1 overflow-auto p-8">
          {currentView?.type === 'table' && (
            <TableView
              database={database}
              pages={pages}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
          {currentView?.type === 'board' && (
            <BoardView
              database={database}
              pages={pages}
              view={currentView}
              onUpdateProperty={updatePageProperty}
              onDeletePage={deletePage}
            />
          )}
          {!currentView && (
            <div className="text-center text-gray-500 py-12">
              <p>Keine Ansicht ausgewählt</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DatabasePage;
