// Funciones auxiliares para la herramienta ETL
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { DataRow, ColumnStats } from '../types/etl';

// ============================================================================
// EXTRACCIÓN DE DATOS
// ============================================================================

export const detectFileType = (fileName: string): string => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'csv') return 'csv';
  if (extension === 'xlsx' || extension === 'xls') return 'excel';
  if (extension === 'json') return 'json';
  return 'unknown';
};

export const parseCSV = (file: File): Promise<DataRow[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        resolve(results.data as DataRow[]);
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

export const parseExcel = async (file: File): Promise<DataRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData as DataRow[]);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsBinaryString(file);
  });
};

export const parseJSON = (file: File): Promise<DataRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = JSON.parse(text);
        
        if (Array.isArray(data)) {
          resolve(data);
        } else if (typeof data === 'object') {
          resolve([data]);
        } else {
          reject(new Error('El JSON debe ser un array o un objeto'));
        }
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Error al leer el archivo'));
    reader.readAsText(file);
  });
};

// ============================================================================
// TRANSFORMACIÓN DE DATOS
// ============================================================================

export const removeDuplicates = (data: DataRow[]): DataRow[] => {
  const seen = new Set();
  return data.filter(row => {
    const key = JSON.stringify(row);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

export const handleNulls = (
  data: DataRow[],
  strategy: 'drop' | 'fillMean' | 'fillMedian' | 'fillMode' | 'fillCustom',
  columns?: string[],
  customValue?: any
): DataRow[] => {
  const cols = columns || Object.keys(data[0] || {});
  
  if (strategy === 'drop') {
    return data.filter(row => {
      return cols.every(col => row[col] !== null && row[col] !== undefined && row[col] !== '');
    });
  }
  
  const result = data.map(row => ({ ...row }));
  
  cols.forEach(col => {
    const values = data.map(row => row[col]).filter(v => v !== null && v !== undefined && v !== '');
    
    if (strategy === 'fillMean') {
      const numericValues = values.filter(v => typeof v === 'number');
      if (numericValues.length > 0) {
        const mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
        result.forEach(row => {
          if (row[col] === null || row[col] === undefined || row[col] === '') {
            row[col] = mean;
          }
        });
      }
    } else if (strategy === 'fillMedian') {
      const numericValues = values.filter(v => typeof v === 'number').sort((a, b) => a - b);
      if (numericValues.length > 0) {
        const median = numericValues[Math.floor(numericValues.length / 2)];
        result.forEach(row => {
          if (row[col] === null || row[col] === undefined || row[col] === '') {
            row[col] = median;
          }
        });
      }
    } else if (strategy === 'fillMode') {
      const counts: { [key: string]: number } = {};
      values.forEach(v => {
        const key = String(v);
        counts[key] = (counts[key] || 0) + 1;
      });
      const mode = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
      result.forEach(row => {
        if (row[col] === null || row[col] === undefined || row[col] === '') {
          row[col] = mode;
        }
      });
    } else if (strategy === 'fillCustom' && customValue !== undefined) {
      result.forEach(row => {
        if (row[col] === null || row[col] === undefined || row[col] === '') {
          row[col] = customValue;
        }
      });
    }
  });
  
  return result;
};

export const renameColumn = (data: DataRow[], oldName: string, newName: string): DataRow[] => {
  return data.map(row => {
    const newRow: DataRow = {};
    Object.keys(row).forEach(key => {
      newRow[key === oldName ? newName : key] = row[key];
    });
    return newRow;
  });
};

export const filterData = (
  data: DataRow[],
  column: string,
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'contains',
  value: any
): DataRow[] => {
  return data.filter(row => {
    const cellValue = row[column];
    
    switch (operator) {
      case '==':
        return cellValue == value;
      case '!=':
        return cellValue != value;
      case '>':
        return Number(cellValue) > Number(value);
      case '<':
        return Number(cellValue) < Number(value);
      case '>=':
        return Number(cellValue) >= Number(value);
      case '<=':
        return Number(cellValue) <= Number(value);
      case 'contains':
        return String(cellValue).toLowerCase().includes(String(value).toLowerCase());
      default:
        return true;
    }
  });
};

export const sortData = (data: DataRow[], column: string, ascending: boolean = true): DataRow[] => {
  return [...data].sort((a, b) => {
    const aVal = a[column];
    const bVal = b[column];
    
    if (aVal === bVal) return 0;
    
    const comparison = aVal < bVal ? -1 : 1;
    return ascending ? comparison : -comparison;
  });
};

export const selectColumns = (data: DataRow[], columns: string[]): DataRow[] => {
  return data.map(row => {
    const newRow: DataRow = {};
    columns.forEach(col => {
      newRow[col] = row[col];
    });
    return newRow;
  });
};

// ============================================================================
// ESTADÍSTICAS
// ============================================================================

export const calculateStats = (data: DataRow[]): ColumnStats[] => {
  if (data.length === 0) return [];
  
  const columns = Object.keys(data[0]);
  
  return columns.map(column => {
    const values = data.map(row => row[column]);
    const nonNullValues = values.filter(v => v !== null && v !== undefined && v !== '');
    const nullCount = values.length - nonNullValues.length;
    const uniqueCount = new Set(nonNullValues).size;
    
    const stats: ColumnStats = {
      column,
      type: typeof nonNullValues[0],
      nullCount,
      nullPercentage: (nullCount / values.length) * 100,
      uniqueCount
    };
    
    // Estadísticas numéricas
    const numericValues = nonNullValues.filter(v => typeof v === 'number');
    if (numericValues.length > 0) {
      stats.min = Math.min(...numericValues);
      stats.max = Math.max(...numericValues);
      stats.mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
      
      const sorted = [...numericValues].sort((a, b) => a - b);
      stats.median = sorted[Math.floor(sorted.length / 2)];
    }
    
    // Moda
    const counts: { [key: string]: number } = {};
    nonNullValues.forEach(v => {
      const key = String(v);
      counts[key] = (counts[key] || 0) + 1;
    });
    if (Object.keys(counts).length > 0) {
      const modeKey = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
      stats.mode = modeKey;
    }
    
    return stats;
  });
};

// ============================================================================
// EXPORTACIÓN
// ============================================================================

export const exportToCSV = (data: DataRow[], fileName: string = 'data.csv'): void => {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, fileName);
};

export const exportToExcel = (data: DataRow[], fileName: string = 'data.xlsx'): void => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, fileName);
};

export const exportToJSON = (data: DataRow[], fileName: string = 'data.json'): void => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  saveAs(blob, fileName);
};
