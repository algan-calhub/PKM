import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Trash2, FileText } from 'lucide-react';

const ListView = ({ database, pages, onUpdateProperty, onDeletePage }) => {
  const navigate = useNavigate();
  const titleProperty = database.properties.find((p) => p.type === 'title');

  return (
    <div className="space-y-2" data-testid="list-view">
      {pages.map((page) => (
        <div
          key={page.id}
          onClick={() => navigate(`/page/${page.id}`)}
          className="border border-gray-200 rounded-lg p-4 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
          data-testid={`list-item-${page.id}`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <FileText size={20} className="text-gray-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-gray-900">
                  {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                </h4>
                <div className="mt-2 space-y-1">
                  {database.properties
                    .filter((p) => p.type !== 'title')
                    .slice(0, 3)
                    .map((property) => {
                      const value = page.properties?.[property.name];
                      if (!value) return null;
                      return (
                        <div key={property.id} className="text-sm text-gray-600">
                          <span className="font-medium">{property.name}:</span> {String(value)}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDeletePage(page.id);
              }}
              className="opacity-0 group-hover:opacity-100"
            >
              <Trash2 size={14} className="text-red-600" />
            </Button>
          </div>
        </div>
      ))}
      {pages.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <p>Keine Einträge vorhanden</p>
        </div>
      )}
    </div>
  );
};

export default ListView;
