import * as XLSX from 'xlsx';
import { EnergyRecord } from '@/types';
import { generateId } from './format';

interface ParsedRow {
  factory?: string;
  equipment?: string;
  month?: string;
  electricity?: number;
  gas?: number;
  steam?: number;
}

export function parseExcelFile(file: File): Promise<EnergyRecord[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const records: EnergyRecord[] = jsonData.map((row) => {
          const parsed = mapRowToRecord(row);
          return {
            id: generateId(),
            factoryId: parsed.factory || '',
            equipmentId: parsed.equipment || '',
            month: parsed.month || '',
            electricity: parsed.electricity || 0,
            gas: parsed.gas || 0,
            steam: parsed.steam || 0,
            status: 'normal' as const,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });

        resolve(records);
      } catch (error) {
        reject(new Error('Excel 文件解析失败，请检查文件格式'));
      }
    };

    reader.onerror = () => {
      reject(new Error('文件读取失败'));
    };

    reader.readAsBinaryString(file);
  });
}

function mapRowToRecord(row: any): ParsedRow {
  const parsed: ParsedRow = {};

  const factoryKeys = ['厂区', 'factory', '工厂', '厂区名称'];
  const equipmentKeys = ['设备', 'equipment', '设备名称', '车间'];
  const monthKeys = ['月份', 'month', '日期', '统计月份'];
  const electricityKeys = ['用电量', 'electricity', '电力', '电耗', 'kWh'];
  const gasKeys = ['用气量', 'gas', '燃气', '天然气', 'm³'];
  const steamKeys = ['蒸汽量', 'steam', '蒸汽', '蒸汽消耗', 't'];

  for (const key of Object.keys(row)) {
    const lowerKey = key.toLowerCase().trim();

    if (factoryKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.factory = String(row[key]);
    } else if (equipmentKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.equipment = String(row[key]);
    } else if (monthKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.month = formatMonthValue(row[key]);
    } else if (electricityKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.electricity = Number(row[key]) || 0;
    } else if (gasKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.gas = Number(row[key]) || 0;
    } else if (steamKeys.some((k) => lowerKey.includes(k.toLowerCase()))) {
      parsed.steam = Number(row[key]) || 0;
    }
  }

  return parsed;
}

function formatMonthValue(value: any): string {
  if (!value) return '';

  const strValue = String(value).trim();

  if (/^\d{4}-\d{2}$/.test(strValue)) {
    return strValue;
  }

  if (/^\d{4}\/\d{1,2}$/.test(strValue)) {
    const [year, month] = strValue.split('/');
    return `${year}-${month.padStart(2, '0')}`;
  }

  if (/^\d{4}年\d{1,2}月$/.test(strValue)) {
    const match = strValue.match(/(\d{4})年(\d{1,2})月/);
    if (match) {
      return `${match[1]}-${match[2].padStart(2, '0')}`;
    }
  }

  const date = new Date(strValue);
  if (!isNaN(date.getTime())) {
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
  }

  return strValue;
}

export function generateExcelTemplate(): void {
  const templateData = [
    {
      '厂区': '一号厂区',
      '设备': '1号生产车间',
      '月份': '2026-06',
      '用电量(kWh)': 12500,
      '用气量(m3)': 2800,
      '蒸汽量(t)': 85.5,
    },
    {
      '厂区': '一号厂区',
      '设备': '2号生产车间',
      '月份': '2026-06',
      '用电量(kWh)': 11800,
      '用气量(m3)': 2500,
      '蒸汽量(t)': 72.3,
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '能源消耗数据');

  worksheet['!cols'] = [
    { wch: 12 },
    { wch: 15 },
    { wch: 12 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
  ];

  XLSX.writeFile(workbook, '能源消耗数据导入模板.xlsx');
}

export function validateParsedRecords(records: EnergyRecord[]): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  records.forEach((record, index) => {
    const rowNum = index + 2;

    if (!record.factoryId) {
      errors.push(`第 ${rowNum} 行：厂区信息缺失`);
    }
    if (!record.equipmentId) {
      errors.push(`第 ${rowNum} 行：设备信息缺失`);
    }
    if (!record.month) {
      errors.push(`第 ${rowNum} 行：月份信息缺失`);
    }
    if (record.electricity < 0 || record.gas < 0 || record.steam < 0) {
      errors.push(`第 ${rowNum} 行：能源消耗数据不能为负数`);
    }
    if (record.electricity === 0 && record.gas === 0 && record.steam === 0) {
      warnings.push(`第 ${rowNum} 行：所有能源消耗数据均为0，请确认`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
