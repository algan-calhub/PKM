import { useState, useRef, useEffect } from 'react';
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
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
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
  const [focusItemIndex, setFocusItemIndex] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef(null);

  // Simple markdown renderer for display
  const renderMarkdown = (text) => {
    if (!text) return '';
    
    // Bold: **text**
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Underline: __text__
    text = text.replace(/__(.*?)__/g, '<u>$1</u>');
    
    // Italic: *text* (after bold to avoid conflicts)
    text = text.replace(/(?<!\*)\*(?!\*)([^\*]+)\*(?!\*)/g, '<em>$1</em>');
    
    // Highlight: ==text==
    text = text.replace(/==(.*?)==/g, '<mark style="background-color: yellow; padding: 2px 4px;">$1</mark>');
    
    return text;
  };

  // Auto-focus on new list item
  useEffect(() => {
    if (focusItemIndex !== null && ['bullet', 'number', 'todo'].includes(block.type)) {
      const container = document.querySelector(`[data-block-id="${block.id}"]`);
      if (container) {
        const textareas = container.querySelectorAll('textarea');
        if (textareas[focusItemIndex]) {
          textareas[focusItemIndex].focus();
          setFocusItemIndex(null); // Reset
        }
      }
    }
  }, [focusItemIndex, block.id, block.type, block.content?.items]);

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
    // Lists handle Enter internally now, so skip for list types
    const isListType = ['bullet', 'number', 'todo'].includes(block.type);
    
    if (isListType) {
      // Lists handle their own key events
      return;
    }
    
    // Text formatting shortcuts
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b') {
        e.preventDefault();
        // Wrap selected text with **bold**
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = content.substring(start, end);
        if (selectedText) {
          const newContent = content.substring(0, start) + `**${selectedText}**` + content.substring(end);
          setContent(newContent);
          onUpdate(block.id, { content: { text: newContent } });
          // Set cursor after the inserted text
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = end + 4;
          }, 0);
        }
        return;
      } else if (e.key === 'i') {
        e.preventDefault();
        // Wrap selected text with *italic*
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = content.substring(start, end);
        if (selectedText) {
          const newContent = content.substring(0, start) + `*${selectedText}*` + content.substring(end);
          setContent(newContent);
          onUpdate(block.id, { content: { text: newContent } });
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = end + 2;
          }, 0);
        }
        return;
      } else if (e.key === 'u') {
        e.preventDefault();
        // Wrap selected text with __underline__
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = content.substring(start, end);
        if (selectedText) {
          const newContent = content.substring(0, start) + `__${selectedText}__` + content.substring(end);
          setContent(newContent);
          onUpdate(block.id, { content: { text: newContent } });
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = end + 4;
          }, 0);
        }
        return;
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        // Wrap selected text with ==highlight==
        const textarea = e.target;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = content.substring(start, end);
        if (selectedText) {
          const newContent = content.substring(0, start) + `==${selectedText}==` + content.substring(end);
          setContent(newContent);
          onUpdate(block.id, { content: { text: newContent } });
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = end + 4;
          }, 0);
        }
        return;
      }
    }
    
    if (e.key === 'Enter' && e.shiftKey) {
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
    // Convert list items to text when changing from list to non-list type
    if (['bullet', 'number', 'todo'].includes(block.type) && !['bullet', 'number', 'todo'].includes(newType)) {
      // Combine all list items into one text
      const items = block.content.items || [{ text: block.content.text || '' }];
      const combinedText = items.map(item => item.text).filter(t => t).join('\n');
      setContent(combinedText); // Update local state
      onUpdate(block.id, { type: newType, content: { text: combinedText } });
    } else if (!['bullet', 'number', 'todo'].includes(block.type) && ['bullet', 'number', 'todo'].includes(newType)) {
      // Convert text to list items (split by newlines)
      const text = block.content.text || '';
      const lines = text.split('\n').filter(l => l.trim());
      const items = lines.length > 0 ? lines.map(line => ({ text: line, checked: false })) : [{ text: '', checked: false }];
      onUpdate(block.id, { type: newType, content: { items } });
    } else {
      onUpdate(block.id, { type: newType });
    }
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
      placeholder: 'Tippen Sie etwas oder "/" für Befehle...',
      'data-testid': `block-input-${block.id}`,
      className: 'w-full outline-none bg-transparent resize-none overflow-hidden focus:outline-none',
      rows: 1,
      style: {
        lineHeight: '1.5',
        minHeight: '28px',
      },
    };

    switch (block.type) {
      case 'text':
        return (
          <div className="relative">
            {!isEditing && content ? (
              <div
                onClick={() => setIsEditing(true)}
                className="w-full text-[15px] leading-[1.5] text-gray-900 cursor-text min-h-[28px]"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
              />
            ) : (
              <textarea 
                {...commonProps}
                onFocus={() => setIsEditing(true)}
                onBlur={() => {
                  setIsEditing(false);
                  handleBlur();
                }}
                className="w-full outline-none bg-transparent resize-none overflow-hidden text-[15px] leading-[1.5] text-gray-900"
                placeholder="Tippen Sie etwas..."
                autoFocus={isEditing}
              />
            )}
          </div>
        );
      case 'heading1':
        return (
          <textarea 
            {...commonProps} 
            className="w-full text-3xl font-bold outline-none bg-transparent resize-none overflow-hidden leading-[1.2] text-gray-900"
            placeholder="Überschrift 1"
          />
        );
      case 'heading2':
        return (
          <textarea 
            {...commonProps} 
            className="w-full text-2xl font-semibold outline-none bg-transparent resize-none overflow-hidden leading-[1.3] text-gray-900"
            placeholder="Überschrift 2"
          />
        );
      case 'heading3':
        return (
          <textarea 
            {...commonProps} 
            className="w-full text-xl font-semibold outline-none bg-transparent resize-none overflow-hidden leading-[1.4] text-gray-900"
            placeholder="Überschrift 3"
          />
        );
      case 'bullet':
      case 'number':
      case 'todo':
        // Lists are now managed as a single block with multiple items
        const items = block.content.items || [{ text: block.content.text || '' }];
        const listStyle = block.content.listStyle || 'numeric'; // numeric, alpha-lower, alpha-upper, roman-lower, roman-upper
        
        // Helper function to get list marker
        const getListMarker = (index, style) => {
          switch (style) {
            case 'alpha-lower':
              return String.fromCharCode(97 + (index % 26)) + '.'; // a, b, c...
            case 'alpha-upper':
              return String.fromCharCode(65 + (index % 26)) + '.'; // A, B, C...
            case 'roman-lower':
              const romansLower = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
              return (romansLower[index] || (index + 1)) + '.';
            case 'roman-upper':
              const romansUpper = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
              return (romansUpper[index] || (index + 1)) + '.';
            default:
              return (index + 1) + '.'; // 1, 2, 3...
          }
        };
        
        return (
          <div className="space-y-0.5">
            {/* List style selector for numbered lists - elegant design */}
            {block.type === 'number' && (
              <div className="flex items-center mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="flex items-center space-x-1 text-xs text-gray-500 bg-white border border-gray-200 rounded-md px-2 py-1 shadow-sm">
                  <span className="text-gray-400 mr-1">Format:</span>
                  {['numeric', 'alpha-lower', 'alpha-upper', 'roman-lower', 'roman-upper'].map(style => (
                    <button
                      key={style}
                      onClick={() => onUpdate(block.id, { content: { ...block.content, listStyle: style } })}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        listStyle === style 
                          ? 'bg-blue-100 text-blue-700 font-medium' 
                          : 'hover:bg-gray-100 text-gray-600'
                      }`}
                      title={
                        style === 'numeric' ? '1, 2, 3...' :
                        style === 'alpha-lower' ? 'a, b, c...' :
                        style === 'alpha-upper' ? 'A, B, C...' :
                        style === 'roman-lower' ? 'i, ii, iii...' :
                        'I, II, III...'
                      }
                    >
                      {style === 'numeric' && '1,2,3'}
                      {style === 'alpha-lower' && 'a,b,c'}
                      {style === 'alpha-upper' && 'A,B,C'}
                      {style === 'roman-lower' && 'i,ii,iii'}
                      {style === 'roman-upper' && 'I,II,III'}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {items.map((item, itemIndex) => (
              <div key={itemIndex} className="flex items-start space-x-2 group/item">
                {block.type === 'bullet' && <span className="mt-[5px] text-gray-600 select-none">•</span>}
                {block.type === 'number' && <span className="mt-[3px] min-w-[32px] text-gray-600 text-[15px] select-none">{getListMarker(itemIndex, listStyle)}</span>}
                {block.type === 'todo' && (
                  <input
                    type="checkbox"
                    checked={item.checked || false}
                    onChange={(e) => {
                      const newItems = [...items];
                      newItems[itemIndex] = { ...item, checked: e.target.checked };
                      onUpdate(block.id, { content: { items: newItems } });
                    }}
                    className="mt-[6px] rounded"
                  />
                )}
                <textarea
                  value={item.text || ''}
                  onChange={(e) => {
                    const newItems = [...items];
                    newItems[itemIndex] = { ...item, text: e.target.value };
                    onUpdate(block.id, { content: { items: newItems } });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      // Add new item to this block
                      const newItems = [...items];
                      newItems.splice(itemIndex + 1, 0, { text: '', checked: false });
                      onUpdate(block.id, { content: { items: newItems, listStyle } });
                      
                      // Set focus index to trigger useEffect
                      setFocusItemIndex(itemIndex + 1);
                    } else if (e.key === 'Backspace' && item.text === '' && items.length > 1) {
                      e.preventDefault();
                      // Remove this item
                      const newItems = items.filter((_, idx) => idx !== itemIndex);
                      onUpdate(block.id, { content: { items: newItems, listStyle } });
                      
                      // Set focus to previous item
                      setFocusItemIndex(Math.max(0, itemIndex - 1));
                    } else if (e.key === 'Backspace' && item.text === '' && items.length === 1) {
                      // Delete the entire block if it's the last item and empty
                      onBackspace();
                    }
                  }}
                  onBlur={() => {
                    // Save to backend
                    handleBlur();
                  }}
                  placeholder={itemIndex === 0 ? 'Listeninhalt...' : ''}
                  className={`flex-1 outline-none bg-transparent resize-none overflow-hidden text-[15px] leading-[1.5] ${item.checked ? 'line-through text-gray-400' : 'text-gray-900'}`}
                  rows={1}
                  ref={itemIndex === 0 ? inputRef : null}
                  style={{ minHeight: '24px' }}
                  onInput={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                />
              </div>
            ))}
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
          <div className="border-l-3 border-gray-800 pl-4 py-1">
            <textarea 
              {...commonProps} 
              className="w-full outline-none bg-transparent italic text-gray-700 resize-none overflow-hidden text-[15px] leading-[1.5]" 
              placeholder="Zitat oder Anführungszeichen..."
            />
          </div>
        );
      case 'divider':
        return <hr className="border-gray-200 my-4" />;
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
        const codeLanguage = block.content?.language || 'javascript';
        const codeContent = content;
        
        return (
          <div className="relative my-2">
            {/* Language selector */}
            <div className="absolute top-2 right-2 z-10">
              <select
                value={codeLanguage}
                onChange={(e) => {
                  onUpdate(block.id, { content: { text: codeContent, language: e.target.value } });
                }}
                className="text-xs px-2 py-1 bg-gray-700 text-white border border-gray-600 rounded"
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="csharp">C#</option>
                <option value="cpp">C++</option>
                <option value="php">PHP</option>
                <option value="ruby">Ruby</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
                <option value="swift">Swift</option>
                <option value="kotlin">Kotlin</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
                <option value="scss">SCSS</option>
                <option value="sql">SQL</option>
                <option value="json">JSON</option>
                <option value="yaml">YAML</option>
                <option value="markdown">Markdown</option>
                <option value="bash">Bash</option>
                <option value="powershell">PowerShell</option>
              </select>
            </div>
            
            {/* Code editor or syntax highlighted display */}
            {codeContent ? (
              <div className="relative">
                <SyntaxHighlighter
                  language={codeLanguage}
                  style={vscDarkPlus}
                  customStyle={{ 
                    borderRadius: '8px',
                    padding: '16px',
                    fontSize: '13px',
                  }}
                >
                  {codeContent}
                </SyntaxHighlighter>
                {/* Overlay textarea for editing */}
                <textarea
                  {...commonProps}
                  className="absolute inset-0 w-full h-full opacity-0 hover:opacity-100 focus:opacity-100 bg-gray-900 text-white font-mono text-sm p-4 rounded-lg resize-none transition-opacity"
                  rows={5}
                  placeholder="Code hier eingeben..."
                />
              </div>
            ) : (
              <div className="bg-gray-900 rounded-lg p-4">
                <textarea
                  {...commonProps}
                  className="w-full outline-none bg-transparent text-white font-mono text-sm resize-none"
                  rows={5}
                  placeholder="Code hier eingeben..."
                />
              </div>
            )}
          </div>
        );
      default:
        return (
          <textarea 
            {...commonProps} 
            className="w-full outline-none bg-transparent resize-none overflow-hidden text-[15px] leading-[1.5] text-gray-900"
            placeholder="Tippen Sie etwas..."
          />
        );
    }
  };

  const filteredCommands = showCommandMenu
    ? BLOCK_TYPES.filter((bt) => bt.label.toLowerCase().includes(content.slice(1).toLowerCase()))
    : [];

  return (
    <div
      className={`notion-block group relative py-1.5 hover:bg-gray-50/50 rounded-sm transition-colors ${isDragOver ? 'border-t-2 border-blue-500' : ''}`}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
      data-block-id={block.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="absolute -left-10 top-2 flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
        <div 
          className="p-0.5 hover:bg-gray-200 rounded cursor-move"
          draggable
          onDragStart={handleDragStart}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <GripVertical size={16} className="text-gray-400" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-0.5 hover:bg-gray-200 rounded">
              <MoreHorizontal size={16} className="text-gray-400" />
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
