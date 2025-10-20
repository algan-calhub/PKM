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
  const day = currentDate.getDate();
  
  const getPagesForDate = (targetDate) => {
    const dateStr = targetDate.toISOString().split('T')[0];
    return pages.filter(page => {
      const pageDate = page.properties?.[dateProperty.name];
      if (!pageDate) return false;
      return pageDate.startsWith(dateStr);
    });
  };
  
  const navigatePrevious = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else if (viewMode === 'week') {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() - 7);
      setCurrentDate(newDate);
    } else {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() - 1);
      setCurrentDate(newDate);
    }
  };
  
  const navigateNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else if (viewMode === 'week') {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() + 7);
      setCurrentDate(newDate);
    } else {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() + 1);
      setCurrentDate(newDate);
    }
  };
  
  const getViewTitle = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    } else if (viewMode === 'week') {
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return `${startOfWeek.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })} - ${endOfWeek.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } else {
      return currentDate.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
  };
  
  // Render Month View
  const renderMonthView = () => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    const weeks = [];
    let week = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      week.push(null);
    }
    
    // Add days of month
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      week.push(dayNum);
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
    
    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {/* Week days header */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'].map(dayName => (
            <div key={dayName} className="p-2 text-center text-sm font-semibold text-gray-600">
              {dayName}
            </div>
          ))}
        </div>
        
        {/* Calendar grid */}
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 border-b border-gray-200 last:border-b-0">
            {week.map((dayNum, dayIdx) => {
              const targetDate = dayNum ? new Date(year, month, dayNum) : null;
              const dayPages = targetDate ? getPagesForDate(targetDate) : [];
              const isToday = dayNum && 
                dayNum === new Date().getDate() && 
                month === new Date().getMonth() && 
                year === new Date().getFullYear();
              
              return (
                <div 
                  key={dayIdx} 
                  className={`min-h-[100px] p-2 border-r border-gray-200 last:border-r-0 ${
                    !dayNum ? 'bg-gray-50' : 'bg-white hover:bg-gray-50'
                  }`}
                >
                  {dayNum && (
                    <>
                      <div className={`text-sm font-medium mb-1 ${
                        isToday ? 'bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center' : 'text-gray-700'
                      }`}>
                        {dayNum}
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
    );
  };
  
  // Render Week View
  const renderWeekView = () => {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDays.push(date);
    }
    
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {/* Days header */}
        <div className="grid grid-cols-8 bg-gray-50 border-b border-gray-200">
          <div className="p-2 text-center text-sm font-semibold text-gray-600 border-r">Zeit</div>
          {weekDays.map((date, idx) => {
            const isToday = date.toDateString() === new Date().toDateString();
            return (
              <div key={idx} className="p-2 text-center border-r last:border-r-0">
                <div className="text-xs text-gray-500">
                  {date.toLocaleDateString('de-DE', { weekday: 'short' })}
                </div>
                <div className={`text-sm font-semibold ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>
                  {date.getDate()}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Time grid */}
        <div className="max-h-[600px] overflow-y-auto">
          {hours.map(hour => (
            <div key={hour} className="grid grid-cols-8 border-b border-gray-100">
              <div className="p-2 text-xs text-gray-500 border-r bg-gray-50">
                {`${String(hour).padStart(2, '0')}:00`}
              </div>
              {weekDays.map((date, idx) => {
                const dayPages = getPagesForDate(date);
                return (
                  <div key={idx} className="p-1 min-h-[50px] border-r last:border-r-0 hover:bg-gray-50">
                    {hour === 0 && dayPages.map(page => (
                      <div
                        key={page.id}
                        onClick={() => navigate(`/page/${page.id}`)}
                        className="text-xs bg-blue-50 border border-blue-200 rounded px-2 py-1 mb-1 cursor-pointer hover:bg-blue-100 truncate"
                      >
                        {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };
  
  // Render Day View
  const renderDayView = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const dayPages = getPagesForDate(currentDate);
    
    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-200 p-3">
          <h3 className="text-sm font-semibold text-gray-700">
            {currentDate.toLocaleDateString('de-DE', { weekday: 'long' })}
          </h3>
        </div>
        
        <div className="max-h-[600px] overflow-y-auto">
          {hours.map(hour => (
            <div key={hour} className="flex border-b border-gray-100">
              <div className="w-20 p-2 text-xs text-gray-500 border-r bg-gray-50">
                {`${String(hour).padStart(2, '0')}:00`}
              </div>
              <div className="flex-1 p-2 min-h-[60px] hover:bg-gray-50">
                {hour === 0 && dayPages.map(page => (
                  <div
                    key={page.id}
                    onClick={() => navigate(`/page/${page.id}`)}
                    className="bg-blue-50 border border-blue-200 rounded px-3 py-2 mb-2 cursor-pointer hover:bg-blue-100"
                  >
                    <div className="font-medium text-sm text-gray-900">
                      {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                    </div>
                    {page.properties?.[dateProperty.name] && (
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(page.properties[dateProperty.name]).toLocaleTimeString('de-DE', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {dayPages.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p>Keine Einträge für diesen Tag</p>
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div data-testid="calendar-view">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-semibold">{getViewTitle()}</h3>
          <div className="flex items-center border border-gray-300 rounded-md overflow-hidden">
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 text-sm ${
                viewMode === 'month' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Monat
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 text-sm border-l border-r border-gray-300 ${
                viewMode === 'week' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Woche
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`px-3 py-1 text-sm ${
                viewMode === 'day' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Tag
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={navigatePrevious}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
            Heute
          </Button>
          <Button variant="outline" size="sm" onClick={navigateNext}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
      
      {viewMode === 'month' && renderMonthView()}
      {viewMode === 'week' && renderWeekView()}
      {viewMode === 'day' && renderDayView()}
    </div>
  );
};

export default CalendarView;
