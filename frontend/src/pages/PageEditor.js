import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, Download, Upload, Plus } from 'lucide-react';
import Sidebar from '../components/SidebarNew';
import BlockRenderer from '../components/BlockRenderer';
import DatabaseBlock from '../components/DatabaseBlock';
import TextToolbar from '../components/TextToolbar';
import VersionHistory from '../components/VersionHistory';
import CommandMenu from '../components/CommandMenu';

const PageEditor = ({ user, onLogout, pageIdProp, isSlideIn = false }) => {
  const { pageId: urlPageId } = useParams();
  const pageId = pageIdProp || urlPageId; // Use prop if provided, otherwise URL param
  const navigate = useNavigate();
  const [page, setPage] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [draggedBlockId, setDraggedBlockId] = useState(null);
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [commandMenuPosition, setCommandMenuPosition] = useState({ top: 0, left: 0 });
  const pageContainerRef = useRef(null);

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
    if (title !== page?.title) {
      try {
        await api.patch(`/pages/${pageId}`, { title });
      } catch (error) {
        console.error('Failed to update title:', error);
      }
    }
  };

  const createBlock = async (type = 'text', position = blocks.length) => {
    try {
      const response = await api.post('/blocks', {
        type,
        content: { text: '' },
        page_id: pageId,
      });
      const newBlocks = [...blocks];
      newBlocks.splice(position, 0, response.data);
      setBlocks(newBlocks);
      return response.data;
    } catch (error) {
      console.error('Failed to create block:', error);
      toast.error('Fehler beim Erstellen des Blocks');
    }
  };

  const updateBlock = async (blockId, data) => {
    try {
      await api.patch(`/blocks/${blockId}`, data);
      setBlocks(blocks.map((b) => (b.id === blockId ? { ...b, ...data } : b)));
    } catch (error) {
      console.error('Failed to update block:', error);
    }
  };

  const deleteBlock = async (blockId) => {
    if (blocks.length <= 1) return; // Keep at least one block
    try {
      await api.delete(`/blocks/${blockId}`);
      setBlocks(blocks.filter((b) => b.id !== blockId));
    } catch (error) {
      console.error('Failed to delete block:', error);
    }
  };

  const handleCommandSelect = async (blockType) => {
    await createBlock(blockType, blocks.length);
    setShowCommandMenu(false);
  };

  const handleShowCommandMenu = (e) => {
    setCommandMenuPosition({
      top: e.clientY || window.innerHeight / 2,
      left: e.clientX || window.innerWidth / 2,
    });
    setShowCommandMenu(true);
  };
  
  const handleBlockDragStart = (blockId) => {
    setDraggedBlockId(blockId);
  };
  
  const handleBlockDrop = async (targetBlockId) => {
    if (!draggedBlockId || draggedBlockId === targetBlockId) {
      setDraggedBlockId(null);
      return;
    }
    
    const draggedIndex = blocks.findIndex(b => b.id === draggedBlockId);
    const targetIndex = blocks.findIndex(b => b.id === targetBlockId);
    
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    // Reorder blocks
    const newBlocks = [...blocks];
    const [removed] = newBlocks.splice(draggedIndex, 1);
    newBlocks.splice(targetIndex, 0, removed);
    
    setBlocks(newBlocks);
    setDraggedBlockId(null);
    
    // Update order in backend
    try {
      const blockIds = newBlocks.map(b => b.id);
      await api.patch(`/pages/${pageId}`, { 
        blocks: blockIds 
      });
      toast.success('Block verschoben');
    } catch (error) {
      console.error('Failed to reorder blocks:', error);
      toast.error('Fehler beim Verschieben');
      // Revert on error
      fetchPage();
    }
  };

  const handleExport = async (format = 'md') => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/pages/${pageId}/export?format=${format}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title || 'page'}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Seite exportiert');
    } catch (error) {
      console.error('Failed to export:', error);
      toast.error('Fehler beim Exportieren');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Different layout for SlideIn mode
  if (isSlideIn) {
    return (
      <div className="h-full overflow-y-auto p-6">
        <TextToolbar />
        <div className="notion-page max-w-4xl mx-auto" ref={pageContainerRef}>
          {/* Page Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={updatePage}
            placeholder="Unbenannte Seite"
            data-testid="page-title-input"
            className="w-full text-4xl font-bold mb-2 outline-none bg-transparent placeholder-gray-300"
          />

          {/* Date info */}
          {page?.created_at && (
            <div className="text-sm text-gray-400 mb-6">
              Erstellt: {new Date(page.created_at).toLocaleDateString('de-DE')}
              {page.updated_at && page.updated_at !== page.created_at && (
                <> • Bearbeitet: {new Date(page.updated_at).toLocaleDateString('de-DE')}</>
              )}
            </div>
          )}

          {/* Blocks */}
          {blocks.map((block, index) => (
            block.type === 'database' ? (
              <DatabaseBlock
                key={block.id}
                block={block}
                onUpdate={updateBlock}
                onDelete={() => deleteBlock(block.id)}
                onDragStart={() => setDraggedBlockId(block.id)}
                onDrop={() => handleBlockDrop(block.id)}
              />
            ) : (
              <BlockRenderer
                key={block.id}
                block={block}
                index={index}
                onUpdate={updateBlock}
                onDelete={deleteBlock}
                onAddBlock={addBlock}
                onDragStart={() => setDraggedBlockId(block.id)}
                onDrop={() => handleBlockDrop(block.id)}
              />
            )
          ))}

          {/* Empty click area */}
          <div
            className="empty-click-area min-h-[200px] cursor-text text-gray-400 text-sm p-4"
            onClick={() => {
              if (blocks.length === 0) {
                addBlock(null, 'text', '', 0);
              }
            }}
          >
            {blocks.length === 0 && 'Klicken Sie hier oder tippen Sie "/" für Befehle'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white">
      <Sidebar user={user} onLogout={onLogout} currentPageId={pageId} />
      <TextToolbar />

      <div className="flex-1 overflow-y-auto">
        <div className="notion-page" ref={pageContainerRef}>
          <div className="flex items-center justify-between mb-4">
            <Button variant="ghost" onClick={() => navigate('/')} data-testid="back-to-workspace">
              <ArrowLeft size={16} className="mr-2" />
              Zurück
            </Button>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => handleExport('md')}>
                <Download size={16} className="mr-2" />
                Als Markdown
              </Button>
              <VersionHistory pageId={pageId} />
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={updateTitle}
            placeholder="Unbenannte Seite"
            data-testid="page-title-input"
            className="text-5xl font-bold w-full outline-none mb-2 placeholder-gray-300"
          />
          
          {page && (
            <div className="flex items-center space-x-4 text-sm text-gray-500 mb-8 pb-4 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Erstellt: {new Date(page.created_at).toLocaleDateString('de-DE', { 
                  day: '2-digit', 
                  month: 'long', 
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</span>
              </div>
              <div className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Geändert: {new Date(page.updated_at).toLocaleDateString('de-DE', { 
                  day: '2-digit', 
                  month: 'long', 
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {blocks.map((block, index) => (
              block.type === 'database' ? (
                <DatabaseBlock
                  key={block.id}
                  block={block}
                  pageId={pageId}
                  onUpdate={updateBlock}
                  onDelete={deleteBlock}
                  onDragStart={() => handleBlockDragStart(block.id)}
                  onDrop={() => handleBlockDrop(block.id)}
                />
              ) : (
                <BlockRenderer
                  key={block.id}
                  block={block}
                  index={index}
                  totalBlocks={blocks.length}
                  allBlocks={blocks}
                  onUpdate={updateBlock}
                  onDelete={deleteBlock}
                  onEnter={() => {
                    // For list types, create same type. For others, create text
                    const newType = ['bullet', 'number', 'todo'].includes(block.type) ? block.type : 'text';
                    createBlock(newType, index + 1);
                  }}
                  onBackspace={() => deleteBlock(block.id)}
                  onDragStart={() => handleBlockDragStart(block.id)}
                  onDrop={() => handleBlockDrop(block.id)}
                />
              )
            ))}
          </div>

          {/* Empty click area to add new blocks */}
          <div
            className="min-h-[400px] cursor-text"
            onClick={() => {
              createBlock('text', blocks.length);
            }}
          >
            {blocks.length === 0 && (
              <div className="text-gray-400 text-sm p-4">
                Klicken Sie hier um zu schreiben, oder tippen Sie "/" für Befehle
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Command Menu */}
      {showCommandMenu && (
        <CommandMenu
          onSelect={handleCommandSelect}
          onClose={() => setShowCommandMenu(false)}
          position={commandMenuPosition}
        />
      )}
    </div>
  );
};

export default PageEditor;
