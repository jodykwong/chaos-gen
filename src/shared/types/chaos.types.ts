// Chaos data types
export type ChaosCategory = 'null' | 'boundary' | 'injection' | 'format';
export type ChaosDataType = 'null' | 'boundary' | 'injection' | 'format' | 'semantic';
export type SeverityLevel = 'high' | 'medium' | 'low';

export interface ChaosData {
  field: string;
  value: unknown;
  category: ChaosCategory;
  severity: SeverityLevel;
  description: string;
  suggestion: string;
  confidence: number;
}

