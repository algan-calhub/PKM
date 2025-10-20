import { useState, useEffect } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

const BoardView = ({ database, pages, view, onUpdateProperty, onDeletePage, onUpdateView }) => {
  const [editingColumn, setEditingColumn] = useState(null);
  const [columns, setColumns] = useState([]);
  // Find the property to group by (usually Status)
  const groupByProperty = database.properties.find(
    (p) => p.id === view.group_by || p.name === view.group_by || p.type === 'status'
  );

  useEffect(() => {
    if (groupByProperty && groupByProperty.options) {
      setColumns(groupByProperty.options);
    }
  }, [groupByProperty]);

  if (!groupByProperty || (!groupByProperty.options && groupByProperty.type !== 'status')) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>Board-Ansicht benötigt eine Status- oder Select-Eigenschaft zum Gruppieren.</p>
      </div>
    );
  }

  const columns = groupByProperty.options || [];

  const getColumnPages = (columnName) => {
    return pages.filter((page) => {
      const value = page.properties?.[groupByProperty.name];
      return value === columnName || (!value && columnName === columns[0]?.name);
    });
  };

  const handleStatusChange = (pageId, newStatus) => {
    onUpdateProperty(pageId, groupByProperty.name, newStatus);
  };
  
  const addColumn = () => {
    const newOption = {
      name: 'Neue Spalte',
      color: 'gray',
    };
    const newColumns = [...columns, newOption];
    setColumns(newColumns);
    
    // Update through parent if callback provided
    if (onUpdateView) {
      // This would need to update the property, not just the view
      toast.success('Neue Spalte hinzugefügt - Speichern Sie die Einstellungen');
    }
  };
  
  const updateColumn = (index, newName, newColor) => {
    const newColumns = [...columns];
    newColumns[index] = { ...newColumns[index], name: newName };
    if (newColor) newColumns[index].color = newColor;
    setColumns(newColumns);
  };
  
  const deleteColumn = (index) => {
    if (window.confirm('Spalte wirklich löschen?')) {
      const newColumns = columns.filter((_, i) => i !== index);
      setColumns(newColumns);
      toast.success('Spalte gelöscht - Speichern Sie die Einstellungen');
    }
  };

  const getStatusColor = (colorName) => {
    const colors = {
      gray: 'bg-gray-100 text-gray-700 border-gray-200',
      blue: 'bg-blue-100 text-blue-700 border-blue-200',
      green: 'bg-green-100 text-green-700 border-green-200',
      red: 'bg-red-100 text-red-700 border-red-200',
      yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      purple: 'bg-purple-100 text-purple-700 border-purple-200',
      pink: 'bg-pink-100 text-pink-700 border-pink-200',
      orange: 'bg-orange-100 text-orange-700 border-orange-200',
    };
    return colors[colorName] || colors.gray;
  };

  return (
    <div className="flex space-x-4 overflow-x-auto pb-4" data-testid="kanban-board">
      {columns.map((column, colIndex) => {
        const columnPages = getColumnPages(column.name);
        return (
          <div
            key={column.name}
            className="kanban-column flex-shrink-0"
            data-testid={`kanban-column-${column.name}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2 flex-1">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor:
                      column.color === 'gray'
                        ? '#9ca3af'
                        : column.color === 'blue'
                        ? '#3b82f6'
                        : column.color === 'green'
                        ? '#10b981'
                        : column.color === 'red'
                        ? '#ef4444'
                        : column.color === 'yellow'
                        ? '#f59e0b'
                        : column.color === 'purple'
                        ? '#8b5cf6'
                        : '#6b7280',
                  }}
                />
                {editingColumn === colIndex ? (
                  <input
                    autoFocus
                    defaultValue={column.name}
                    onBlur={(e) => {
                      updateColumn(colIndex, e.target.value, column.color);
                      setEditingColumn(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.target.blur();
                      }
                    }}
                    className="font-semibold text-sm border-b border-gray-300 outline-none bg-transparent"
                  />
                ) : (
                  <h3
                    className="font-semibold text-sm cursor-pointer hover:bg-gray-100 px-1 py-0.5 rounded"
                    onClick={() => setEditingColumn(colIndex)}
                  >
                    {column.name}
                  </h3>
                )}
                <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                  {columnPages.length}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {columnPages.map((page) => (
                <div
                  key={page.id}
                  className="kanban-card"
                  data-testid={`kanban-card-${page.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-sm flex-1">
                      {page.properties?.[database.properties.find((p) => p.type === 'title')?.name] ||
                        'Unbenannt'}
                    </h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDeletePage(page.id)}
                      data-testid={`delete-card-${page.id}`}
                      className="h-6 w-6 p-0 hover:bg-red-100 hover:text-red-600 flex-shrink-0"
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>

                  {/* Display other properties */}
                  <div className="space-y-1.5">
                    {database.properties
                      .filter((p) => p.type !== 'title' && p.id !== groupByProperty.id)
                      .slice(0, 3)
                      .map((property) => {
                        const value = page.properties?.[property.name];
                        if (!value) return null;

                        return (
                          <div key={property.id} className="text-xs text-gray-600">
                            <span className="font-medium">{property.name}:</span>{' '}
                            <span>{String(value)}</span>
                          </div>
                        );
                      })}
                  </div>

                  {/* Status selector */}
                  <div className="mt-3">
                    <Select
                      value={page.properties?.[groupByProperty.name] || columns[0]?.name}
                      onValueChange={(newStatus) => handleStatusChange(page.id, newStatus)}
                    >
                      <SelectTrigger
                        data-testid={`card-status-${page.id}`}
                        className="h-7 text-xs"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {columns.map((col) => (
                          <SelectItem
                            key={col.name}
                            value={col.name}
                            data-testid={`status-option-${col.name}`}
                          >
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-2 h-2 rounded-full"
                                style={{
                                  backgroundColor:
                                    col.color === 'gray'
                                      ? '#9ca3af'
                                      : col.color === 'blue'
                                      ? '#3b82f6'
                                      : col.color === 'green'
                                      ? '#10b981'
                                      : col.color === 'red'
                                      ? '#ef4444'
                                      : col.color === 'yellow'
                                      ? '#f59e0b'
                                      : col.color === 'purple'
                                      ? '#8b5cf6'
                                      : '#6b7280',
                                }}
                              />
                              <span className="text-xs">{col.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}

              {columnPages.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-xs">
                  Keine Karten
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div className="kanban-column flex-shrink-0 border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:border-gray-400 hover:bg-gray-50 transition-colors" onClick={addColumn}>
        <div className="text-center">
          <Plus size={24} className="mx-auto text-gray-400 mb-2" />
          <span className="text-sm text-gray-500">Neue Spalte</span>
        </div>
      </div>
    </div>
  );
};

export default BoardView;
