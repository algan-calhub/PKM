import { useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Edit2, Copy, ChevronRight, ChevronDown, MoreVertical, Type } from 'lucide-react';
import { api } from '../../App';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Checkbox } from '../ui/checkbox';

const TableView = ({ database, pages, onUpdateProperty, onDeletePage, onAddProperty, onUpdateDatabase }) => {
  const [editingCell, setEditingCell] = useState(null);
  const [editingHeader, setEditingHeader] = useState(null);
  const [expandedRows, setExpandedRows] = useState({});
  const [propertyMenuOpen, setPropertyMenuOpen] = useState(null);
  const navigate = useNavigate();

  const titleProperty = database.properties.find((p) => p.type === 'title');
  const otherProperties = database.properties.filter((p) => p.type !== 'title');
  
  // Auto-generate ID for ID properties
  const getAutoId = (page, property) => {
    if (property.type === 'id' && !page.properties?.[property.name]) {
      const prefix = property.id_prefix || 'ID-';
      const start = property.id_start || 1;
      const pageIndex = pages.findIndex(p => p.id === page.id);
      return `${prefix}${start + pageIndex}`;
    }
    return page.properties?.[property.name] || '';
  };
  
  const toggleExpand = (pageId) => {
    setExpandedRows(prev => ({
      ...prev,
      [pageId]: !prev[pageId]
    }));
  };
  
  const copyRow = async (page) => {
    try {
      // Create duplicate with same properties
      const newPage = await api.post('/pages', {
        title: page.title + ' (Kopie)',
        in_database: page.in_database,
        properties: { ...page.properties }
      });
      toast.success('Zeile kopiert');
      window.location.reload();
    } catch (error) {
      console.error('Copy failed:', error);
      toast.error('Fehler beim Kopieren');
    }
  };
  
  const addNewProperty = () => {
    const newProp = {
      id: `prop_${Date.now()}`,
      name: 'Neue Spalte',
      type: 'text'
    };
    const newProps = [...database.properties, newProp];
    if (onUpdateDatabase) {
      onUpdateDatabase({ ...database, properties: newProps });
    }
    toast.success('Spalte hinzugefügt');
  };
  
  const updatePropertyConfig = (propId, updates) => {
    const newProps = database.properties.map(p => 
      p.id === propId ? { ...p, ...updates } : p
    );
    if (onUpdateDatabase) {
      onUpdateDatabase({ ...database, properties: newProps });
    }
  };
  
  const deleteProperty = (propId) => {
    if (window.confirm('Spalte wirklich löschen?')) {
      const newProps = database.properties.filter(p => p.id !== propId);
      if (onUpdateDatabase) {
        onUpdateDatabase({ ...database, properties: newProps });
      }
      toast.success('Spalte gelöscht');
    }
  };
  
  const addSubRow = async (parentPage) => {
    try {
      const titleProp = database.properties.find(p => p.type === 'title');
      const newPage = await api.post('/pages', {
        title: '',
        in_database: parentPage.in_database,
        parent_id: parentPage.id,
        properties: titleProp ? { [titleProp.name]: 'Unter-Zeile' } : { 'Name': 'Unter-Zeile' }
      });
      toast.success('Unter-Zeile hinzugefügt');
      window.location.reload();
    } catch (error) {
      console.error('Failed to add sub-row:', error);
      toast.error('Fehler beim Hinzufügen');
    }
  };

  const renderPropertyCell = (page, property) => {
    const value = property.type === 'id' ? getAutoId(page, property) : (page.properties?.[property.name] || '');
    const isEditing =
      editingCell?.pageId === page.id && editingCell?.propertyId === property.id;

    const handleUpdate = (newValue) => {
      onUpdateProperty(page.id, property.name, newValue);
      setEditingCell(null);
    };

    switch (property.type) {
      case 'text':
      case 'title':
        return isEditing ? (
          <Input
            autoFocus
            defaultValue={value}
            onBlur={(e) => handleUpdate(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleUpdate(e.target.value);
              }
            }}
            data-testid={`cell-input-${page.id}-${property.id}`}
            className="h-8"
          />
        ) : (
          <div
            onClick={() => setEditingCell({ pageId: page.id, propertyId: property.id })}
            data-testid={`cell-${page.id}-${property.id}`}
            className="cursor-pointer hover:bg-gray-50 p-2 rounded min-h-[32px]"
          >
            {value || <span className="text-gray-400">Empty</span>}
          </div>
        );

      case 'number':
        return isEditing ? (
          <Input
            autoFocus
            type="number"
            defaultValue={value}
            onBlur={(e) => handleUpdate(parseFloat(e.target.value) || 0)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleUpdate(parseFloat(e.target.value) || 0);
              }
            }}
            data-testid={`cell-input-${page.id}-${property.id}`}
            className="h-8"
          />
        ) : (
          <div
            onClick={() => setEditingCell({ pageId: page.id, propertyId: property.id })}
            data-testid={`cell-${page.id}-${property.id}`}
            className="cursor-pointer hover:bg-gray-50 p-2 rounded min-h-[32px]"
          >
            {value || <span className="text-gray-400">0</span>}
          </div>
        );

      case 'select':
      case 'status':
        const options = property.options || [];
        return (
          <Select value={value || ''} onValueChange={(val) => handleUpdate(val)}>
            <SelectTrigger
              data-testid={`cell-select-${page.id}-${property.id}`}
              className="h-8"
            >
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem
                  key={option.name}
                  value={option.name}
                  data-testid={`option-${option.name}`}
                >
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor:
                          option.color === 'gray'
                            ? '#9ca3af'
                            : option.color === 'blue'
                            ? '#3b82f6'
                            : option.color === 'green'
                            ? '#10b981'
                            : option.color === 'red'
                            ? '#ef4444'
                            : option.color === 'yellow'
                            ? '#f59e0b'
                            : option.color === 'purple'
                            ? '#8b5cf6'
                            : '#6b7280',
                      }}
                    />
                    <span>{option.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'checkbox':
        return (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={!!value}
              onCheckedChange={(checked) => handleUpdate(checked)}
              data-testid={`cell-checkbox-${page.id}-${property.id}`}
            />
          </div>
        );

      case 'date':
        return isEditing ? (
          <Input
            autoFocus
            type="date"
            defaultValue={value}
            onBlur={(e) => handleUpdate(e.target.value)}
            data-testid={`cell-date-${page.id}-${property.id}`}
            className="h-8"
          />
        ) : (
          <div
            onClick={() => setEditingCell({ pageId: page.id, propertyId: property.id })}
            data-testid={`cell-${page.id}-${property.id}`}
            className="cursor-pointer hover:bg-gray-50 p-2 rounded min-h-[32px]"
          >
            {value || <span className="text-gray-400">Empty</span>}
          </div>
        );
      
      case 'id':
        return (
          <div className="p-2 font-mono text-sm text-gray-600" data-testid={`cell-${page.id}-${property.id}`}>
            {value}
          </div>
        );
      
      case 'url':
      case 'email':
      case 'phone':
        return isEditing ? (
          <Input
            autoFocus
            type={property.type === 'email' ? 'email' : property.type === 'phone' ? 'tel' : 'url'}
            defaultValue={value}
            onBlur={(e) => handleUpdate(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleUpdate(e.target.value);
              }
            }}
            data-testid={`cell-input-${page.id}-${property.id}`}
            className="h-8"
          />
        ) : (
          <div
            onClick={() => setEditingCell({ pageId: page.id, propertyId: property.id })}
            data-testid={`cell-${page.id}-${property.id}`}
            className="cursor-pointer hover:bg-gray-50 p-2 rounded min-h-[32px]"
          >
            {value ? (
              property.type === 'url' || property.type === 'email' ? (
                <a href={property.type === 'email' ? `mailto:${value}` : value} className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                  {value}
                </a>
              ) : (
                <a href={`tel:${value}`} className="text-blue-600 hover:underline">{value}</a>
              )
            ) : (
              <span className="text-gray-400">Empty</span>
            )}
          </div>
        );

      default:
        return (
          <div className="p-2 text-gray-400" data-testid={`cell-${page.id}-${property.id}`}>
            -
          </div>
        );
    }
  };

  return (
    <div className="w-full overflow-visible">
      <table className="database-table w-full" data-testid="database-table" style={{ tableLayout: 'auto', width: 'max-content', minWidth: '100%' }}>
        <thead>
          <tr>
            <th className="w-12"></th>
            {titleProperty && (
              <th className="text-left font-semibold text-sm relative group" data-testid="header-title">
                <div className="flex items-center justify-between">
                  {editingHeader === titleProperty.id ? (
                    <input
                      autoFocus
                      defaultValue={titleProperty.name}
                      onBlur={(e) => {
                        updatePropertyConfig(titleProperty.id, { name: e.target.value });
                        setEditingHeader(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.target.blur();
                      }}
                      className="bg-transparent outline-none border-b border-gray-400 flex-1"
                    />
                  ) : (
                    <span className="flex-1">{titleProperty.name}</span>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-1 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100">
                        <MoreVertical size={14} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={() => setEditingHeader(titleProperty.id)}>
                        <Edit2 size={14} className="mr-2" />
                        Umbenennen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </th>
            )}
            {otherProperties.map((property) => (
              <th
                key={property.id}
                className="text-left font-semibold text-sm relative group"
                data-testid={`header-${property.name}`}
              >
                <div className="flex items-center justify-between">
                  {editingHeader === property.id ? (
                    <input
                      autoFocus
                      defaultValue={property.name}
                      onBlur={(e) => {
                        updatePropertyConfig(property.id, { name: e.target.value });
                        setEditingHeader(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.target.blur();
                      }}
                      className="bg-transparent outline-none border-b border-gray-400 flex-1"
                    />
                  ) : (
                    <span className="flex-1">{property.name}</span>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-1 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100">
                        <MoreVertical size={14} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                      <DropdownMenuItem onClick={() => setEditingHeader(property.id)}>
                        <Edit2 size={14} className="mr-2" />
                        Umbenennen
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        const newType = window.prompt('Neuer Typ (text, number, select, status, date, checkbox, url, email, phone, id, link, formula):', property.type);
                        if (newType) updatePropertyConfig(property.id, { type: newType });
                      }}>
                        <Type size={14} className="mr-2" />
                        Typ ändern
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => deleteProperty(property.id)} className="text-red-600">
                        <Trash2 size={14} className="mr-2" />
                        Löschen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </th>
            ))}
            <th className="w-12">
              <button
                onClick={addNewProperty}
                className="p-1 hover:bg-gray-200 rounded"
                title="Neue Spalte"
              >
                <Plus size={16} className="text-gray-500" />
              </button>
            </th>
            <th className="w-12"></th>
          </tr>
        </thead>
        <tbody>
          {pages.map((page) => {
            const hasChildren = pages.some(p => p.parent_id === page.id);
            return (
              <>
                <tr 
                  key={page.id} 
                  data-testid={`table-row-${page.id}`}
                  className="hover:bg-gray-50"
                >
                  <td onClick={(e) => e.stopPropagation()} className="w-8">
                    {hasChildren ? (
                      <button
                        onClick={() => toggleExpand(page.id)}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        {expandedRows[page.id] ? (
                          <ChevronDown size={14} className="text-gray-600" />
                        ) : (
                          <ChevronRight size={14} className="text-gray-600" />
                        )}
                      </button>
                    ) : (
                      <div className="w-6"></div>
                    )}
                  </td>
                {titleProperty && (
                  <td 
                    data-testid={`title-cell-${page.id}`} 
                    onClick={() => navigate(`/page/${page.id}`)}
                    className="cursor-pointer"
                  >
                    {renderPropertyCell(page, titleProperty)}
                  </td>
                )}
                {otherProperties.map((property) => (
                  <td key={property.id} onClick={(e) => e.stopPropagation()}>{renderPropertyCell(page, property)}</td>
                ))}
                <td></td>
                <td onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                      >
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => navigate(`/page/${page.id}`)}>
                        <Edit2 size={14} className="mr-2" />
                        Öffnen
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => copyRow(page)}>
                        <Copy size={14} className="mr-2" />
                        Duplizieren
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => addSubRow(page)}>
                        <ChevronRight size={14} className="mr-2" />
                        Unter-Zeile hinzufügen
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDeletePage(page.id)} className="text-red-600">
                        <Trash2 size={14} className="mr-2" />
                        Löschen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
              {expandedRows[page.id] && (
                <tr className="bg-gray-50">
                  <td colSpan={otherProperties.length + 4} className="px-12 py-2">
                    <div className="text-sm text-gray-600 italic">
                      Sub-Items werden hier angezeigt (in Entwicklung)
                    </div>
                  </td>
                </tr>
              )}
            </>
            );
          })}
          {pages.length === 0 && (
            <tr>
              <td
                colSpan={otherProperties.length + 2}
                className="text-center py-8 text-gray-400"
              >
                Keine Daten vorhanden.
              </td>
            </tr>
          )}
          <tr className="border-t-2 border-gray-100">
            <td colSpan={otherProperties.length + 4} className="p-2">
              <button
                onClick={async () => {
                  try {
                    const titleProp = database.properties.find(p => p.type === 'title');
                    await api.post('/pages', {
                      title: '',
                      in_database: pages[0]?.in_database,
                      properties: titleProp ? { [titleProp.name]: '' } : {}
                    });
                    toast.success('Zeile hinzugefügt');
                    window.location.reload();
                  } catch (error) {
                    toast.error('Fehler beim Hinzufügen');
                  }
                }}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 px-2 py-1 rounded flex items-center space-x-1"
              >
                <Plus size={16} />
                <span className="text-sm">Neue Zeile</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default TableView;
