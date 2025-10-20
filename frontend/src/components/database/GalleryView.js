import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';

const GalleryView = ({ database, pages, onUpdateProperty, onDeletePage }) => {
  const navigate = useNavigate();
  const titleProperty = database.properties.find((p) => p.type === 'title');

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="gallery-view">
      {pages.map((page) => (
        <div
          key={page.id}
          onClick={() => navigate(`/page/${page.id}`)}
          className="border border-gray-200 rounded-lg overflow-hidden hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer group"
          data-testid={`gallery-card-${page.id}`}
        >
          {/* Cover Image Placeholder */}
          <div className="h-32 bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          
          <div className="p-3">
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-medium text-gray-900 text-sm truncate flex-1">
                {page.properties?.[titleProperty?.name] || 'Unbenannt'}
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePage(page.id);
                }}
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={12} className="text-red-600" />
              </Button>
            </div>
            
            <div className="space-y-1">
              {database.properties
                .filter((p) => p.type !== 'title')
                .slice(0, 2)
                .map((property) => {
                  const value = page.properties?.[property.name];
                  if (!value) return null;
                  return (
                    <div key={property.id} className="text-xs text-gray-600 truncate">
                      <span className="font-medium">{property.name}:</span> {String(value)}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      ))}
      {pages.length === 0 && (
        <div className="col-span-full text-center py-12 text-gray-400">
          <p>Keine Einträge vorhanden</p>
        </div>
      )}
    </div>
  );
};

export default GalleryView;
