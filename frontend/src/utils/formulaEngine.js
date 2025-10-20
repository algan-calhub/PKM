/**
 * Formula Engine for Database Properties
 * Supports: IF, SUM, CONCAT, NOW, AUTOINCREMENT, etc.
 */

// Formula evaluation context
export const evaluateFormula = (formula, currentRow, allRows, properties) => {
  try {
    // Helper function to get property value
    const prop = (propName) => {
      return currentRow.properties?.[propName] || '';
    };

    // Helper function: if(condition, then, else)
    const ifFunc = (condition, thenValue, elseValue) => {
      return condition ? thenValue : elseValue;
    };

    // Helper function: concat(str1, str2, ...)
    const concat = (...args) => {
      return args.join('');
    };

    // Helper function: sum(num1, num2, ...)
    const sum = (...args) => {
      return args.reduce((acc, val) => acc + (parseFloat(val) || 0), 0);
    };

    // Helper function: multiply(num1, num2, ...)
    const multiply = (...args) => {
      return args.reduce((acc, val) => acc * (parseFloat(val) || 1), 1);
    };

    // Helper function: avg(num1, num2, ...)
    const avg = (...args) => {
      const nums = args.map(v => parseFloat(v) || 0);
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    };

    // Helper function: now()
    const now = () => {
      return new Date().toISOString().split('T')[0];
    };

    // Helper function: autoIncrement()
    const autoIncrement = () => {
      const rowIndex = allRows.findIndex(r => r.id === currentRow.id);
      return rowIndex + 1;
    };

    // Helper function: upper(text)
    const upper = (text) => {
      return String(text).toUpperCase();
    };

    // Helper function: lower(text)
    const lower = (text) => {
      return String(text).toLowerCase();
    };

    // Helper function: dateDiff(date1, date2) - returns days difference
    const dateDiff = (date1, date2) => {
      const d1 = new Date(date1);
      const d2 = new Date(date2);
      const diffTime = Math.abs(d2 - d1);
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    // Helper function: prefix(prefix, number)
    const prefix = (prefixStr, num) => {
      return `${prefixStr}${num}`;
    };

    // Create safe evaluation context
    const context = {
      prop,
      if: ifFunc,
      concat,
      sum,
      multiply,
      avg,
      now,
      autoIncrement,
      upper,
      lower,
      dateDiff,
      prefix,
    };

    // Safe eval using Function constructor
    const func = new Function(...Object.keys(context), `return ${formula}`);
    const result = func(...Object.values(context));

    return result !== undefined && result !== null ? String(result) : '';
  } catch (error) {
    console.error('Formula evaluation error:', error);
    return `#ERROR: ${error.message}`;
  }
};

// Validate formula syntax (basic check)
export const validateFormula = (formula) => {
  try {
    // Check for balanced parentheses
    let depth = 0;
    for (const char of formula) {
      if (char === '(') depth++;
      if (char === ')') depth--;
      if (depth < 0) return { valid: false, error: 'Unbalanced parentheses' };
    }
    if (depth !== 0) return { valid: false, error: 'Unbalanced parentheses' };

    // Check for dangerous patterns
    const dangerousPatterns = [
      /\beval\b/,
      /\bFunction\b/,
      /\bwindow\b/,
      /\bdocument\b/,
      /\bsetTimeout\b/,
      /\bsetInterval\b/,
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(formula)) {
        return { valid: false, error: 'Unsafe function detected' };
      }
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: error.message };
  }
};
