import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  ArrowLeft,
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
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';

const BLOCK_TYPES = [
  { type: 'text', label: 'Text', icon: Type, shortcut: 'text' },
  { type: 'heading1', label: 'Heading 1', icon: Heading1, shortcut: 'h1' },
  { type: 'heading2', label: 'Heading 2', icon: Heading2, shortcut: 'h2' },
  { type: 'heading3', label: 'Heading 3', icon: Heading3, shortcut: 'h3' },
  { type: 'todo', label: 'To-do', icon: CheckSquare, shortcut: 'todo' },
  { type: 'bullet', label: 'Bullet List', icon: List, shortcut: 'bullet' },
  { type: 'number', label: 'Numbered List', icon: ListOrdered, shortcut: 'number' },
  { type: 'toggle', label: 'Toggle', icon: ChevronRight, shortcut: 'toggle' },
  { type: 'quote', label: 'Quote', icon: Quote, shortcut: 'quote' },
  { type: 'divider', label: 'Divider', icon: Minus, shortcut: 'divider' },
  { type: 'callout', label: 'Callout', icon: AlertCircle, shortcut: 'callout' },
  { type: 'code', label: 'Code', icon: Code, shortcut: 'code' },
];

const BlockComponent = ({ block, onUpdate, onDelete, onEnter, onBackspace, index, totalBlocks }) => {
  const [content, setContent] = useState(block.content.text || '');
  const [checked, setChecked] = useState(block.content.checked || false);
  const [isOpen, setIsOpen] = useState(block.content.isOpen !== false);
  const [showMenu, setShowMenu] = useState(false);
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);
  const blockRef = useRef(null);

  const handleContentChange = (newContent) => {
    setContent(newContent);
    // Check for command menu trigger
    if (newContent.startsWith('/')) {
      setShowCommandMenu(true);
    } else {
      setShowCommandMenu(false);
    }
  };

  const handleBlur = () => {
    if (content !== block.content.text) {
      onUpdate(block.id, { content: { ...block.content, text: content } });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleBlur();
      onEnter(index);
    } else if (e.key === 'Backspace' && content === '' && index > 0) {
      e.preventDefault();
      onBackspace(index);
    }
  };

  const handleCommandSelect = (type) => {
    setShowCommandMenu(false);
    setContent('');
    onUpdate(block.id, { type, content: { text: '' } });
  };

  const handleCheckChange = (newChecked) => {
    setChecked(newChecked);
    onUpdate(block.id, { content: { ...block.content, checked: newChecked, text: content } });
  };

  const handleToggle = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);
    onUpdate(block.id, { content: { ...block.content, isOpen: newIsOpen, text: content } });
  };

  const changeBlockType = (newType) => {
    onUpdate(block.id, { type: newType });
  };

  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', block.id);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId !== block.id) {
      // Handle reordering - you'd implement this in parent
    }
  };

  const renderBlock = () => {
    const commonProps = {
      ref: inputRef,
      value: content,
      onChange: (e) => handleContentChange(e.target.value),
      onBlur: handleBlur,
      onKeyDown: handleKeyDown,
      placeholder: 'Tippen Sie "/" für Befehle oder beginnen Sie zu schreiben...',
      'data-testid': `block-input-${block.id}`,
      className: 'w-full outline-none bg-transparent',
    };

    switch (block.type) {
      case 'heading1':
        return <input {...commonProps} className="w-full text-4xl font-bold outline-none bg-transparent" placeholder="Überschrift 1" />;
      case 'heading2':
        return <input {...commonProps} className="w-full text-3xl font-bold outline-none bg-transparent" placeholder="Überschrift 2" />;
      case 'heading3':
        return <input {...commonProps} className="w-full text-2xl font-semibold outline-none bg-transparent" placeholder="Überschrift 3" />;
      case 'todo':
        return (
          <div className="flex items-start space-x-2">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => handleCheckChange(e.target.checked)}
              data-testid={`block-checkbox-${block.id}`}
              className="mt-1 w-4 h-4 rounded border-gray-300"
            />
            <input {...commonProps} className={`flex-1 outline-none bg-transparent ${checked ? 'line-through text-gray-400' : ''}`} placeholder="Aufgabe" />
          </div>
        );
      case 'bullet':
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-1.5">•</span>
            <input {...commonProps} className="flex-1 outline-none bg-transparent" placeholder="Listeneintrag" />
          </div>
        );
      case 'number':
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-0.5">1.</span>
            <input {...commonProps} className="flex-1 outline-none bg-transparent" placeholder="Listeneintrag" />
          </div>
        );
      case 'toggle':
        return (
          <div>
            <div className="flex items-start space-x-2 cursor-pointer" onClick={handleToggle}>
              <ChevronRight size={18} className={`mt-1 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              <input {...commonProps} onClick={(e) => e.stopPropagation()} className="flex-1 outline-none bg-transparent font-medium" placeholder="Toggle" />
            </div>
            {isOpen && <div className="ml-6 mt-2 text-gray-600"><input type="text" placeholder="Toggle-Inhalt..." className="w-full outline-none bg-transparent" /></div>}
          </div>
        );
      case 'quote':
        return (
          <div className="border-l-4 border-gray-300 pl-4">
            <input {...commonProps} className="w-full outline-none bg-transparent italic text-gray-700" placeholder="Zitat" />
          </div>
        );
      case 'divider':
        return <hr className="border-gray-300 my-2" />;
      case 'callout':
        return (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start space-x-3">
            <AlertCircle size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <input {...commonProps} className="flex-1 outline-none bg-transparent" placeholder="Hinweis" />
          </div>
        );
      case 'code':
        return (
          <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm">
            <textarea {...commonProps} className="w-full outline-none bg-transparent resize-none" rows={3} placeholder="Code" />
          </div>
        );
      default:
        return <input {...commonProps} />;
    }
  };

  const filteredCommands = showCommandMenu
    ? BLOCK_TYPES.filter((bt) => bt.label.toLowerCase().includes(content.slice(1).toLowerCase()) || bt.shortcut.includes(content.slice(1).toLowerCase()))
    : [];

  return (
    <div
      ref={blockRef}
      className={`notion-block group relative ${dragOver ? 'border-t-2 border-blue-500' : ''}`}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
      data-testid={`block-${block.id}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {showMenu && (
        <div className="absolute -left-12 top-1 flex items-center space-x-1 block-handle">
          <div draggable onDragStart={handleDragStart} className="p-1 hover:bg-gray-200 rounded cursor-move">
            <GripVertical size={14} className="text-gray-400" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1 hover:bg-gray-200 rounded">
                <MoreHorizontal size={14} className="text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {BLOCK_TYPES.map((bt) => {
                const Icon = bt.icon;
                return (
                  <DropdownMenuItem key={bt.type} onClick={() => changeBlockType(bt.type)}>
                    <Icon size={16} className="mr-2" />
                    {bt.label}
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuItem onClick={() => onDelete(block.id)} className="text-red-600" data-testid={`delete-block-${block.id}`}>
                <Trash2 size={16} className="mr-2" />
                Löschen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {renderBlock()}
      {showCommandMenu && filteredCommands.length > 0 && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-10 w-64 max-h-64 overflow-y-auto">
          <div className="p-1">
            {filteredCommands.map((bt) => {
              const Icon = bt.icon;
              return (
                <button
                  key={bt.type}
                  onClick={() => handleCommandSelect(bt.type)}
                  className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-md transition-colors text-left"
                >
                  <Icon size={18} className="text-gray-500" />
                  <span className="text-sm">{bt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const PageEditor = ({ user, onLogout }) => {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPage();
  }, [pageId]);

  const fetchPage = async () => {
    try {
      const [pageRes, blocksRes] = await Promise.all([
        api.get(`/pages/${pageId}`),
        api.get(`/pages/${pageId}/blocks`),
      ]);
      setPage(pageRes.data);
      setTitle(pageRes.data.title);
      
      // If no blocks, create an empty text block
      if (blocksRes.data.length === 0) {
        const response = await api.post('/blocks', {
          type: 'text',
          content: { text: '' },
          page_id: pageId,
        });
        setBlocks([response.data]);
      } else {
        setBlocks(blocksRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch page:', error);
      toast.error('Fehler beim Laden der Seite');
    } finally {
      setLoading(false);
    }
  };

  const updateTitle = async () => {
    if (title !== page.title) {
      try {
        await api.patch(`/pages/${pageId}`, { title });
      } catch (error) {
        console.error('Failed to update title:', error);
        toast.error('Fehler beim Aktualisieren des Titels');
      }
    }
  };

  const updateBlock = async (blockId, data) => {
    try {
      await api.patch(`/blocks/${blockId}`, data);
      // Update local state
      setBlocks(blocks.map((b) => (b.id === blockId ? { ...b, ...data } : b)));
    } catch (error) {
      console.error('Failed to update block:', error);
      toast.error('Fehler beim Aktualisieren des Blocks');
    }
  };

  const deleteBlock = async (blockId) => {
    try {
      await api.delete(`/blocks/${blockId}`);
      setBlocks(blocks.filter((b) => b.id !== blockId));
    } catch (error) {
      console.error('Failed to delete block:', error);
      toast.error('Fehler beim Löschen des Blocks');
    }
  };

  const handleEnter = async (index) => {
    try {
      const response = await api.post('/blocks', {
        type: 'text',
        content: { text: '' },
        page_id: pageId,
      });
      const newBlocks = [...blocks];
      newBlocks.splice(index + 1, 0, response.data);
      setBlocks(newBlocks);
      
      // Focus the new block after a short delay
      setTimeout(() => {
        const inputs = document.querySelectorAll('[data-testid^="block-input-"]');
        if (inputs[index + 1]) {
          inputs[index + 1].focus();
        }
      }, 50);
    } catch (error) {
      console.error('Failed to create block:', error);
      toast.error('Fehler beim Erstellen des Blocks');
    }
  };

  const handleBackspace = async (index) => {
    if (blocks.length > 1) {
      await deleteBlock(blocks[index].id);
      // Focus previous block
      setTimeout(() => {
        const inputs = document.querySelectorAll('[data-testid^="block-input-"]');
        if (inputs[index - 1]) {
          inputs[index - 1].focus();
        }
      }, 50);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white">
      <Sidebar user={user} onLogout={onLogout} currentPageId={pageId} />

      <div className="flex-1 overflow-y-auto">
        <div className="notion-page">
          <Button variant="ghost" onClick={() => navigate('/')} data-testid="back-to-workspace" className="mb-4">
            <ArrowLeft size={16} className="mr-2" />
            Zurück
          </Button>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={updateTitle}
            placeholder="Unbenannte Seite"
            data-testid="page-title-input"
            className="text-5xl font-bold w-full outline-none mb-4 placeholder-gray-300"
          />

          <div className="space-y-1">
            {blocks.map((block, index) => (
              <BlockComponent
                key={block.id}
                block={block}
                onUpdate={updateBlock}
                onDelete={deleteBlock}
                onEnter={handleEnter}
                onBackspace={handleBackspace}
                index={index}
                totalBlocks={blocks.length}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PageEditor;
