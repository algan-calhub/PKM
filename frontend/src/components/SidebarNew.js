import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { toast } from 'sonner';
import TrashPanel from './TrashPanel';
import UserMenu from './UserMenu';
import ImportModal from './ImportModal';
import {
  Plus,
  FileText,
  LogOut,
  Search,
  MoreHorizontal,
  Trash2,
  ChevronRight,
  ChevronDown,
  Folder as FolderIcon,
  FolderPlus,
  Edit2,
  Upload,
} from 'lucide-react';

const SidebarNew = ({ user, onLogout, currentPageId }) => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [folders, setFolders] = useState([]);
  const [pages, setPages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState({});
  const [expandedFolders, setExpandedFolders] = useState({});
  const [draggedItem, setDraggedItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [itemToMove, setItemToMove] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [trashPanelOpen, setTrashPanelOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [importModalOpen, setImportModalOpen] = useState(false);
  const editInputRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Auto-focus and select text when editing starts
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handleDelete = async () => {
    if (!itemToDelete) return;
    
    try {
      const { id, type } = itemToDelete;
      
      if (type === 'project') {
        await api.delete(`/projects/${id}`);
        toast.success('Projekt gelöscht');
      } else if (type === 'folder') {
        await api.delete(`/folders/${id}`);
        toast.success('Ordner gelöscht');
      } else if (type === 'page') {
        await api.delete(`/pages/${id}`);
        if (currentPageId === id) navigate('/');
        toast.success('Seite gelöscht');
      }
      
      await fetchData();
    } catch (error) {
      console.error('Failed to delete:', error);
      toast.error('Fehler beim Löschen');
    } finally {
      setDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    console.log('=== handleBulkDelete called ===');
    console.log('selectedItems size:', selectedItems.size);
    console.log('selectedItems:', Array.from(selectedItems));
    console.log('projects count:', projects.length);
    console.log('folders count:', folders.length);
    console.log('pages count:', pages.length);
    
    if (selectedItems.size === 0) {
      console.log('No items selected');
      toast.error('Keine Elemente ausgewählt');
      return;
    }
    
    const selectedData = [];
    selectedItems.forEach(key => {
      console.log('Processing key:', key);
      // Split only at the first hyphen to get type and full UUID
      const firstHyphenIndex = key.indexOf('-');
      const type = key.substring(0, firstHyphenIndex);
      const id = key.substring(firstHyphenIndex + 1);
      console.log('  -> Parsed type:', type, 'id:', id);
      let item;
      
      if (type === 'project') {
        item = projects.find(p => p.id === id);
        console.log('  -> Project found:', !!item);
        if (item) selectedData.push({ ...item, type: 'project' });
      } else if (type === 'folder') {
        item = folders.find(f => f.id === id);
        console.log('  -> Folder found:', !!item);
        if (item) selectedData.push({ ...item, type: 'folder' });
      } else if (type === 'page') {
        item = pages.find(p => p.id === id);
        console.log('  -> Page found:', !!item);
        if (item) selectedData.push({ ...item, type: 'page' });
      }
    });
    
    console.log('selectedData count:', selectedData.length);
    console.log('Selected data:', selectedData);
    
    const itemNames = selectedData.map(item => 
      item.name || item.title || 'Unbenannt'
    ).slice(0, 3).join(', ');
    const displayText = selectedData.length > 3 
      ? `${itemNames} und ${selectedData.length - 3} weitere` 
      : itemNames;
    
    if (!window.confirm(`${selectedData.length} Elemente löschen: ${displayText}?`)) {
      return;
    }
    
    try {
      for (const item of selectedData) {
        console.log('Deleting:', item);
        if (item.type === 'project') {
          await api.delete(`/projects/${item.id}`);
        } else if (item.type === 'folder') {
          await api.delete(`/folders/${item.id}`);
        } else if (item.type === 'page') {
          await api.delete(`/pages/${item.id}`);
        }
      }
      
      toast.success(`${selectedData.length} Elemente wurden gelöscht`);
      setSelectedItems(new Set());
      setMultiSelectMode(false);
      await fetchData();
    } catch (error) {
      console.error('Bulk delete failed:', error);
      toast.error('Fehler beim Löschen der Elemente');
    }
  };

  const fetchData = async () => {
    try {
      const [projectsRes, foldersRes, pagesRes] = await Promise.all([
        api.get('/projects'),
        api.get('/folders'),
        api.get('/pages'),
      ]);
      setProjects(projectsRes.data);
      setFolders(foldersRes.data);
      setPages(pagesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const createProject = async () => {
    try {
      const response = await api.post('/projects', { name: 'Neues Projekt' });
      toast.success('Projekt erstellt');
      await fetchData();
      // Enter edit mode immediately
      setEditingId(response.data.id);
      setEditingName(response.data.name);
    } catch (error) {
      console.error('Failed to create project:', error);
      toast.error('Fehler beim Erstellen');
    }
  };

  const createFolder = async (projectId = null) => {
    try {
      const response = await api.post('/folders', {
        name: 'Neuer Ordner',
        project_id: projectId,
      });
      toast.success('Ordner erstellt');
      await fetchData();
      // Enter edit mode immediately
      setEditingId(response.data.id);
      setEditingName(response.data.name);
    } catch (error) {
      console.error('Failed to create folder:', error);
      toast.error('Fehler beim Erstellen');
    }
  };

  const createPage = async (folderId = null, projectId = null) => {
    try {
      const response = await api.post('/pages', {
        title: 'Unbenannte Seite',
        folder_id: folderId,
        project_id: projectId,
      });
      const newPage = response.data;
      navigate(`/page/${newPage.id}`);
      toast.success('Seite erstellt');
      await fetchData(); // Re-fetch to ensure UI updates
    } catch (error) {
      console.error('Failed to create page:', error);
      toast.error('Fehler beim Erstellen der Seite');
    }
  };

  const handleImportPage = async (content, title) => {
    try {
      const response = await api.post('/pages/import', {
        content,
        title,
      });
      const newPage = response.data;
      navigate(`/page/${newPage.id}`);
      await fetchData();
    } catch (error) {
      console.error('Failed to import page:', error);
      throw error;
    }
  };

  const handleDragStart = (item, type) => {
    setDraggedItem({ ...item, type });
  };

  const handleDrop = async (targetId, targetType) => {
    if (!draggedItem) return;

    try {
      if (draggedItem.type === 'page') {
        const updateData = {};
        if (targetType === 'folder') {
          updateData.folder_id = targetId;
        } else if (targetType === 'project') {
          updateData.project_id = targetId;
          updateData.folder_id = null;
        }
        await api.patch(`/pages/${draggedItem.id}`, updateData);
      } else if (draggedItem.type === 'folder' && targetType === 'project') {
        await api.put(`/folders/${draggedItem.id}`, { project_id: targetId });
      }
      toast.success('Verschoben');
      await fetchData(); // Re-fetch instead of reload
    } catch (error) {
      console.error('Failed to move item:', error);
      toast.error('Fehler beim Verschieben');
    }
    setDraggedItem(null);
  };

  const updateName = async (id, type, newName) => {
    if (!newName || newName.trim() === '') {
      setEditingId(null);
      return;
    }
    
    try {
      if (type === 'project') {
        await api.put(`/projects/${id}`, { name: newName });
        // Update local state immediately
        setProjects(prev => prev.map(p => p.id === id ? { ...p, name: newName } : p));
      } else if (type === 'folder') {
        await api.put(`/folders/${id}`, { name: newName });
        setFolders(prev => prev.map(f => f.id === id ? { ...f, name: newName } : f));
      } else if (type === 'page') {
        await api.patch(`/pages/${id}`, { title: newName });
        setPages(prev => prev.map(p => p.id === id ? { ...p, title: newName } : p));
      }
      setEditingId(null);
      toast.success('Umbenannt');
      // Fetch fresh data from server
      await fetchData();
    } catch (error) {
      console.error('Failed to rename:', error);
      toast.error('Fehler beim Umbenennen');
      setEditingId(null);
    }
  };

  const renderPage = (page) => (
    <div
      key={page.id}
      draggable
      onDragStart={() => handleDragStart(page, 'page')}
      onClick={(e) => {
        // Only navigate if not in multi-select mode
        if (!multiSelectMode) {
          navigate(`/page/${page.id}`);
        }
      }}
      className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer hover:bg-gray-100 ${
        currentPageId === page.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
      } ${multiSelectMode && selectedItems.has(`page-${page.id}`) ? 'bg-blue-100' : ''}`}
    >
      <div className="flex items-center flex-1 min-w-0">
        {/* Multi-select checkbox */}
        {multiSelectMode && (
          <input
            type="checkbox"
            checked={selectedItems.has(`page-${page.id}`)}
            onChange={(e) => {
              e.stopPropagation();
              const newSelected = new Set(selectedItems);
              const key = `page-${page.id}`;
              if (newSelected.has(key)) {
                newSelected.delete(key);
              } else {
                newSelected.add(key);
              }
              setSelectedItems(newSelected);
            }}
            onClick={(e) => e.stopPropagation()}
            className="mr-2 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
        )}
        <FileText size={14} className="mr-2 flex-shrink-0" />
        {editingId === page.id ? (
          <input
            ref={editInputRef}
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            onBlur={() => updateName(page.id, 'page', editingName)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateName(page.id, 'page', editingName);
              if (e.key === 'Escape') setEditingId(null);
            }}
            className="flex-1 bg-transparent outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="truncate text-sm">{page.title || 'Unbenannte Seite'}</span>
        )}
      </div>
      <div className="relative">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setOpenDropdown(openDropdown === `page-${page.id}` ? null : `page-${page.id}`);
          }}
          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded"
        >
          <MoreHorizontal size={14} />
        </button>
        {openDropdown === `page-${page.id}` && (
          <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg border border-gray-200 py-1 z-50">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown(null);
                setEditingId(page.id);
                setEditingName(page.title);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
            >
              <Edit2 size={14} className="mr-2" />
              Umbenennen
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown(null);
                setItemToMove({ ...page, type: 'page' });
                setMoveDialogOpen(true);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
            >
              <FolderIcon size={14} className="mr-2" />
              Verschieben
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown(null);
                setItemToDelete({ id: page.id, type: 'page', name: page.title });
                setDeleteDialogOpen(true);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center text-red-600"
            >
              <Trash2 size={14} className="mr-2" />
              Löschen
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderFolder = (folder) => {
    const folderPages = pages.filter((p) => p.folder_id === folder.id);
    const isExpanded = expandedFolders[folder.id];

    return (
      <div key={folder.id} className="ml-2">
        <div
          draggable
          onDragStart={() => handleDragStart(folder, 'folder')}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => handleDrop(folder.id, 'folder')}
          className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer hover:bg-gray-100 ${
            multiSelectMode && selectedItems.has(`folder-${folder.id}`) ? 'bg-blue-100' : ''
          }`}
        >
          <div className="flex items-center flex-1">
            {/* Multi-select checkbox */}
            {multiSelectMode && (
              <input
                type="checkbox"
                checked={selectedItems.has(`folder-${folder.id}`)}
                onChange={(e) => {
                  e.stopPropagation();
                  const newSelected = new Set(selectedItems);
                  const key = `folder-${folder.id}`;
                  if (newSelected.has(key)) {
                    newSelected.delete(key);
                  } else {
                    newSelected.add(key);
                  }
                  setSelectedItems(newSelected);
                }}
                onClick={(e) => e.stopPropagation()}
                className="mr-2 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
            )}
            
            <div 
              className="flex items-center flex-1"
              onClick={() => setExpandedFolders({ ...expandedFolders, [folder.id]: !isExpanded })}
            >
              {isExpanded ? <ChevronDown size={14} className="mr-1" /> : <ChevronRight size={14} className="mr-1" />}
              <FolderIcon size={14} className="mr-2 text-yellow-600" />
              {editingId === folder.id ? (
              <input
                ref={editInputRef}
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => updateName(folder.id, 'folder', editingName)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') updateName(folder.id, 'folder', editingName);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                className="flex-1 bg-transparent outline-none text-sm"
                onClick={(e) => e.stopPropagation()}
              />
              ) : (
                <span className="truncate text-sm font-medium">{folder.name}</span>
              )}
            </div>
          </div>
          <div className="relative">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setOpenDropdown(openDropdown === `folder-${folder.id}` ? null : `folder-${folder.id}`);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded"
            >
              <MoreHorizontal size={14} />
            </button>
            {openDropdown === `folder-${folder.id}` && (
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg border border-gray-200 py-1 z-50">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(null);
                    createPage(folder.id);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
                >
                  <Plus size={14} className="mr-2" />
                  Seite hinzufügen
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(null);
                    setEditingId(folder.id);
                    setEditingName(folder.name);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
                >
                  <Edit2 size={14} className="mr-2" />
                  Umbenennen
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(null);
                    setItemToMove({ ...folder, type: 'folder' });
                    setMoveDialogOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
                >
                  <FolderIcon size={14} className="mr-2" />
                  Verschieben
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDropdown(null);
                    setItemToDelete({ id: folder.id, type: 'folder', name: folder.name });
                    setDeleteDialogOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center text-red-600"
                >
                  <Trash2 size={14} className="mr-2" />
                  Löschen
                </button>
              </div>
            )}
          </div>
        </div>
        {isExpanded && (
          <div className="ml-4">
            {folderPages.map(renderPage)}
          </div>
        )}
      </div>
    );
  };

  const renderProject = (project) => {
    const projectFolders = folders.filter((f) => f.project_id === project.id);
    const projectPages = pages.filter((p) => p.project_id === project.id && !p.folder_id);
    const isExpanded = expandedProjects[project.id];

    return (
      <div key={project.id} className="mb-4">
        {/* Project Header - LIKE "SEITEN" (grey section header) */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => handleDrop(project.id, 'project')}
          className="group flex items-center justify-between mb-2 px-3"
        >
          <div className="flex items-center flex-1">
            {/* Multi-select checkbox */}
            {multiSelectMode && (
              <input
                type="checkbox"
                checked={selectedItems.has(`project-${project.id}`)}
                onChange={(e) => {
                  e.stopPropagation();
                  const newSelected = new Set(selectedItems);
                  const key = `project-${project.id}`;
                  if (newSelected.has(key)) {
                    newSelected.delete(key);
                  } else {
                    newSelected.add(key);
                  }
                  setSelectedItems(newSelected);
                }}
                onClick={(e) => e.stopPropagation()}
                className="mr-2 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
            )}
            
            <div 
              className="flex items-center flex-1 cursor-pointer" 
              onClick={() => setExpandedProjects({ ...expandedProjects, [project.id]: !isExpanded })}
            >
              {isExpanded ? <ChevronDown size={12} className="mr-2 text-gray-500" /> : <ChevronRight size={12} className="mr-2 text-gray-500" />}
            {editingId === project.id ? (
              <input
                ref={editInputRef}
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => updateName(project.id, 'project', editingName)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') updateName(project.id, 'project', editingName);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                className="flex-1 bg-transparent outline-none text-xs font-semibold uppercase text-gray-600"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="text-xs font-semibold text-gray-500 uppercase">{project.name}</span>
            )}
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <button onClick={(e) => { e.stopPropagation(); createPage(null, project.id); }} className="text-gray-500 hover:text-gray-700">
              <Plus size={14} />
            </button>
            
            {/* Custom 3-dot menu for project */}
            <div className="relative opacity-0 group-hover:opacity-100">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdown(openDropdown === `project-${project.id}` ? null : `project-${project.id}`);
                }}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <MoreHorizontal size={14} className="text-gray-500" />
              </button>
              
              {openDropdown === `project-${project.id}` && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setOpenDropdown(null)}
                  />
                  <div className="absolute right-0 top-full mt-1 z-20 bg-white rounded-md shadow-lg border border-gray-200 py-1 min-w-[160px]">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(project.id);
                        setEditingName(project.name);
                        setOpenDropdown(null);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center"
                    >
                      <Edit2 size={14} className="mr-2" />
                      Umbenennen
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdown(null);
                        setItemToDelete({ id: project.id, type: 'project', name: project.name });
                        setDeleteDialogOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center"
                    >
                      <Trash2 size={14} className="mr-2" />
                      Löschen
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Project Content */}
        {isExpanded && (
          <div className="space-y-1">
            {projectFolders.map(renderFolder)}
            {projectPages.map(renderPage)}
          </div>
        )}
      </div>
    );
  };

  // Root items (no project/folder)
  const rootFolders = folders.filter((f) => !f.project_id);
  const rootPages = pages.filter((p) => !p.project_id && !p.folder_id);

  const filteredPages = searchQuery
    ? pages.filter((p) => p.title?.toLowerCase().includes(searchQuery.toLowerCase()))
    : null;

  return (
    <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <UserMenu user={user} onLogout={onLogout} />
        </div>
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            type="text"
            placeholder="Suchen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 bg-white"
          />
        </div>

        {/* Creation buttons */}
        <div className="space-y-2">
          {/* All 3 buttons side by side */}
          <div className="flex space-x-1">
            <Button
              variant="outline"
              size="sm"
              onClick={createProject}
              className="flex-1 justify-center text-xs h-8 px-1"
            >
              <Plus size={10} className="mr-1" />
              Projekt
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => createFolder()}
              className="flex-1 justify-center text-xs h-8 px-1"
            >
              <FolderPlus size={10} className="mr-1" />
              Ordner
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => createPage()}
              className="flex-1 justify-center text-xs h-8 px-1"
            >
              <FileText size={10} className="mr-1" />
              Seite
            </Button>
          </div>

          {/* Import Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportModalOpen(true)}
            className="w-full text-xs h-8 mt-2"
          >
            <Upload size={12} className="mr-1" />
            Seite importieren
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {searchQuery ? (
          <div className="space-y-1">
            {filteredPages?.map(renderPage)}
          </div>
        ) : (
          <>
            {/* Projects - displayed normally */}
            {projects.map(renderProject)}
            
            {/* Root Folders */}
            {rootFolders.length > 0 && (
              <div className="mb-4">
                {rootFolders.map(renderFolder)}
              </div>
            )}

            {(projects.length > 0 || rootFolders.length > 0) && (
              <div className="border-t border-gray-200 my-3"></div>
            )}

            {/* Root Pages Section - with grey header like before */}
            <div>
              <div className="flex items-center justify-between mb-2 px-3">
                <span className="text-xs font-semibold text-gray-500 uppercase">Seiten</span>
                <button onClick={() => createPage()} className="text-gray-500 hover:text-gray-700">
                  <Plus size={14} />
                </button>
              </div>
              {rootPages.map(renderPage)}
            </div>
          </>
        )}
      </div>

      {/* Move Dialog */}
      {/* Move Dialog */}
      {moveDialogOpen && itemToMove && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setMoveDialogOpen(false)}>
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">Verschieben nach...</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {/* Root option */}
              <button
                onClick={async () => {
                  try {
                    if (itemToMove.type === 'page') {
                      await api.patch(`/pages/${itemToMove.id}`, { folder_id: null, project_id: null });
                    } else if (itemToMove.type === 'folder') {
                      await api.put(`/folders/${itemToMove.id}`, { project_id: null });
                    }
                    toast.success('Verschoben');
                    setMoveDialogOpen(false);
                    await fetchData(); // Re-fetch instead of reload
                  } catch (error) {
                    console.error('Move failed:', error);
                    toast.error('Fehler beim Verschieben');
                  }
                }}
                className="w-full text-left px-4 py-2 rounded hover:bg-gray-100"
              >
                📄 Root (Seiten)
              </button>

              {/* Projects */}
              {projects.map((project) => (
                <button
                  key={project.id}
                  onClick={async () => {
                    try {
                      if (itemToMove.type === 'page') {
                        await api.patch(`/pages/${itemToMove.id}`, { project_id: project.id, folder_id: null });
                      } else if (itemToMove.type === 'folder') {
                        await api.put(`/folders/${itemToMove.id}`, { project_id: project.id });
                      }
                      toast.success('Verschoben');
                      setMoveDialogOpen(false);
                      await fetchData(); // Re-fetch instead of reload
                    } catch (error) {
                      console.error('Move failed:', error);
                      toast.error('Fehler beim Verschieben');
                    }
                  }}
                  className="w-full text-left px-4 py-2 rounded hover:bg-gray-100"
                >
                  {project.icon || '📁'} {project.name}
                </button>
              ))}

              {/* Folders (only for pages) */}
              {itemToMove.type === 'page' && folders.map((folder) => (
                <button
                  key={folder.id}
                  onClick={async () => {
                    try {
                      await api.patch(`/pages/${itemToMove.id}`, { 
                        folder_id: folder.id,
                        project_id: folder.project_id 
                      });
                      toast.success('Verschoben');
                      setMoveDialogOpen(false);
                      await fetchData(); // Re-fetch instead of reload
                    } catch (error) {
                      console.error('Move failed:', error);
                      toast.error('Fehler beim Verschieben');
                    }
                  }}
                  className="w-full text-left px-4 py-2 rounded hover:bg-gray-100"
                >
                  📂 {folder.name} {folder.project_id && `(${projects.find(p => p.id === folder.project_id)?.name})`}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setMoveDialogOpen(false)}>
                Abbrechen
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteDialogOpen && itemToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setDeleteDialogOpen(false)}>
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">
              {itemToDelete.type === 'project' && 'Projekt löschen?'}
              {itemToDelete.type === 'folder' && 'Ordner löschen?'}
              {itemToDelete.type === 'page' && 'Seite löschen?'}
            </h3>
            <p className="text-gray-600 mb-6">
              {itemToDelete.type === 'project' && 'Ordner und Seiten werden zur Root-Ebene verschoben.'}
              {itemToDelete.type === 'folder' && 'Seiten werden zur Root-Ebene verschoben.'}
              {itemToDelete.type === 'page' && 'Diese Aktion kann nicht rückgängig gemacht werden.'}
            </p>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" size="sm" onClick={() => {
                setDeleteDialogOpen(false);
                setItemToDelete(null);
              }}>
                Abbrechen
              </Button>
              <Button 
                variant="destructive" 
                size="sm" 
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Löschen
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Trash Panel */}
      <TrashPanel 
        isOpen={trashPanelOpen} 
        onClose={() => setTrashPanelOpen(false)} 
      />

      {/* Bottom Actions: Multi-Select and Trash */}
      <div className="p-3 border-t border-gray-200 bg-white space-y-2">
        {/* Multi-Select Toggle */}
        <Button
          variant={multiSelectMode ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setMultiSelectMode(!multiSelectMode);
            if (multiSelectMode) {
              setSelectedItems(new Set());
            }
          }}
          className="w-full justify-start text-xs h-8"
        >
          <input 
            type="checkbox" 
            checked={multiSelectMode}
            readOnly
            className="mr-2 h-4 w-4 pointer-events-none" 
          />
          {multiSelectMode ? 'Auswahl beenden' : 'Mehrere auswählen'}
        </Button>
        
        {/* Selection counter and bulk actions */}
        {multiSelectMode && (
          <div className="p-2 bg-blue-50 rounded-md">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-blue-700">
                {selectedItems.size} Element{selectedItems.size !== 1 ? 'e' : ''} ausgewählt
              </div>
              <Button
                size="sm"
                variant="outline"
                className="text-xs h-6 px-2"
                onClick={() => {
                  // Select all items
                  const allItems = new Set();
                  projects.forEach(p => allItems.add(`project-${p.id}`));
                  folders.forEach(f => allItems.add(`folder-${f.id}`));
                  pages.forEach(p => allItems.add(`page-${p.id}`));
                  setSelectedItems(allItems);
                }}
              >
                Alle
              </Button>
            </div>
            {selectedItems.size > 0 && (
              <div className="flex flex-wrap gap-1">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="text-xs h-6 px-2 text-red-600 border-red-300 hover:bg-red-50 flex-1 min-w-0"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleBulkDelete();
                  }}
                >
                  <Trash2 size={10} className="mr-1 flex-shrink-0" />
                  <span className="truncate">Löschen</span>
                </Button>
                <Button size="sm" variant="outline" className="text-xs h-6 px-2 flex-1 min-w-0">
                  <FolderIcon size={10} className="mr-1 flex-shrink-0" />
                  <span className="truncate">Bewegen</span>
                </Button>
                <Button size="sm" variant="outline" className="text-xs h-6 px-2 flex-1 min-w-0">
                  <FileText size={10} className="mr-1 flex-shrink-0" />
                  <span className="truncate">Kopieren</span>
                </Button>
              </div>
            )}
          </div>
        )}
        
        {/* Trash Button */}
        <button
          onClick={() => setTrashPanelOpen(true)}
          className="w-full flex items-center space-x-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-md transition-colors text-sm"
        >
          <Trash2 size={16} />
          <span>Papierkorb</span>
        </button>
      </div>

      {/* Import Modal */}
      <ImportModal 
        isOpen={importModalOpen} 
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportPage}
      />
    </div>
  );
};

export default SidebarNew;
