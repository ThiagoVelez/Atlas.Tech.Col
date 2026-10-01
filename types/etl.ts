// Tipos TypeScript para la herramienta ETL

export interface DataRow {
  [key: string]: any;
}

export interface TransformationHistory {
  type: string;
  description: string;
  timestamp: Date;
}

export interface ETLState {
  originalData: DataRow[];
  transformedData: DataRow[];
  columns: string[];
  fileName: string;
  history: TransformationHistory[];
}

export interface ChartConfig {
  type: 'bar' | 'line' | 'scatter' | 'area';
  xAxis: string;
  yAxis: string;
  color?: string;
}

export interface NullHandlingStrategy {
  strategy: 'drop' | 'fillMean' | 'fillMedian' | 'fillMode' | 'fillCustom';
  columns?: string[];
  customValue?: any;
}

export interface FilterCondition {
  column: string;
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'contains';
  value: any;
}

export interface ColumnStats {
  column: string;
  type: string;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  mode?: any;
}
