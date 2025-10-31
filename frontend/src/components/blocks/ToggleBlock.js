import React, { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

const ToggleBlock = ({ block, onUpdate }) => {
  const [title, setTitle] = useState(block.content?.title || 'Toggle');
  const [content, setContent] = useState(block.content?.content || '');
  const [isOpen, setIsOpen] = useState(block.content?.isOpen || false);

  const handleTitleChange = (newTitle) => {
    setTitle(newTitle);
    onUpdate(block.id, {
      content: { title: newTitle, content, isOpen },
    });
  };

  const handleContentChange = (newContent) => {
    setContent(newContent);
    onUpdate(block.id, {
      content: { title, content: newContent, isOpen },
    });
  };

  const toggleOpen = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);
    onUpdate(block.id, {
      content: { title, content, isOpen: newIsOpen },
    });
  };

  return (
    <div className="my-2">
      <div
        className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded group"
        onClick={toggleOpen}
      >
        {isOpen ? (
          <ChevronDown size={18} className="text-gray-600 flex-shrink-0" />
        ) : (
          <ChevronRight size={18} className="text-gray-600 flex-shrink-0" />
        )}
        <input
          type="text"
          value={title}
          onChange={(e) => {
            e.stopPropagation();
            handleTitleChange(e.target.value);
          }}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 font-medium bg-transparent border-0 focus:outline-none focus:ring-0 px-0"
          placeholder="Toggle-Titel..."
        />
      </div>
      {isOpen && (
        <div className="ml-6 mt-2 p-3 border-l-2 border-gray-200">
          <textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder="Inhalt eingeben..."
            className="w-full border-0 focus:outline-none focus:ring-0 resize-none text-gray-700"
            rows={content.split('\n').length || 2}
          />
        </div>
      )}
    </div>
  );
};

export default ToggleBlock;
