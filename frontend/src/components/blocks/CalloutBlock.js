import React, { useState } from 'react';
import { Info, AlertTriangle, AlertCircle, CheckCircle, Lightbulb } from 'lucide-react';

const CalloutBlock = ({ block, onUpdate, onDelete }) => {
  const [text, setText] = useState(block.content?.text || '');
  const [style, setStyle] = useState(block.content?.style || 'info'); // info, warning, error, success, idea

  const styles = {
    info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-900', icon: Info, iconColor: 'text-blue-600' },
    warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-900', icon: AlertTriangle, iconColor: 'text-yellow-600' },
    error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-900', icon: AlertCircle, iconColor: 'text-red-600' },
    success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-900', icon: CheckCircle, iconColor: 'text-green-600' },
    idea: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-900', icon: Lightbulb, iconColor: 'text-purple-600' },
  };

  const currentStyle = styles[style];
  const IconComponent = currentStyle.icon;

  const handleTextChange = (newText) => {
    setText(newText);
    onUpdate(block.id, {
      content: { text: newText, style },
    });
  };

  const handleStyleChange = (newStyle) => {
    setStyle(newStyle);
    onUpdate(block.id, {
      content: { text, style: newStyle },
    });
  };

  return (
    <div className="my-3 group relative">
      <div className={`${currentStyle.bg} ${currentStyle.border} border-l-4 rounded-r-lg p-4 flex items-start space-x-3`}>
        <div className="flex-shrink-0 mt-0.5">
          <IconComponent size={20} className={currentStyle.iconColor} />
        </div>
        <div className="flex-1">
          <textarea
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Callout-Text eingeben..."
            className={`w-full ${currentStyle.bg} ${currentStyle.text} border-0 focus:outline-none focus:ring-0 resize-none`}
            rows={text.split('\n').length || 1}
          />
        </div>
        <div className="flex-shrink-0">
          <select
            value={style}
            onChange={(e) => handleStyleChange(e.target.value)}
            className={`text-xs ${currentStyle.bg} ${currentStyle.text} border-0 focus:outline-none focus:ring-1 focus:ring-gray-300 rounded px-2 py-1`}
          >
            <option value="info">Info</option>
            <option value="warning">Warnung</option>
            <option value="error">Fehler</option>
            <option value="success">Erfolg</option>
            <option value="idea">Idee</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default CalloutBlock;
