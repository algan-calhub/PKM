import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Plus,
  GripVertical,
  Trash2,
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

const BLOCK_TYPES = [
  { type: 'text', label: 'Text', icon: Type },
  { type: 'heading1', label: 'Heading 1', icon: Heading1 },
  { type: 'heading2', label: 'Heading 2', icon: Heading2 },
  { type: 'heading3', label: 'Heading 3', icon: Heading3 },
  { type: 'todo', label: 'To-do', icon: CheckSquare },
  { type: 'bullet', label: 'Bullet List', icon: List },
  { type: 'number', label: 'Numbered List', icon: ListOrdered },
  { type: 'toggle', label: 'Toggle', icon: ChevronRight },
  { type: 'quote', label: 'Quote', icon: Quote },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'callout', label: 'Callout', icon: AlertCircle },
  { type: 'code', label: 'Code', icon: Code },
];

const BlockComponent = ({ block, onUpdate, onDelete }) => {
  const [content, setContent] = useState(block.content.text || '');
  const [checked, setChecked] = useState(block.content.checked || false);
  const [isOpen, setIsOpen] = useState(block.content.isOpen !== false);
  const [showMenu, setShowMenu] = useState(false);

  const handleBlur = () => {
    if (content !== block.content.text) {
      onUpdate(block.id, { content: { ...block.content, text: content } });
    }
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

  const renderBlock = () => {
    switch (block.type) {
      case 'heading1':
        return (
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleBlur}
            placeholder="Heading 1"
            data-testid={`block-input-${block.id}`}
            className="w-full text-4xl font-bold outline-none bg-transparent"
          />
        );
      case 'heading2':
        return (
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleBlur}
            placeholder="Heading 2"
            data-testid={`block-input-${block.id}`}
            className="w-full text-3xl font-bold outline-none bg-transparent"
          />
        );
      case 'heading3':
        return (
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleBlur}
            placeholder="Heading 3"
            data-testid={`block-input-${block.id}`}
            className="w-full text-2xl font-semibold outline-none bg-transparent"
          />
        );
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
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="To-do"
              data-testid={`block-input-${block.id}`}
              className={`flex-1 outline-none bg-transparent ${checked ? 'line-through text-gray-400' : ''}`}
            />
          </div>
        );
      case 'bullet':
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-1.5">•</span>
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="List item"
              data-testid={`block-input-${block.id}`}
              className="flex-1 outline-none bg-transparent"
            />
          </div>
        );
      case 'number':
        return (
          <div className="flex items-start space-x-2">
            <span className="mt-0.5">1.</span>
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="List item"
              data-testid={`block-input-${block.id}`}
              className="flex-1 outline-none bg-transparent"
            />
          </div>
        );
      case 'toggle':
        return (
          <div>
            <div className="flex items-start space-x-2 cursor-pointer" onClick={handleToggle}>
              <ChevronRight
                size={18}
                className={`mt-1 transition-transform ${isOpen ? 'rotate-90' : ''}`}
              />
              <input
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onBlur={handleBlur}
                onClick={(e) => e.stopPropagation()}
                placeholder="Toggle"
                data-testid={`block-input-${block.id}`}
                className="flex-1 outline-none bg-transparent font-medium"
              />
            </div>
            {isOpen && (
              <div className="ml-6 mt-2 text-gray-600">
                <input
                  type="text"
                  placeholder="Toggle content..."
                  className="w-full outline-none bg-transparent"
                />
              </div>
            )}
          </div>
        );
      case 'quote':
        return (
          <div className="border-l-4 border-gray-300 pl-4">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="Quote"
              data-testid={`block-input-${block.id}`}
              className="w-full outline-none bg-transparent italic text-gray-700"
            />
          </div>
        );
      case 'divider':
        return <hr className="border-gray-300 my-2" />;
      case 'callout':
        return (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start space-x-3">
            <AlertCircle size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="Callout"
              data-testid={`block-input-${block.id}`}
              className="flex-1 outline-none bg-transparent"
            />
          </div>
        );
      case 'code':
        return (
          <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={handleBlur}
              placeholder="Code"
              data-testid={`block-input-${block.id}`}
              className="w-full outline-none bg-transparent resize-none"
              rows={3}
            />
          </div>
        );
      default:
        return (
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleBlur}
            placeholder="Type something..."
            data-testid={`block-input-${block.id}`}
            className="w-full outline-none bg-transparent"
          />
        );
    }
  };

  return (
    <div
      className="notion-block group relative"
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
      data-testid={`block-${block.id}`}
    >
      {showMenu && (
        <div className="absolute -left-8 top-1 flex items-center space-x-1 block-handle">
          <button className="p-1 hover:bg-gray-200 rounded cursor-move">
            <GripVertical size={14} className="text-gray-400" />
          </button>
          <button
            onClick={() => onDelete(block.id)}
            data-testid={`delete-block-${block.id}`}
            className="p-1 hover:bg-red-100 rounded text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {renderBlock()}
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
  const [showBlockMenu, setShowBlockMenu] = useState(false);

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
      setBlocks(blocksRes.data);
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
        toast.success('Titel aktualisiert');
      } catch (error) {
        console.error('Failed to update title:', error);
        toast.error('Fehler beim Aktualisieren des Titels');
      }
    }
  };

  const addBlock = async (type) => {
    try {
      const response = await api.post('/blocks', {
        type,
        content: { text: '' },
        page_id: pageId,
      });
      setBlocks([...blocks, response.data]);
      setShowBlockMenu(false);
    } catch (error) {
      console.error('Failed to create block:', error);
      toast.error('Fehler beim Erstellen des Blocks');
    }
  };

  const updateBlock = async (blockId, data) => {
    try {
      await api.patch(`/blocks/${blockId}`, data);
    } catch (error) {
      console.error('Failed to update block:', error);
      toast.error('Fehler beim Aktualisieren des Blocks');
    }
  };

  const deleteBlock = async (blockId) => {
    try {
      await api.delete(`/blocks/${blockId}`);
      setBlocks(blocks.filter((b) => b.id !== blockId));
      toast.success('Block gelöscht');
    } catch (error) {
      console.error('Failed to delete block:', error);
      toast.error('Fehler beim Löschen des Blocks');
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
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            data-testid="back-to-workspace"
            className="mb-4"
          >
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

          <div className="space-y-1 mb-8">
            {blocks.map((block) => (
              <BlockComponent
                key={block.id}
                block={block}
                onUpdate={updateBlock}
                onDelete={deleteBlock}
              />
            ))}
          </div>

          <div className="relative">
            <Button
              variant="ghost"
              onClick={() => setShowBlockMenu(!showBlockMenu)}
              data-testid="add-block-button"
              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <Plus size={16} className="mr-2" />
              Block hinzufügen
            </Button>

            {showBlockMenu && (
              <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-10 w-64 max-h-96 overflow-y-auto">
                <div className="p-2">
                  {BLOCK_TYPES.map((blockType) => {
                    const Icon = blockType.icon;
                    return (
                      <button
                        key={blockType.type}
                        onClick={() => addBlock(blockType.type)}
                        data-testid={`add-block-${blockType.type}`}
                        className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-md transition-colors text-left"
                      >
                        <Icon size={18} className="text-gray-500" />
                        <span className="text-sm">{blockType.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PageEditor;
