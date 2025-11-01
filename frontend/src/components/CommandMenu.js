import React, { useState, useEffect, useRef } from 'react';
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code,
  Image,
  Video,
  FileText,
  Table,
  Database,
  Minus,
  ChevronRight,
  AlertCircle,
  ToggleLeft,
} from 'lucide-react';

const CommandMenu = ({ onSelect, onClose, position }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const blockCategories = [
    {
      category: 'Text',
      icon: Type,
      blocks: [
        { type: 'text', name: 'Text', description: 'Normaler Textblock', icon: Type, keywords: ['text', 'paragraph', 'absatz'] },
        { type: 'heading1', name: 'Überschrift 1', description: 'Große Überschrift', icon: Heading1, keywords: ['h1', 'heading', 'überschrift'] },
        { type: 'heading2', name: 'Überschrift 2', description: 'Mittlere Überschrift', icon: Heading2, keywords: ['h2', 'heading', 'überschrift'] },
        { type: 'heading3', name: 'Überschrift 3', description: 'Kleine Überschrift', icon: Heading3, keywords: ['h3', 'heading', 'überschrift'] },
      ],
    },
    {
      category: 'Listen',
      icon: List,
      blocks: [
        { type: 'bullet', name: 'Aufzählung', description: 'Liste mit Punkten', icon: List, keywords: ['bullet', 'list', 'aufzählung'] },
        { type: 'number', name: 'Nummerierte Liste', description: 'Liste mit Nummern', icon: ListOrdered, keywords: ['number', 'numbered', 'nummeriert'] },
        { type: 'todo', name: 'Todo-Liste', description: 'Liste mit Checkboxen', icon: CheckSquare, keywords: ['todo', 'checkbox', 'task', 'aufgabe'] },
        { type: 'toggle', name: 'Toggle-Liste', description: 'Ausklappbare Liste', icon: ToggleLeft, keywords: ['toggle', 'collapse', 'expand'] },
      ],
    },
    {
      category: 'Media',
      icon: Image,
      blocks: [
        { type: 'image', name: 'Bild', description: 'Bild hochladen oder einbetten', icon: Image, keywords: ['image', 'bild', 'foto', 'picture'] },
        { type: 'video', name: 'Video', description: 'Video einbetten', icon: Video, keywords: ['video', 'film'] },
        { type: 'file', name: 'Datei', description: 'Datei hochladen', icon: FileText, keywords: ['file', 'datei', 'attachment', 'anhang'] },
      ],
    },
    {
      category: 'Erweitert',
      icon: Database,
      blocks: [
        { type: 'database', name: 'Datenbank', description: 'Tabelle mit Eigenschaften', icon: Database, keywords: ['database', 'datenbank', 'table', 'tabelle'] },
        { type: 'table', name: 'Einfache Tabelle', description: 'Einfache Tabelle', icon: Table, keywords: ['table', 'tabelle'] },
        { type: 'code', name: 'Code', description: 'Code-Block mit Syntax-Highlighting', icon: Code, keywords: ['code', 'coding', 'programming'] },
        { type: 'divider', name: 'Trennlinie', description: 'Horizontale Linie', icon: Minus, keywords: ['divider', 'separator', 'line', 'trennlinie'] },
        { type: 'callout', name: 'Callout', description: 'Info-Box mit Icon', icon: AlertCircle, keywords: ['callout', 'info', 'hinweis', 'notice'] },
      ],
    },
  ];

  // Flatten and filter blocks based on search
  const getFilteredBlocks = () => {
    const searchLower = search.toLowerCase();
    if (!searchLower) {
      return blockCategories;
    }

    return blockCategories
      .map(category => ({
        ...category,
        blocks: category.blocks.filter(block =>
          block.name.toLowerCase().includes(searchLower) ||
          block.description.toLowerCase().includes(searchLower) ||
          block.keywords.some(kw => kw.includes(searchLower))
        ),
      }))
      .filter(category => category.blocks.length > 0);
  };

  const filteredCategories = getFilteredBlocks();
  const allFilteredBlocks = filteredCategories.flatMap(cat => cat.blocks);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, allFilteredBlocks.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (allFilteredBlocks[selectedIndex]) {
          onSelect(allFilteredBlocks[selectedIndex].type);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, allFilteredBlocks, onSelect, onClose]);

  let globalIndex = 0;

  // Calculate adjusted position to keep menu in viewport
  const getAdjustedPosition = () => {
    const menuWidth = 384; // w-96 = 24rem = 384px
    const menuHeight = 384; // max-h-96
    const padding = 20; // padding from edges
    
    let adjustedTop = position.top;
    let adjustedLeft = position.left;
    
    // Check right edge
    if (adjustedLeft + menuWidth > window.innerWidth) {
      adjustedLeft = window.innerWidth - menuWidth - padding;
    }
    
    // Check left edge
    if (adjustedLeft < padding) {
      adjustedLeft = padding;
    }
    
    // Check bottom edge
    if (adjustedTop + menuHeight > window.innerHeight) {
      adjustedTop = window.innerHeight - menuHeight - padding;
    }
    
    // Check top edge
    if (adjustedTop < padding) {
      adjustedTop = padding;
    }
    
    return { top: adjustedTop, left: adjustedLeft };
  };
  
  const adjustedPosition = getAdjustedPosition();

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white rounded-lg shadow-2xl border border-gray-200 w-96 max-h-96 overflow-hidden"
      style={{ top: adjustedPosition.top, left: adjustedPosition.left }}
    >
      <div className="sticky top-0 bg-white border-b border-gray-200 p-3">
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedIndex(0);
          }}
          placeholder="Suche nach Block-Typ..."
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="overflow-y-auto max-h-80">
        {filteredCategories.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            Keine Blöcke gefunden
          </div>
        ) : (
          filteredCategories.map((category, catIndex) => (
            <div key={catIndex} className="py-2">
              <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                <category.icon size={12} className="mr-1" />
                {category.category}
              </div>
              <div>
                {category.blocks.map((block, blockIndex) => {
                  const currentGlobalIndex = globalIndex++;
                  const isSelected = currentGlobalIndex === selectedIndex;

                  return (
                    <button
                      key={blockIndex}
                      onClick={() => onSelect(block.type)}
                      className={`w-full text-left px-3 py-2 flex items-start hover:bg-gray-100 transition-colors ${
                        isSelected ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        <block.icon size={16} className="text-gray-600" />
                      </div>
                      <div className="ml-3 flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {block.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {block.description}
                        </div>
                      </div>
                      {isSelected && (
                        <ChevronRight size={16} className="text-blue-600 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CommandMenu;
