import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { toast } from 'sonner';
import {
  Plus,
  FileText,
  Table,
  LogOut,
  Search,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const Sidebar = ({ user, onLogout, currentPageId, currentDatabaseId }) => {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [databases, setDatabases] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pagesRes, dbsRes] = await Promise.all([
        api.get('/pages'),
        api.get('/databases'),
      ]);
      setPages(pagesRes.data);
      setDatabases(dbsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const createPage = async () => {
    try {
      const response = await api.post('/pages', {
        title: 'Unbenannte Seite',
      });
      const newPage = response.data;
      setPages([...pages, newPage]);
      navigate(`/page/${newPage.id}`);
      toast.success('Seite erstellt');
    } catch (error) {
      console.error('Failed to create page:', error);
      toast.error('Fehler beim Erstellen der Seite');
    }
  };

  const createDatabase = async () => {
    try {
      const response = await api.post('/databases', {
        title: 'Unbenannte Datenbank',
      });
      const newDb = response.data;
      setDatabases([...databases, newDb]);
      navigate(`/database/${newDb.id}`);
      toast.success('Datenbank erstellt');
    } catch (error) {
      console.error('Failed to create database:', error);
      toast.error('Fehler beim Erstellen der Datenbank');
    }
  };

  const deletePage = async (pageId, e) => {
    e.stopPropagation();
    if (!window.confirm('Möchten Sie diese Seite wirklich löschen?')) return;

    try {
      await api.delete(`/pages/${pageId}`);
      setPages(pages.filter((p) => p.id !== pageId));
      if (currentPageId === pageId) {
        navigate('/');
      }
      toast.success('Seite gelöscht');
    } catch (error) {
      console.error('Failed to delete page:', error);
      toast.error('Fehler beim Löschen der Seite');
    }
  };

  const deleteDatabase = async (dbId, e) => {
    e.stopPropagation();
    if (!window.confirm('Möchten Sie diese Datenbank wirklich löschen?')) return;

    try {
      await api.delete(`/databases/${dbId}`);
      setDatabases(databases.filter((db) => db.id !== dbId));
      if (currentDatabaseId === dbId) {
        navigate('/');
      }
      toast.success('Datenbank gelöscht');
    } catch (error) {
      console.error('Failed to delete database:', error);
      toast.error('Fehler beim Löschen der Datenbank');
    }
  };

  const filteredPages = pages.filter((page) =>
    page.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDatabases = databases.filter((db) =>
    db.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-64 border-r border-gray-200 flex flex-col bg-gray-50">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user.username.charAt(0).toUpperCase()}
              </span>
            </div>
            <span className="font-semibold text-gray-900 text-sm truncate">
              {user.username}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            data-testid="sidebar-logout-button"
            className="h-8 w-8 p-0"
          >
            <LogOut size={16} />
          </Button>
        </div>

        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={16}
          />
          <Input
            type="text"
            placeholder="Suchen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="sidebar-search-input"
            className="pl-9 bg-white text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2">
                Seiten
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={createPage}
                data-testid="sidebar-create-page-button"
                className="h-6 w-6 p-0"
              >
                <Plus size={14} />
              </Button>
            </div>
            <div className="space-y-0.5">
              {filteredPages.map((page) => (
                <div
                  key={page.id}
                  data-testid={`sidebar-page-item-${page.id}`}
                  onClick={() => navigate(`/page/${page.id}`)}
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-gray-200 cursor-pointer transition-colors ${
                    currentPageId === page.id ? 'bg-gray-200' : ''
                  }`}
                >
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    <FileText size={16} className="text-gray-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700 truncate">
                      {page.title || 'Unbenannt'}
                    </span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-300 rounded transition-opacity">
                        <MoreHorizontal size={14} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => deletePage(page.id, e)}
                        data-testid={`sidebar-delete-page-${page.id}`}
                        className="text-red-600"
                      >
                        <Trash2 size={14} className="mr-2" />
                        Löschen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
              {filteredPages.length === 0 && (
                <p className="text-xs text-gray-400 px-2 py-2">Keine Seiten</p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-2">
                Datenbanken
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={createDatabase}
                data-testid="sidebar-create-database-button"
                className="h-6 w-6 p-0"
              >
                <Plus size={14} />
              </Button>
            </div>
            <div className="space-y-0.5">
              {filteredDatabases.map((db) => (
                <div
                  key={db.id}
                  data-testid={`sidebar-database-item-${db.id}`}
                  onClick={() => navigate(`/database/${db.id}`)}
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-gray-200 cursor-pointer transition-colors ${
                    currentDatabaseId === db.id ? 'bg-gray-200' : ''
                  }`}
                >
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    <Table size={16} className="text-gray-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700 truncate">
                      {db.title || 'Unbenannt'}
                    </span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-300 rounded transition-opacity">
                        <MoreHorizontal size={14} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => deleteDatabase(db.id, e)}
                        data-testid={`sidebar-delete-database-${db.id}`}
                        className="text-red-600"
                      >
                        <Trash2 size={14} className="mr-2" />
                        Löschen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
              {filteredDatabases.length === 0 && (
                <p className="text-xs text-gray-400 px-2 py-2">Keine Datenbanken</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
