import { X } from 'lucide-react';
import { Button } from './ui/button';
import PageEditor from '../pages/PageEditor';

const SlideInPanel = ({ pageId, onClose }) => {
  if (!pageId) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-2/3 bg-white shadow-2xl z-50 flex flex-col animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800">Seite bearbeiten</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-8 w-8 p-0"
        >
          <X size={20} />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <PageEditor pageIdProp={pageId} isSlideIn={true} />
      </div>
    </div>
  );
};

export default SlideInPanel;
