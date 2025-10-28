import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { Plus, FileText, Table } from 'lucide-react';
import Sidebar from '../components/SidebarNew';
import { useState, useEffect } from 'react';

const WorkspacePage = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      const response = await api.get('/pages');
      setPages(response.data);
    } catch (error) {
      console.error('Failed to fetch pages:', error);
    }
  };

  const createPage = async () => {
    try {
      const response = await api.post('/pages', {
        title: 'Unbenannte Seite',
      });
      const newPage = response.data;
      navigate(`/page/${newPage.id}`);
      toast.success('Seite erstellt');
    } catch (error) {
      console.error('Failed to create page:', error);
      toast.error('Fehler beim Erstellen der Seite');
    }
  };

  return (
    <div className="flex h-screen bg-white">
      <Sidebar user={user} onLogout={onLogout} />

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
            Erstellen Sie Seiten und arbeiten Sie wie in Notion. Fügen Sie Tabellen, Kanban-Boards und mehr direkt in Ihre Seiten ein.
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
          </div>

          {pages.length > 0 && (
            <div className="mt-12">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                Zuletzt bearbeitet
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {pages.slice(0, 4).map((page) => (
                  <div
                    key={page.id}
                    onClick={() => navigate(`/page/${page.id}`)}
                    className="bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer text-left"
                  >
                    <div className="flex items-start space-x-3">
                      <FileText size={20} className="text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">
                          {page.title || 'Unbenannt'}
                        </h4>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(page.updated_at).toLocaleDateString('de-DE')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkspacePage;
