import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useMemo } from 'react';

const TimelineView = ({ database, pages, view, onUpdateProperty, onDeletePage }) => {
  const navigate = useNavigate();
  const [timeScale, setTimeScale] = useState('month'); // day, week, month, quarter, year
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Find date property to plot by
  const dateProperty = database.properties.find(p => p.type === 'date');
  const titleProperty = database.properties.find(p => p.type === 'title');
  const statusProperty = database.properties.find(p => p.type === 'status');
  
  if (!dateProperty) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>Timeline-Ansicht benötigt eine Datums-Eigenschaft.</p>
      </div>
    );
  }
  
  // Generate time periods based on scale
  const timePeriods = useMemo(() => {
    const periods = [];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    if (timeScale === 'day') {
      // Show 14 days
      for (let i = -7; i < 7; i++) {
        const date = new Date(currentDate);
        date.setDate(currentDate.getDate() + i);
        periods.push({
          label: date.getDate().toString(),
          sublabel: date.toLocaleDateString('de-DE', { weekday: 'short' }),
          date: new Date(date)
        });
      }
    } else if (timeScale === 'week') {
      // Show 12 weeks
      for (let i = -6; i < 6; i++) {
        const date = new Date(currentDate);
        date.setDate(currentDate.getDate() + (i * 7));
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        periods.push({
          label: `KW ${getWeekNumber(weekStart)}`,
          sublabel: weekStart.toLocaleDateString('de-DE', { month: 'short', day: 'numeric' }),
          date: new Date(weekStart)
        });
      }
    } else if (timeScale === 'month') {
      // Show 12 months
      for (let i = -6; i < 6; i++) {
        const date = new Date(year, month + i, 1);
        periods.push({
          label: date.toLocaleDateString('de-DE', { month: 'short' }),
          sublabel: date.getFullYear().toString(),
          date: new Date(date)
        });
      }
    } else if (timeScale === 'quarter') {
      // Show 8 quarters
      const currentQuarter = Math.floor(month / 3);
      for (let i = -4; i < 4; i++) {
        const quarterMonth = (currentQuarter + i) * 3;
        const date = new Date(year, quarterMonth, 1);
        const q = (Math.floor(date.getMonth() / 3) + 1);
        periods.push({
          label: `Q${q}`,
          sublabel: date.getFullYear().toString(),
          date: new Date(date)
        });
      }
    } else if (timeScale === 'year') {
      // Show 10 years
      for (let i = -5; i < 5; i++) {
        const date = new Date(year + i, 0, 1);
        periods.push({
          label: date.getFullYear().toString(),
          sublabel: '',
          date: new Date(date)
        });
      }
    }
    
    return periods;
  }, [timeScale, currentDate]);
  
  const getWeekNumber = (date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };
  
  const getPagePosition = (pageDate) => {
    const date = new Date(pageDate);
    
    if (timeScale === 'day') {
      const dayDiff = Math.floor((date - currentDate) / (1000 * 60 * 60 * 24));
      return dayDiff + 7;
    } else if (timeScale === 'week') {
      const weekDiff = Math.floor((date - currentDate) / (1000 * 60 * 60 * 24 * 7));
      return weekDiff + 6;
    } else if (timeScale === 'month') {
      const monthDiff = (date.getFullYear() - currentDate.getFullYear()) * 12 + 
                        (date.getMonth() - currentDate.getMonth());
      return monthDiff + 6;
    } else if (timeScale === 'quarter') {
      const currentQuarter = Math.floor(currentDate.getMonth() / 3);
      const dateQuarter = Math.floor(date.getMonth() / 3);
      const quarterDiff = (date.getFullYear() - currentDate.getFullYear()) * 4 + 
                          (dateQuarter - currentQuarter);
      return quarterDiff + 4;
    } else if (timeScale === 'year') {
      const yearDiff = date.getFullYear() - currentDate.getFullYear();
      return yearDiff + 5;
    }
    
    return 0;
  };
  
  const getStatusColor = (status) => {
    const option = statusProperty?.options?.find(o => o.name === status);
    const colorMap = {
      gray: '#9ca3af',
      blue: '#3b82f6',
      green: '#10b981',
      red: '#ef4444',
      yellow: '#f59e0b',
      purple: '#8b5cf6',
      pink: '#ec4899',
      orange: '#f97316'
    };
    return option ? colorMap[option.color] || '#3b82f6' : '#3b82f6';
  };
  
  const sortedPages = [...pages]
    .filter(page => page.properties?.[dateProperty.name])
    .sort((a, b) => {
      const dateA = new Date(a.properties[dateProperty.name]);
      const dateB = new Date(b.properties[dateProperty.name]);
      return dateA - dateB;
    });
  
  const navigatePrevious = () => {
    const newDate = new Date(currentDate);
    if (timeScale === 'day') {
      newDate.setDate(newDate.getDate() - 7);
    } else if (timeScale === 'week') {
      newDate.setDate(newDate.getDate() - 7 * 6);
    } else if (timeScale === 'month') {
      newDate.setMonth(newDate.getMonth() - 6);
    } else if (timeScale === 'quarter') {
      newDate.setMonth(newDate.getMonth() - 12);
    } else if (timeScale === 'year') {
      newDate.setFullYear(newDate.getFullYear() - 5);
    }
    setCurrentDate(newDate);
  };
  
  const navigateNext = () => {
    const newDate = new Date(currentDate);
    if (timeScale === 'day') {
      newDate.setDate(newDate.getDate() + 7);
    } else if (timeScale === 'week') {
      newDate.setDate(newDate.getDate() + 7 * 6);
    } else if (timeScale === 'month') {
      newDate.setMonth(newDate.getMonth() + 6);
    } else if (timeScale === 'quarter') {
      newDate.setMonth(newDate.getMonth() + 12);
    } else if (timeScale === 'year') {
      newDate.setFullYear(newDate.getFullYear() + 5);
    }
    setCurrentDate(newDate);
  };
  
  return (
    <div data-testid="timeline-view" className="overflow-x-auto">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-600">Skalierung:</span>
          <select 
            value={timeScale} 
            onChange={(e) => setTimeScale(e.target.value)}
            className="text-sm border border-gray-300 rounded px-3 py-1"
          >
            <option value="day">Tag</option>
            <option value="week">Woche</option>
            <option value="month">Monat</option>
            <option value="quarter">Quartal</option>
            <option value="year">Jahr</option>
          </select>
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
      
      <div className="min-w-[800px]">
        {/* Timeline header */}
        <div className="flex border-b-2 border-gray-300 bg-gray-50">
          <div className="w-48 p-2 border-r border-gray-300 font-semibold text-sm text-gray-700">
            Aufgabe
          </div>
          <div className="flex-1 flex">
            {timePeriods.map((period, idx) => {
              const isToday = period.date.toDateString() === new Date().toDateString() ||
                            (timeScale === 'month' && period.date.getMonth() === new Date().getMonth() && period.date.getFullYear() === new Date().getFullYear()) ||
                            (timeScale === 'year' && period.date.getFullYear() === new Date().getFullYear());
              
              return (
                <div 
                  key={idx} 
                  className={`flex-1 p-2 border-r border-gray-200 text-center ${
                    isToday ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className={`text-xs font-semibold ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>
                    {period.label}
                  </div>
                  {period.sublabel && (
                    <div className="text-xs text-gray-500">
                      {period.sublabel}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        
        {/* Timeline rows */}
        <div>
          {sortedPages.map((page) => {
            const position = getPagePosition(page.properties[dateProperty.name]);
            const isVisible = position >= 0 && position < timePeriods.length;
            const status = page.properties?.[statusProperty?.name];
            const barColor = status ? getStatusColor(status) : '#3b82f6';
            
            return (
              <div key={page.id} className="flex border-b border-gray-200 hover:bg-gray-50">
                <div 
                  className="w-48 p-2 border-r border-gray-200 cursor-pointer"
                  onClick={() => navigate(`/page/${page.id}`)}
                >
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {page.properties?.[titleProperty?.name] || 'Unbenannt'}
                  </div>
                  {status && (
                    <div 
                      className="inline-block text-xs px-2 py-0.5 rounded mt-1"
                      style={{ 
                        backgroundColor: `${barColor}20`,
                        color: barColor,
                        border: `1px solid ${barColor}40`
                      }}
                    >
                      {status}
                    </div>
                  )}
                </div>
                <div className="flex-1 flex relative">
                  {timePeriods.map((_, idx) => (
                    <div key={idx} className="flex-1 border-r border-gray-100 min-h-[60px] relative">
                      {isVisible && idx === position && (
                        <div 
                          className="absolute top-1/2 transform -translate-y-1/2 h-6 rounded cursor-pointer hover:opacity-80 transition-opacity"
                          style={{ 
                            backgroundColor: barColor,
                            width: '90%',
                            left: '5%'
                          }}
                          onClick={() => navigate(`/page/${page.id}`)}
                        ></div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        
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
