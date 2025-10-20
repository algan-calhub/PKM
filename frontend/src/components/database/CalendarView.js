import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

const CalendarView = ({ database, pages, view, onUpdateProperty, onDeletePage }) => {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // month, week, day
  
  const dateProperty = database.properties.find(p => p.type === 'date');
  const titleProperty = database.properties.find(p => p.type === 'title');
  
  if (!dateProperty) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>Kalender-Ansicht benötigt eine Datums-Eigenschaft.</p>
      </div>
    );
  }
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startingDayOfWeek = firstDay.getDay();
  const daysInMonth = lastDay.getDate();
  
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1));
  };
  
  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1));
  };
  
  const getPagesForDate = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return pages.filter(page => {
      const pageDate = page.properties?.[dateProperty.name];
      if (!pageDate) return false;
      return pageDate.startsWith(dateStr);
    });
  };
  
  const weeks = [];
  let week = [];
  
  // Add empty cells for days before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    week.push(null);
  }
  
  // Add days of month
  for (let day = 1; day <= daysInMonth; day++) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  
  // Add remaining empty cells
  if (week.length > 0) {
    while (week.length < 7) {
      week.push(null);
    }
    weeks.push(week);
  }
  
  const monthName = currentDate.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  
  return (
    <div data-testid="calendar-view">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{monthName}</h3>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={prevMonth}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
            Heute
          </Button>
          <Button variant="outline" size="sm" onClick={nextMonth}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
      
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {/* Week days header */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'].map(day => (
            <div key={day} className="p-2 text-center text-sm font-semibold text-gray-600">
              {day}
            </div>
          ))}
        </div>
        
        {/* Calendar grid */}
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 border-b border-gray-200 last:border-b-0">
            {week.map((day, dayIdx) => {
              const dayPages = day ? getPagesForDate(day) : [];
              const isToday = day && 
                day === new Date().getDate() && 
                month === new Date().getMonth() && 
                year === new Date().getFullYear();
              
              return (
                <div 
                  key={dayIdx} 
                  className={`min-h-[100px] p-2 border-r border-gray-200 last:border-r-0 ${
                    !day ? 'bg-gray-50' : 'bg-white hover:bg-gray-50'
                  }`}
                >
                  {day && (
                    <>
                      <div className={`text-sm font-medium mb-1 ${
                        isToday ? 'bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center' : 'text-gray-700'
                      }`}>
                        {day}
                      </div>
                      <div className="space-y-1">
                        {dayPages.map(page => (
                          <div
                            key={page.id}
                            onClick={() => navigate(`/page/${page.id}`)}
                            className="text-xs bg-blue-50 border border-blue-200 rounded px-2 py-1 cursor-pointer hover:bg-blue-100 truncate"
                          >
                            {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CalendarView;
