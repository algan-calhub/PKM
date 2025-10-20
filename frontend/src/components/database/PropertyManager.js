import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Plus, Trash2, Edit2, GripVertical } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

const PROPERTY_TYPES = [
  { value: 'title', label: 'Titel' },
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Nummer' },
  { value: 'select', label: 'Auswahl' },
  { value: 'multi_select', label: 'Mehrfachauswahl' },
  { value: 'status', label: 'Status' },
  { value: 'date', label: 'Datum' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'url', label: 'URL' },
  { value: 'email', label: 'E-Mail' },
  { value: 'phone', label: 'Telefon' },
  { value: 'id', label: 'ID/Ticketnummer' },
  { value: 'formula', label: 'Formel' },
];

const COLORS = [
  { value: 'gray', label: 'Grau' },
  { value: 'blue', label: 'Blau' },
  { value: 'green', label: 'Grün' },
  { value: 'red', label: 'Rot' },
  { value: 'yellow', label: 'Gelb' },
  { value: 'purple', label: 'Lila' },
  { value: 'pink', label: 'Pink' },
  { value: 'orange', label: 'Orange' },
];

const PropertyManager = ({ database, onUpdateProperties, onUpdateViews }) => {
  const [properties, setProperties] = useState(database.properties);
  const [views, setViews] = useState(database.views);
  const [editingProperty, setEditingProperty] = useState(null);

  const addProperty = () => {
    const newProperty = {
      id: `prop_${Date.now()}`,
      name: 'Neue Property',
      type: 'text',
      options: [],
    };
    setProperties([...properties, newProperty]);
  };

  const updateProperty = (id, updates) => {
    setProperties(
      properties.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  const deleteProperty = (id) => {
    // Don't allow deleting title property
    const prop = properties.find((p) => p.id === id);
    if (prop.type === 'title') {
      alert('Die Titel-Property kann nicht gelöscht werden');
      return;
    }
    setProperties(properties.filter((p) => p.id !== id));
  };

  const addOption = (propertyId) => {
    const property = properties.find((p) => p.id === propertyId);
    const newOption = {
      name: `Option ${(property.options?.length || 0) + 1}`,
      color: 'gray',
    };
    updateProperty(propertyId, {
      options: [...(property.options || []), newOption],
    });
  };

  const updateOption = (propertyId, optionIndex, updates) => {
    const property = properties.find((p) => p.id === propertyId);
    const newOptions = [...(property.options || [])];
    newOptions[optionIndex] = { ...newOptions[optionIndex], ...updates };
    updateProperty(propertyId, { options: newOptions });
  };

  const deleteOption = (propertyId, optionIndex) => {
    const property = properties.find((p) => p.id === propertyId);
    const newOptions = property.options.filter((_, i) => i !== optionIndex);
    updateProperty(propertyId, { options: newOptions });
  };

  const addView = () => {
    const newView = {
      id: `view_${Date.now()}`,
      name: 'Neue Ansicht',
      type: 'table',
      group_by: null,
      sort_by: [],
      filters: [],
      visible_properties: [],
      properties_config: {},
    };
    setViews([...views, newView]);
  };

  const updateView = (id, updates) => {
    setViews(views.map((v) => (v.id === id ? { ...v, ...updates } : v)));
  };

  const deleteView = (id) => {
    if (views.length <= 1) {
      alert('Es muss mindestens eine Ansicht vorhanden sein');
      return;
    }
    setViews(views.filter((v) => v.id !== id));
  };

  const handleSave = () => {
    onUpdateProperties(properties);
    onUpdateViews(views);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="properties">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="properties">Properties</TabsTrigger>
          <TabsTrigger value="views">Ansichten</TabsTrigger>
        </TabsList>

        <TabsContent value="properties" className="space-y-4 mt-4">
          <div className="space-y-3">
            {properties.map((property, index) => (
              <div
                key={property.id}
                className="border border-gray-200 rounded-lg p-4 space-y-3"
                data-testid={`property-${property.id}`}
              >
                <div className="flex items-start space-x-3">
                  <GripVertical size={20} className="text-gray-400 mt-2" />
                  <div className="flex-1 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-sm">Name</Label>
                        <Input
                          value={property.name}
                          onChange={(e) =>
                            updateProperty(property.id, { name: e.target.value })
                          }
                          data-testid={`property-name-${property.id}`}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Typ</Label>
                        <Select
                          value={property.type}
                          onValueChange={(value) =>
                            updateProperty(property.id, { type: value })
                          }
                          disabled={property.type === 'title'}
                        >
                          <SelectTrigger className="mt-1" data-testid={`property-type-${property.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PROPERTY_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Options for select/multi_select/status */}
                    {(property.type === 'select' ||
                      property.type === 'multi_select' ||
                      property.type === 'status') && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm">Optionen</Label>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => addOption(property.id)}
                            data-testid={`add-option-${property.id}`}
                          >
                            <Plus size={14} className="mr-1" />
                            Option
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {(property.options || []).map((option, optIndex) => (
                            <div
                              key={optIndex}
                              className="flex items-center space-x-2"
                            >
                              <Input
                                value={option.name}
                                onChange={(e) =>
                                  updateOption(property.id, optIndex, {
                                    name: e.target.value,
                                  })
                                }
                                placeholder="Optionsname"
                                data-testid={`option-name-${property.id}-${optIndex}`}
                                className="flex-1"
                              />
                              <Select
                                value={option.color}
                                onValueChange={(value) =>
                                  updateOption(property.id, optIndex, {
                                    color: value,
                                  })
                                }
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {COLORS.map((color) => (
                                    <SelectItem key={color.value} value={color.value}>
                                      <div className="flex items-center space-x-2">
                                        <div
                                          className="w-3 h-3 rounded-full"
                                          style={{
                                            backgroundColor:
                                              color.value === 'gray'
                                                ? '#9ca3af'
                                                : color.value === 'blue'
                                                ? '#3b82f6'
                                                : color.value === 'green'
                                                ? '#10b981'
                                                : color.value === 'red'
                                                ? '#ef4444'
                                                : color.value === 'yellow'
                                                ? '#f59e0b'
                                                : color.value === 'purple'
                                                ? '#8b5cf6'
                                                : color.value === 'pink'
                                                ? '#ec4899'
                                                : '#f97316',
                                          }}
                                        />
                                        <span>{color.label}</span>
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteOption(property.id, optIndex)}
                                data-testid={`delete-option-${property.id}-${optIndex}`}
                              >
                                <Trash2 size={14} className="text-red-600" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* ID Configuration */}
                    {property.type === 'id' && (
                      <div>
                        <Label className="text-sm mb-2 block">ID-Konfiguration</Label>
                        <div className="space-y-3">
                          <div>
                            <Label className="text-xs text-gray-600">Format:</Label>
                            <Select
                              value={property.id_format || 'prefix-number'}
                              onValueChange={(value) =>
                                updateProperty(property.id, { id_format: value })
                              }
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="prefix-number">Präfix-Nummer (z.B. TASK-1)</SelectItem>
                                <SelectItem value="number">Nur Nummer (z.B. 001)</SelectItem>
                                <SelectItem value="prefix-date">Präfix-Datum (z.B. 2025-001)</SelectItem>
                                <SelectItem value="uuid">UUID (zufällig)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {property.id_format !== 'uuid' && (
                            <>
                              <div className="flex items-center space-x-2">
                                <div className="flex-1">
                                  <Label className="text-xs text-gray-600">Präfix:</Label>
                                  <Input
                                    value={property.id_prefix || ''}
                                    onChange={(e) =>
                                      updateProperty(property.id, { id_prefix: e.target.value })
                                    }
                                    placeholder="z.B. TASK-"
                                    className="mt-1"
                                  />
                                </div>
                                <div className="flex-1">
                                  <Label className="text-xs text-gray-600">Start bei:</Label>
                                  <Input
                                    type="number"
                                    value={property.id_start || 1}
                                    onChange={(e) =>
                                      updateProperty(property.id, { id_start: parseInt(e.target.value) || 1 })
                                    }
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <div className="flex-1">
                                  <Label className="text-xs text-gray-600">Ziffern (Auffüllen):</Label>
                                  <Input
                                    type="number"
                                    min="1"
                                    max="10"
                                    value={property.id_padding || 1}
                                    onChange={(e) =>
                                      updateProperty(property.id, { id_padding: parseInt(e.target.value) || 1 })
                                    }
                                    className="mt-1"
                                  />
                                  <p className="text-xs text-gray-500 mt-0.5">z.B. 001 = 3 Ziffern</p>
                                </div>
                              </div>
                            </>
                          )}
                          
                          <div className="bg-gray-50 p-2 rounded border border-gray-200">
                            <p className="text-xs text-gray-600 mb-1">Vorschau:</p>
                            <p className="font-mono text-sm">
                              {property.id_format === 'uuid' 
                                ? 'a1b2c3d4-e5f6...' 
                                : property.id_format === 'prefix-date'
                                ? `${property.id_prefix || 'ID'}${new Date().getFullYear()}-${String(property.id_start || 1).padStart(property.id_padding || 3, '0')}`
                                : property.id_format === 'number'
                                ? String(property.id_start || 1).padStart(property.id_padding || 3, '0')
                                : `${property.id_prefix || 'ID-'}${String(property.id_start || 1).padStart(property.id_padding || 1, '0')}`
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Formula Configuration */}
                    {property.type === 'formula' && (
                      <div>
                        <Label className="text-sm mb-2 block">Formel</Label>
                        <textarea
                          value={property.formula || ''}
                          onChange={(e) => updateProperty(property.id, { formula: e.target.value })}
                          placeholder="z.B. if(prop('Status') == 'Done', '✓', '○')"
                          className="w-full min-h-[80px] p-2 border border-gray-300 rounded text-sm font-mono"
                        />
                        <div className="mt-2 text-xs text-gray-600 space-y-1">
                          <p><strong>Verfügbare Funktionen:</strong></p>
                          <p>• <code>prop('Spaltenname')</code> - Wert aus anderer Spalte</p>
                          <p>• <code>if(Bedingung, Dann, Sonst)</code> - Wenn-Dann</p>
                          <p>• <code>concat(Text1, Text2)</code> - Texte verbinden</p>
                          <p>• <code>sum(Zahl1, Zahl2)</code> - Addition</p>
                          <p>• <code>now()</code> - Aktuelles Datum</p>
                          <p>• <code>autoIncrement()</code> - Auto-Nummerierung</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Number Configuration */}
                    {property.type === 'number' && (
                      <div>
                        <Label className="text-sm mb-2 block">Zahlenformat</Label>
                        <Select
                          value={property.number_format || 'number'}
                          onValueChange={(value) =>
                            updateProperty(property.id, { number_format: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="number">Zahl</SelectItem>
                            <SelectItem value="currency">Währung (€)</SelectItem>
                            <SelectItem value="percent">Prozent (%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  {property.type !== 'title' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteProperty(property.id)}
                      data-testid={`delete-property-${property.id}`}
                    >
                      <Trash2 size={16} className="text-red-600" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={addProperty}
            variant="outline"
            className="w-full"
            data-testid="add-property-button"
          >
            <Plus size={16} className="mr-2" />
            Property hinzufügen
          </Button>
        </TabsContent>

        <TabsContent value="views" className="space-y-4 mt-4">
          <div className="space-y-3">
            {views.map((view) => (
              <div
                key={view.id}
                className="border border-gray-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-center space-x-3">
                  <div className="flex-1 grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-sm">Name</Label>
                      <Input
                        value={view.name}
                        onChange={(e) =>
                          updateView(view.id, { name: e.target.value })
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-sm">Typ</Label>
                      <Select
                        value={view.type}
                        onValueChange={(value) =>
                          updateView(view.id, { type: value })
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="table">Tabelle</SelectItem>
                          <SelectItem value="board">Board/Kanban</SelectItem>
                          <SelectItem value="list">Liste</SelectItem>
                          <SelectItem value="gallery">Galerie</SelectItem>
                          <SelectItem value="timeline">Zeitleiste</SelectItem>
                          <SelectItem value="calendar">Kalender</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {views.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteView(view.id)}
                    >
                      <Trash2 size={16} className="text-red-600" />
                    </Button>
                  )}
                </div>

                {view.type === 'board' && (
                  <div>
                    <Label className="text-sm">Gruppieren nach</Label>
                    <Select
                      value={view.group_by || ''}
                      onValueChange={(value) =>
                        updateView(view.id, { group_by: value })
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Property auswählen..." />
                      </SelectTrigger>
                      <SelectContent>
                        {properties
                          .filter(
                            (p) =>
                              p.type === 'select' ||
                              p.type === 'status' ||
                              p.type === 'multi_select'
                          )
                          .map((prop) => (
                            <SelectItem key={prop.id} value={prop.id}>
                              {prop.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            ))}
          </div>

          <Button
            onClick={addView}
            variant="outline"
            className="w-full"
            data-testid="add-view-button"
          >
            <Plus size={16} className="mr-2" />
            Ansicht hinzufügen
          </Button>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button onClick={handleSave} data-testid="save-properties-button">
          Speichern
        </Button>
      </div>
    </div>
  );
};

export default PropertyManager;
