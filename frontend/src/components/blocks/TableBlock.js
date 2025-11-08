import React, { useState } from 'react';
import { Plus, Trash2, Settings } from 'lucide-react';

const TableBlock = ({ block, onUpdate }) => {
  const initialRows = block.content?.rows || [
    ['Spalte 1', 'Spalte 2', 'Spalte 3'],
    ['', '', ''],
  ];
  const [rows, setRows] = useState(initialRows);
  const [showBorders, setShowBorders] = useState(block.content?.showBorders !== false); // Default true
  const [showVertical, setShowVertical] = useState(block.content?.showVertical !== false);
  const [showHorizontal, setShowHorizontal] = useState(block.content?.showHorizontal !== false);
  const [showSettings, setShowSettings] = useState(false);

  const updateTable = (newRows, settings = {}) => {
    setRows(newRows);
    onUpdate(block.id, {
      content: { 
        rows: newRows,
        showBorders: settings.showBorders ?? showBorders,
        showVertical: settings.showVertical ?? showVertical,
        showHorizontal: settings.showHorizontal ?? showHorizontal,
      },
    });
  };

  const updateCell = (rowIndex, colIndex, value) => {
    const newRows = [...rows];
    newRows[rowIndex][colIndex] = value;
    updateTable(newRows);
  };

  const addRow = () => {
    const newRows = [...rows, Array(rows[0].length).fill('')];
    updateTable(newRows);
  };

  const addColumn = () => {
    const newRows = rows.map(row => [...row, '']);
    updateTable(newRows);
  };

  const deleteRow = (rowIndex) => {
    if (rows.length <= 2) return; // Keep at least header + 1 row
    const newRows = rows.filter((_, i) => i !== rowIndex);
    updateTable(newRows);
  };

  const deleteColumn = (colIndex) => {
    if (rows[0].length <= 2) return; // Keep at least 2 columns
    const newRows = rows.map(row => row.filter((_, i) => i !== colIndex));
    updateTable(newRows);
  };

  const toggleBorders = () => {
    const newValue = !showBorders;
    setShowBorders(newValue);
    updateTable(rows, { showBorders: newValue });
  };

  const toggleVertical = () => {
    const newValue = !showVertical;
    setShowVertical(newValue);
    updateTable(rows, { showVertical: newValue });
  };

  const toggleHorizontal = () => {
    const newValue = !showHorizontal;
    setShowHorizontal(newValue);
    updateTable(rows, { showHorizontal: newValue });
  };

  // Dynamic border classes
  const getBorderClass = () => {
    if (!showBorders) return '';
    const parts = [];
    if (showVertical && showHorizontal) return 'border border-gray-300';
    if (showVertical) parts.push('border-l border-r border-gray-300');
    if (showHorizontal) parts.push('border-t border-b border-gray-300');
    return parts.join(' ');
  };

  const getCellBorderClass = () => {
    if (!showBorders) return '';
    const parts = [];
    if (showVertical) parts.push('border-l border-r');
    if (showHorizontal) parts.push('border-t border-b');
    return parts.join(' ') + ' border-gray-300';
  };

  return (
    <div className="my-4 relative">
      {/* Settings button */}
      <div className="absolute -top-8 right-0 opacity-0 hover:opacity-100 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded flex items-center space-x-1"
        >
          <Settings size={12} />
          <span>Tabellendesign</span>
        </button>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="mb-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="text-sm font-semibold mb-2">Tabellendesign</div>
          <div className="space-y-2">
            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={showBorders}
                onChange={toggleBorders}
                className="rounded"
              />
              <span>Rahmen anzeigen</span>
            </label>
            {showBorders && (
              <>
                <label className="flex items-center space-x-2 text-sm ml-6">
                  <input
                    type="checkbox"
                    checked={showVertical}
                    onChange={toggleVertical}
                    className="rounded"
                  />
                  <span>Vertikale Linien</span>
                </label>
                <label className="flex items-center space-x-2 text-sm ml-6">
                  <input
                    type="checkbox"
                    checked={showHorizontal}
                    onChange={toggleHorizontal}
                    className="rounded"
                  />
                  <span>Horizontale Linien</span>
                </label>
              </>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className={`min-w-full border-collapse ${getBorderClass()}`}>
          <thead>
            <tr className="bg-gray-50">
              {rows[0]?.map((cell, colIndex) => (
                <th key={colIndex} className={`${getCellBorderClass()} p-2 relative group`}>
                  <input
                    type="text"
                    value={cell}
                    onChange={(e) => updateCell(0, colIndex, e.target.value)}
                    className="w-full bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 font-semibold text-center"
                    placeholder={`Spalte ${colIndex + 1}`}
                  />
                  {rows[0].length > 2 && (
                    <button
                      onClick={() => deleteColumn(colIndex)}
                      className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 p-1 bg-red-500 text-white rounded-full shadow"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </th>
              ))}
              <th className={`${getCellBorderClass()} p-2 w-10 bg-gray-100`}>
                <button
                  onClick={addColumn}
                  className="w-full h-full flex items-center justify-center text-gray-500 hover:text-blue-600"
                  title="Spalte hinzufügen"
                >
                  <Plus size={16} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, rowIndex) => (
              <tr key={rowIndex + 1} className="group">
                {row.map((cell, colIndex) => (
                  <td key={colIndex} className={`${getCellBorderClass()} p-2`}>
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => updateCell(rowIndex + 1, colIndex, e.target.value)}
                      className="w-full bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                      placeholder="..."
                    />
                  </td>
                ))}
                <td className={`${getCellBorderClass()} p-2 w-10 bg-gray-50`}>
                  {rows.length > 2 && (
                    <button
                      onClick={() => deleteRow(rowIndex + 1)}
                      className="w-full h-full flex items-center justify-center text-gray-400 hover:text-red-600"
                      title="Zeile löschen"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          onClick={addRow}
          className="mt-2 px-3 py-1 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded flex items-center"
        >
          <Plus size={14} className="mr-1" />
          Zeile hinzufügen
        </button>
      </div>
    </div>
  );
};

export default TableBlock;
