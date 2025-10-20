import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

const TimelineView = ({ database, pages, view, onUpdateProperty, onDeletePage }) => {
  const navigate = useNavigate();
  const [timeScale, setTimeScale] = useState('month'); // day, week, month, quarter, year
  
  // Find date property to plot by
  const dateProperty = database.properties.find(p => p.type === 'date');
  const titleProperty = database.properties.find(p => p.type === 'title');
  
  if (!dateProperty) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>Timeline-Ansicht benötigt eine Datums-Eigenschaft.</p>
      </div>
    );
  }
  
  // Group pages by date
  const sortedPages = [...pages]
    .filter(page => page.properties?.[dateProperty.name])
    .sort((a, b) => {
      const dateA = new Date(a.properties[dateProperty.name]);
      const dateB = new Date(b.properties[dateProperty.name]);
      return dateA - dateB;
    });
  
  const getMonthYear = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  };
  
  const groupedByMonth = sortedPages.reduce((acc, page) => {
    const monthYear = getMonthYear(page.properties[dateProperty.name]);
    if (!acc[monthYear]) acc[monthYear] = [];
    acc[monthYear].push(page);
    return acc;
  }, {});
  
  return (
    <div data-testid="timeline-view">
      <div className="mb-4 flex items-center space-x-2">
        <span className="text-sm text-gray-600">Ansicht:</span>
        <select 
          value={timeScale} 
          onChange={(e) => setTimeScale(e.target.value)}
          className="text-sm border border-gray-300 rounded px-2 py-1"
        >
          <option value="day">Tag</option>
          <option value="week">Woche</option>
          <option value="month">Monat</option>
          <option value="quarter">Quartal</option>
          <option value="year">Jahr</option>
        </select>
      </div>
      
      <div className="space-y-6">
        {Object.entries(groupedByMonth).map(([monthYear, monthPages]) => (
          <div key={monthYear}>
            <h3 className="text-lg font-semibold mb-3 text-gray-700">{monthYear}</h3>
            <div className="relative pl-8 border-l-2 border-blue-200">
              {monthPages.map((page, idx) => (
                <div 
                  key={page.id} 
                  className="mb-4 relative"
                >
                  <div className="absolute -left-[33px] w-4 h-4 bg-blue-500 rounded-full border-2 border-white"></div>
                  <div 
                    onClick={() => navigate(`/page/${page.id}`)}
                    className="bg-white border border-gray-200 rounded-lg p-3 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                        </h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {new Date(page.properties[dateProperty.name]).toLocaleDateString('de-DE')}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePage(page.id);
                        }}
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 size={14} className="text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        {sortedPages.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p>Keine Einträge mit Datum vorhanden</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TimelineView;
