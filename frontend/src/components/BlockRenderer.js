import { useState, useRef } from 'react';
import {
  GripVertical,
  Trash2,
  MoreHorizontal,
  Type,
  Heading1,
  Heading2,
  Heading3,
  CheckSquare,
  List,
  ListOrdered,
  ChevronRight,
  Quote,
  Code,
  Minus,
  AlertCircle,
  Table,
  Image as ImageIcon,
  Video as VideoIcon,
  File as FileIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import ImageBlock from './blocks/ImageBlock';
import CalloutBlock from './blocks/CalloutBlock';
import ToggleBlock from './blocks/ToggleBlock';
import TableBlock from './blocks/TableBlock';
import VideoBlock from './blocks/VideoBlock';
import FileBlock from './blocks/FileBlock';

const BLOCK_TYPES = [
  { type: 'text', label: 'Text', icon: Type },
  { type: 'heading1', label: 'Überschrift 1', icon: Heading1 },
  { type: 'heading2', label: 'Überschrift 2', icon: Heading2 },
  { type: 'heading3', label: 'Überschrift 3', icon: Heading3 },
  { type: 'bullet', label: 'Aufzählungsliste', icon: List },
  { type: 'number', label: 'Nummerierte Liste', icon: ListOrdered },
  { type: 'todo', label: 'Aufgabenliste', icon: CheckSquare },
  { type: 'toggle', label: 'Toggle', icon: ChevronRight },
  { type: 'quote', label: 'Zitat', icon: Quote },
  { type: 'divider', label: 'Trennlinie', icon: Minus },
  { type: 'callout', label: 'Hinweis', icon: AlertCircle },
  { type: 'code', label: 'Code', icon: Code },
  { type: 'image', label: 'Bild', icon: ImageIcon },
  { type: 'video', label: 'Video', icon: VideoIcon },
  { type: 'file', label: 'Datei', icon: FileIcon },
  { type: 'table', label: 'Tabelle', icon: Table },
  { type: 'database', label: 'Datenbank', icon: Table },
];

const BlockRenderer = ({ block, index, totalBlocks, allBlocks, onUpdate, onDelete, onEnter, onBackspace, onDragStart, onDrop }) => {
  const [content, setContent] = useState(block.content.text || '');
  const [checked, setChecked] = useState(block.content.checked || false);
  const [isOpen, setIsOpen] = useState(block.content.isOpen !== false);
  const [showMenu, setShowMenu] = useState(false);
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleContentChange = (newContent) => {
    setContent(newContent);
    
    // Auto-resize textarea
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = inputRef.current.scrollHeight + 'px';
    }
  };

  const handleBlur = () => {
    // Delete empty block if not the last one
    if (content === '' && block.content.text === '' && totalBlocks > 1 && block.type === 'text') {
      onDelete(block.id);
      return;
    }
    
    if (content !== block.content.text) {
      onUpdate(block.id, { content: { ...block.content, text: content } });
    }
  };

  const handleKeyDown = (e) => {
    const isListType = ['bullet', 'number', 'todo'].includes(block.type);
    
    // Enter in list types creates a new list item
    if (e.key === 'Enter' && !e.shiftKey && isListType) {
      e.preventDefault();
      handleBlur();
      onEnter();
    } else if (e.key === 'Enter' && e.shiftKey) {
      // Shift+Enter creates new block for other types
      e.preventDefault();
      handleBlur();
      onEnter();
    } else if (e.key === 'Backspace' && content === '' && index > 0) {
      e.preventDefault();
      onBackspace();
    }
  };

  const handleCommandSelect = (type) => {
    setShowCommandMenu(false);
    setContent('');
    onUpdate(block.id, { type, content: { text: '' } });
  };

  const changeBlockType = (newType) => {
    onUpdate(block.id, { type: newType });
  };
  
  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) onDragStart();
  };
  
  const handleTouchStart = (e) => {
    // Touch support for mobile/tablet
    if (onDragStart) onDragStart();
  };
  
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };
  
  const handleDragLeave = () => {
    setIsDragOver(false);
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (onDrop) onDrop();
  };
  
  const handleTouchEnd = (e) => {
    // Touch drop support
    setIsDragOver(false);
    if (onDrop) onDrop();
  };

  const renderBlock = () => {
    const commonProps = {
      ref: inputRef,
      value: content,
      onChange: (e) => handleContentChange(e.target.value),
      onBlur: handleBlur,
      onKeyDown: handleKeyDown,
      placeholder: 'Tippen Sie "/" für Befehle...',
      'data-testid': `block-input-${block.id}`,
      className: 'w-full outline-none bg-transparent resize-none overflow-hidden',
      rows: 1,
    };

    switch (block.type) {
      case 'heading1':
        return <textarea {...commonProps} className="w-full text-4xl font-bold outline-none bg-transparent resize-none overflow-hidden" />;
      case 'heading2':
        return <textarea {...commonProps} className="w-full text-3xl font-bold outline-none bg-transparent resize-none overflow-hidden" />;
      case 'heading3':
        return <textarea {...commonProps} className="w-full text-2xl font-semibold outline-none bg-transparent resize-none overflow-hidden" />;
      case 'todo':
        return (
          <div className="flex items-start space-x-2">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => {
                setChecked(e.target.checked);
                onUpdate(block.id, { content: { ...block.content, checked: e.target.checked, text: content } });
              }}
              className="mt-1 w-4 h-4 rounded border-gray-300"
            />
            <textarea {...commonProps} className={`flex-1 outline-none bg-transparent resize-none overflow-hidden ${checked ? 'line-through text-gray-400' : ''}`} />
          </div>
        );
      case 'bullet':
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-1.5">•</span>
            <textarea {...commonProps} className="flex-1 outline-none bg-transparent resize-none overflow-hidden" />
          </div>
        );
      case 'number':
        // Calculate the actual number based on consecutive number blocks
        let numberIndex = 1;
        for (let i = 0; i < index; i++) {
          if (allBlocks && allBlocks[i] && allBlocks[i].type === 'number') {
            numberIndex++;
          } else if (allBlocks && allBlocks[i] && allBlocks[i].type !== 'number') {
            // Reset counter if we hit a non-number block
            numberIndex = 1;
          }
        }
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-0.5">{numberIndex}.</span>
            <textarea {...commonProps} className="flex-1 outline-none bg-transparent resize-none overflow-hidden" />
          </div>
        );
      case 'toggle':
        return (
          <div>
            <div className="flex items-start space-x-2 cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
              <ChevronRight size={18} className={`mt-1 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              <textarea {...commonProps} onClick={(e) => e.stopPropagation()} className="flex-1 outline-none bg-transparent font-medium resize-none overflow-hidden" />
            </div>
          </div>
        );
      case 'quote':
        return (
          <div className="border-l-4 border-gray-300 pl-4">
            <textarea {...commonProps} className="w-full outline-none bg-transparent italic text-gray-700 resize-none overflow-hidden" />
          </div>
        );
      case 'divider':
        return <hr className="border-gray-300 my-2" />;
      case 'callout':
        return <CalloutBlock block={block} onUpdate={onUpdate} onDelete={onDelete} />;
      case 'toggle':
        return <ToggleBlock block={block} onUpdate={onUpdate} />;
      case 'image':
        return <ImageBlock block={block} onUpdate={onUpdate} onDelete={onDelete} />;
      case 'video':
        return <VideoBlock block={block} onUpdate={onUpdate} onDelete={onDelete} />;
      case 'file':
        return <FileBlock block={block} onUpdate={onUpdate} onDelete={onDelete} />;
      case 'table':
        return <TableBlock block={block} onUpdate={onUpdate} />;
      case 'code':
        return (
          <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm">
            <textarea {...commonProps} className="w-full outline-none bg-transparent resize-none" rows={5} />
          </div>
        );
      default:
        return <textarea {...commonProps} />;
    }
  };

  const filteredCommands = showCommandMenu
    ? BLOCK_TYPES.filter((bt) => bt.label.toLowerCase().includes(content.slice(1).toLowerCase()))
    : [];

  return (
    <div
      className={`notion-block group relative ${isDragOver ? 'border-t-2 border-blue-500' : ''}`}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
      data-block-id={block.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="absolute -left-12 top-1 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <div 
          className="p-1 hover:bg-gray-200 rounded cursor-move"
          draggable
          onDragStart={handleDragStart}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <GripVertical size={14} className="text-gray-400" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 hover:bg-gray-200 rounded">
              <MoreHorizontal size={14} className="text-gray-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 max-h-96 overflow-y-auto">
            <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">
              Text & Überschriften
            </div>
            {BLOCK_TYPES.slice(0, 4).map((bt) => {
              const Icon = bt.icon;
              return (
                <DropdownMenuItem key={bt.type} onClick={() => changeBlockType(bt.type)}>
                  <Icon size={16} className="mr-2" />
                  {bt.label}
                </DropdownMenuItem>
              );
            })}
            <div className="my-1 h-px bg-gray-200"></div>
            <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">
              Listen
            </div>
            {BLOCK_TYPES.slice(4, 8).map((bt) => {
              const Icon = bt.icon;
              return (
                <DropdownMenuItem key={bt.type} onClick={() => changeBlockType(bt.type)}>
                  <Icon size={16} className="mr-2" />
                  {bt.label}
                </DropdownMenuItem>
              );
            })}
            <div className="my-1 h-px bg-gray-200"></div>
            <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">
              Weiteres
            </div>
            {BLOCK_TYPES.slice(8, 12).map((bt) => {
              const Icon = bt.icon;
              return (
                <DropdownMenuItem key={bt.type} onClick={() => changeBlockType(bt.type)}>
                  <Icon size={16} className="mr-2" />
                  {bt.label}
                </DropdownMenuItem>
              );
            })}
            <div className="my-1 h-px bg-gray-200"></div>
            <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">
              Medien & Datenbank
            </div>
            {BLOCK_TYPES.slice(12).map((bt) => {
              const Icon = bt.icon;
              return (
                <DropdownMenuItem key={bt.type} onClick={() => changeBlockType(bt.type)}>
                  <Icon size={16} className="mr-2" />
                  {bt.label}
                </DropdownMenuItem>
              );
            })}
            <div className="my-1 h-px bg-gray-200"></div>
            <DropdownMenuItem onClick={() => onDelete(block.id)} className="text-red-600">
              <Trash2 size={16} className="mr-2" />
              Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {renderBlock()}
    </div>
  );
};

export default BlockRenderer;
