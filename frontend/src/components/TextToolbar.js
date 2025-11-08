import { useState, useEffect, useRef } from 'react';
import { Bold, Italic, Underline, Highlighter } from 'lucide-react';
import { Button } from './ui/button';

const TextToolbar = ({ onFormat }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const toolbarRef = useRef(null);

  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      const text = selection.toString();

      if (text.length > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        setPosition({
          x: rect.left + rect.width / 2,
          y: rect.top - 50
        });
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('keyup', handleSelection);

    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('keyup', handleSelection);
    };
  }, []);

  const applyFormat = (format) => {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    
    const range = selection.getRangeAt(0);
    const parentElement = range.commonAncestorContainer.parentElement;
    
    // Check if we're in a contenteditable element
    const editableParent = parentElement.closest('[contenteditable="true"]');
    if (!editableParent) {
      console.warn('Text formatting only works in contenteditable elements');
      return;
    }
    
    document.execCommand(format, false, null);
    if (onFormat) onFormat(format);
  };

  const applyHighlight = (color) => {
    document.execCommand('hiliteColor', false, color);
  };

  const applyColor = (color) => {
    document.execCommand('foreColor', false, color);
  };

  const applySize = (size) => {
    document.execCommand('fontSize', false, size);
  };

  if (!isVisible) return null;

  return (
    <div
      ref={toolbarRef}
      className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 px-2 py-1.5 flex items-center space-x-1"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translateX(-50%)',
      }}
    >
      <Button
        variant="ghost"
        size="sm"
        onClick={() => applyFormat('bold')}
        className="h-8 w-8 p-0"
        title="Fett (Ctrl+B)"
      >
        <Bold size={16} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => applyFormat('italic')}
        className="h-8 w-8 p-0"
        title="Kursiv (Ctrl+I)"
      >
        <Italic size={16} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => applyFormat('underline')}
        className="h-8 w-8 p-0"
        title="Unterstrichen (Ctrl+U)"
      >
        <Underline size={16} />
      </Button>
      
      <div className="w-px h-6 bg-gray-300 mx-1" />
      
      {/* Highlight colors */}
      <div className="flex items-center space-x-1">
        <button
          onClick={() => applyHighlight('yellow')}
          className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400 flex items-center justify-center"
          style={{ backgroundColor: '#fef08a' }}
          title="Gelb markieren"
        >
          <Highlighter size={12} />
        </button>
        <button
          onClick={() => applyHighlight('#86efac')}
          className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400"
          style={{ backgroundColor: '#86efac' }}
          title="Grün markieren"
        />
        <button
          onClick={() => applyHighlight('#fca5a5')}
          className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400"
          style={{ backgroundColor: '#fca5a5' }}
          title="Rot markieren"
        />
        <button
          onClick={() => applyHighlight('#93c5fd')}
          className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400"
          style={{ backgroundColor: '#93c5fd' }}
          title="Blau markieren"
        />
      </div>

      <div className="w-px h-6 bg-gray-300 mx-1" />
      
      {/* Text color picker */}
      <div className="flex items-center space-x-1">
        {['#000000', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'].map(color => (
          <button
            key={color}
            onClick={() => applyColor(color)}
            className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400"
            style={{ backgroundColor: color }}
            title="Textfarbe"
          />
        ))}
      </div>

      <div className="w-px h-6 bg-gray-300 mx-1" />
      
      {/* Font size */}
      <select
        onChange={(e) => applySize(e.target.value)}
        className="text-sm border border-gray-300 rounded px-2 py-1 outline-none"
        defaultValue="3"
      >
        <option value="1">Klein</option>
        <option value="3">Normal</option>
        <option value="5">Groß</option>
        <option value="7">Sehr groß</option>
      </select>
    </div>
  );
};

export default TextToolbar;
