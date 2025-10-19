import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import {
  Plus,
  FileText,
  Table,
  LogOut,
  Search,
  ChevronRight,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

const WorkspacePage = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [databases, setDatabases] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
      toast.error('Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <div className="w-64 border-r border-gray-200 flex flex-col bg-gray-50">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-semibold text-sm">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="font-semibold text-gray-900">{user.username}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              data-testid="logout-button"
              className="h-8 w-8 p-0"
            >
              <LogOut size={16} />
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <Input
              type="text"
              placeholder="Suchen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="search-input"
              className="pl-9 bg-white"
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
                  data-testid="create-page-button"
                  className="h-6 w-6 p-0"
                >
                  <Plus size={14} />
                </Button>
              </div>
              <div className="space-y-0.5">
                {filteredPages.map((page) => (
                  <div
                    key={page.id}
                    data-testid={`page-item-${page.id}`}
                    onClick={() => navigate(`/page/${page.id}`)}
                    className="group flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-gray-200 cursor-pointer transition-colors"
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
                          data-testid={`delete-page-${page.id}`}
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
                  data-testid="create-database-button"
                  className="h-6 w-6 p-0"
                >
                  <Plus size={14} />
                </Button>
              </div>
              <div className="space-y-0.5">
                {filteredDatabases.map((db) => (
                  <div
                    key={db.id}
                    data-testid={`database-item-${db.id}`}
                    onClick={() => navigate(`/database/${db.id}`)}
                    className="group flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-gray-200 cursor-pointer transition-colors"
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
                          data-testid={`delete-database-${db.id}`}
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-2xl text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl mb-6 shadow-lg">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Willkommen in Ihrem Workspace
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Erstellen Sie Seiten, Datenbanken und organisieren Sie Ihre Arbeit wie mit Notion.
          </p>
          <div className="flex justify-center space-x-4">
            <Button
              onClick={createPage}
              data-testid="hero-create-page"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
            >
              <Plus size={20} className="mr-2" />
              Neue Seite
            </Button>
            <Button
              onClick={createDatabase}
              data-testid="hero-create-database"
              variant="outline"
              className="px-6 py-3 rounded-lg font-medium border-2 border-gray-300 hover:border-gray-400 transition-all"
            >
              <Table size={20} className="mr-2" />
              Neue Datenbank
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspacePage;
