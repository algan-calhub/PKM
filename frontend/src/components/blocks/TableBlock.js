import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

const TableBlock = ({ block, onUpdate }) => {
  const initialRows = block.content?.rows || [
    ['Spalte 1', 'Spalte 2', 'Spalte 3'],
    ['', '', ''],
  ];
  const [rows, setRows] = useState(initialRows);

  const updateTable = (newRows) => {
    setRows(newRows);
    onUpdate(block.id, {
      content: { rows: newRows },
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

  return (
    <div className="my-4 overflow-x-auto">
      <table className="min-w-full border-collapse border border-gray-300">
        <thead>
          <tr className="bg-gray-50">
            {rows[0]?.map((cell, colIndex) => (
              <th key={colIndex} className="border border-gray-300 p-2 relative group">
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
            <th className="border border-gray-300 p-2 w-10 bg-gray-100">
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
                <td key={colIndex} className="border border-gray-300 p-2">
                  <input
                    type="text"
                    value={cell}
                    onChange={(e) => updateCell(rowIndex + 1, colIndex, e.target.value)}
                    className="w-full bg-transparent border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                    placeholder="..."
                  />
                </td>
              ))}
              <td className="border border-gray-300 p-2 w-10 bg-gray-50">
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
  );
};

export default TableBlock;
