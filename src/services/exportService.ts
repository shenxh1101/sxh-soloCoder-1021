import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  MonthlySummary,
  Factory,
  ApprovalRecord,
  IndustryBenchmark,
  ReductionProject,
} from '@/types';
import {
  formatNumber,
  formatMonth,
  formatDate,
  getCurrentMonth,
} from '@/utils/format';
import {
  EMISSION_FACTOR,
  INDUSTRY_BENCHMARKS,
  ENERGY_UNITS,
} from '@/utils/constants';
import { calculateYearTotal } from './emissionCalc';

interface ExcelExportOptions {
  year: number;
  monthlyData: MonthlySummary[];
  factories: Factory[];
  recordsByFactory: Record<string, { electricity: number; gas: number; steam: number; emission: number }>;
  approvals: ApprovalRecord[];
  benchmarks: IndustryBenchmark[];
  companyEmission: number;
  projects: ReductionProject[];
}

export function exportAnnualExcel(options: ExcelExportOptions): void {
  const { year, monthlyData, factories, recordsByFactory, approvals, benchmarks, companyEmission, projects } = options;

  const workbook = XLSX.utils.book_new();
  const yearData = monthlyData.filter(m => m.month.startsWith(year.toString()));
  const yearTotal = calculateYearTotal(yearData);

  const summaryData = [
    { '项目': '年度总用电量', '数值': `${formatNumber(yearTotal.totalElectricity, 0)} ${ENERGY_UNITS.electricity}` },
    { '项目': '年度总用气量', '数值': `${formatNumber(yearTotal.totalGas, 0)} ${ENERGY_UNITS.gas}` },
    { '项目': '年度总蒸汽量', '数值': `${formatNumber(yearTotal.totalSteam, 1)} ${ENERGY_UNITS.steam}` },
    { '项目': '年度总碳排放', '数值': `${formatNumber(yearTotal.totalEmission, 2)} ${ENERGY_UNITS.emission}` },
    { '项目': '电力排放因子', '数值': `${EMISSION_FACTOR.electricity} tCO₂/kWh` },
    { '项目': '燃气排放因子', '数值': `${EMISSION_FACTOR.gas} tCO₂/m³` },
    { '项目': '蒸汽排放因子', '数值': `${EMISSION_FACTOR.steam} tCO₂/t` },
    { '项目': '报告生成时间', '数值': formatDate(new Date().toISOString()) },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 25 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, '年度摘要');

  const trendData = yearData.map(m => ({
    '月份': formatMonth(m.month),
    '用电量(kWh)': m.electricity,
    '用气量(m³)': m.gas,
    '蒸汽量(t)': m.steam,
    '碳排放(tCO₂)': Number(m.totalEmission.toFixed(2)),
  }));
  const trendSheet = XLSX.utils.json_to_sheet(trendData);
  trendSheet['!cols'] = [{ wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(workbook, trendSheet, '月度排放趋势');

  const factoryData = factories.map(f => {
    const data = recordsByFactory[f.id] || { electricity: 0, gas: 0, steam: 0, emission: 0 };
    return {
      '厂区名称': f.name,
      '地址': f.address,
      '联系人': f.contact,
      '用电量(kWh)': data.electricity,
      '用气量(m³)': data.gas,
      '蒸汽量(t)': data.steam,
      '碳排放(tCO₂)': Number(data.emission.toFixed(2)),
      '占比(%)': yearTotal.totalEmission > 0 ? Number(((data.emission / yearTotal.totalEmission) * 100).toFixed(1)) : 0,
    };
  });
  const factorySheet = XLSX.utils.json_to_sheet(factoryData);
  factorySheet['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(workbook, factorySheet, '各厂区能源汇总');

  const benchmarkData = benchmarks.map(b => {
    const diff = ((companyEmission - b.emissionPerUnit) / b.emissionPerUnit) * 100;
    return {
      '行业': b.industry,
      '碳排放强度': `${b.emissionPerUnit} ${b.unit}`,
      '本企业排放强度': `${companyEmission.toFixed(2)} ${b.unit}`,
      '对比结果': diff > 0 ? `高于行业 ${Math.abs(diff).toFixed(1)}%` : `优于行业 ${Math.abs(diff).toFixed(1)}%`,
    };
  });
  const benchmarkSheet = XLSX.utils.json_to_sheet(benchmarkData);
  benchmarkSheet['!cols'] = [{ wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(workbook, benchmarkSheet, '行业基准对比');

  const approvalData = approvals.map(a => ({
    '审批时间': formatDate(a.createdAt),
    '类型': a.type === 'emission_record' ? '排放数据' : '项目',
    '审批人': a.approverName,
    '状态': a.status === 'approved' ? '通过' : a.status === 'rejected' ? '驳回' : '待审批',
    '意见': a.comment,
  }));
  const approvalSheet = XLSX.utils.json_to_sheet(approvalData);
  approvalSheet['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(workbook, approvalSheet, '审批记录');

  const projectData = projects.map(p => ({
    '项目名称': p.name,
    '类型': p.type === 'solar' ? '光伏发电' : p.type === 'energy_saving' ? '节能改造' : p.type === 'green_power' ? '绿电采购' : '其他',
    '状态': p.status === 'planning' ? '规划中' : p.status === 'in_progress' ? '进行中' : '已完成',
    '负责人': p.ownerName,
    '预算(万元)': p.budget,
    '实际成本(万元)': p.actualCost,
    '预期减排(tCO₂)': p.expectedReduction,
    '实际减排(tCO₂)': p.actualReduction,
    '开始日期': formatDate(p.startDate),
    '结束日期': formatDate(p.endDate),
  }));
  const projectSheet = XLSX.utils.json_to_sheet(projectData);
  projectSheet['!cols'] = [{ wch: 25 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(workbook, projectSheet, '减排项目');

  XLSX.writeFile(workbook, `${year}年度碳中和管理报告.xlsx`);
}

interface PDFExportOptions {
  year: number;
  monthlyData: MonthlySummary[];
  factories: Factory[];
  recordsByFactory: Record<string, { electricity: number; gas: number; steam: number; emission: number }>;
  approvals: ApprovalRecord[];
  benchmarks: IndustryBenchmark[];
  companyEmission: number;
  projects: ReductionProject[];
  companyName?: string;
  pendingTodos?: { title: string; priority: string; dueDate: string }[];
  includeApprovals?: boolean;
}

export async function exportAnnualPDF(options: PDFExportOptions): Promise<void> {
  const { year, monthlyData, factories, recordsByFactory, approvals, benchmarks, companyEmission, projects, companyName = '园区企业', pendingTodos = [], includeApprovals = true } = options;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let yPosition = margin;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(22, 101, 52);
  pdf.text(`${year}年度碳中和管理报告`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 10;

  pdf.setFontSize(12);
  pdf.setTextColor(100, 116, 139);
  pdf.text(companyName, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 5;
  pdf.text(`报告生成时间: ${formatDate(new Date().toISOString())} ${new Date().toLocaleTimeString('zh-CN')}`, pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 15;

  pdf.setDrawColor(22, 163, 74);
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  const yearData = monthlyData.filter(m => m.month.startsWith(year.toString()));
  const yearTotal = calculateYearTotal(yearData);

  pdf.setFontSize(16);
  pdf.setTextColor(22, 101, 52);
  pdf.text('一、年度关键指标', margin, yPosition);
  yPosition += 10;

  const kpis = [
    { label: '年度总用电量', value: `${formatNumber(yearTotal.totalElectricity, 0)} kWh` },
    { label: '年度总用气量', value: `${formatNumber(yearTotal.totalGas, 0)} m³` },
    { label: '年度总蒸汽量', value: `${formatNumber(yearTotal.totalSteam, 1)} t` },
    { label: '年度总碳排放', value: `${formatNumber(yearTotal.totalEmission, 2)} tCO₂` },
  ];

  pdf.setFontSize(11);
  kpis.forEach((kpi, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = margin + col * (contentWidth / 2 + 10);
    const y = yPosition + row * 12;

    pdf.setTextColor(100, 116, 139);
    pdf.setFont('helvetica', 'normal');
    pdf.text(kpi.label, x, y);

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(kpi.value, x + 35, y);
  });
  yPosition += 35;

  pdf.setFontSize(16);
  pdf.setTextColor(22, 101, 52);
  pdf.text('二、月度排放趋势', margin, yPosition);
  yPosition += 10;

  const tableHeaders = ['月份', '用电量(kWh)', '用气量(m³)', '蒸汽量(t)', '碳排放(tCO₂)'];
  const colWidths = [25, 35, 35, 30, 40];

  pdf.setFontSize(10);
  pdf.setTextColor(255, 255, 255);
  pdf.setFillColor(22, 163, 74);
  pdf.setDrawColor(22, 163, 74);

  let colX = margin;
  tableHeaders.forEach((header, i) => {
    pdf.roundedRect(colX, yPosition - 6, colWidths[i], 8, 1, 1, 'F');
    pdf.text(header, colX + 2, yPosition - 0.5);
    colX += colWidths[i];
  });
  yPosition += 6;

  pdf.setTextColor(15, 23, 42);
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);

  yearData.forEach((month, index) => {
    if (yPosition > pageHeight - margin - 20) {
      pdf.addPage();
      yPosition = margin;
    }

    const isEven = index % 2 === 0;
    if (isEven) {
      pdf.roundedRect(margin, yPosition - 4, contentWidth, 7, 1, 1, 'F');
    }

    colX = margin;
    const rowData = [
      formatMonth(month.month),
      formatNumber(month.electricity, 0),
      formatNumber(month.gas, 0),
      formatNumber(month.steam, 1),
      formatNumber(month.totalEmission, 2),
    ];

    rowData.forEach((data, i) => {
      pdf.text(data, colX + 2, yPosition + 1);
      colX += colWidths[i];
    });
    yPosition += 7;
  });
  yPosition += 10;

  pdf.setFontSize(16);
  pdf.setTextColor(22, 101, 52);
  pdf.text('三、各厂区排放分布', margin, yPosition);
  yPosition += 10;

  pdf.setFontSize(10);
  factories.forEach((factory, index) => {
    if (yPosition > pageHeight - margin - 20) {
      pdf.addPage();
      yPosition = margin;
    }

    const data = recordsByFactory[factory.id] || { electricity: 0, gas: 0, steam: 0, emission: 0 };
    const percentage = yearTotal.totalEmission > 0 ? (data.emission / yearTotal.totalEmission) * 100 : 0;

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${index + 1}. ${factory.name}`, margin, yPosition);

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 116, 139);
    pdf.text(`  碳排放: ${formatNumber(data.emission, 2)} tCO₂ (${percentage.toFixed(1)}%)`, margin + 5, yPosition + 5);
    pdf.text(`  用电: ${formatNumber(data.electricity, 0)} kWh | 燃气: ${formatNumber(data.gas, 0)} m³ | 蒸汽: ${formatNumber(data.steam, 1)} t`, margin + 5, yPosition + 10);
    yPosition += 16;
  });
  yPosition += 5;

  pdf.setFontSize(16);
  pdf.setTextColor(22, 101, 52);
  pdf.text('四、行业基准对比', margin, yPosition);
  yPosition += 10;

  pdf.setFontSize(10);
  benchmarks.forEach((benchmark, index) => {
    if (yPosition > pageHeight - margin - 20) {
      pdf.addPage();
      yPosition = margin;
    }

    const diff = ((companyEmission - benchmark.emissionPerUnit) / benchmark.emissionPerUnit) * 100;
    const isBetter = diff < 0;

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`${index + 1}. ${benchmark.industry}`, margin, yPosition);
    pdf.text(`   行业均值: ${benchmark.emissionPerUnit} ${benchmark.unit}`, margin + 5, yPosition + 5);
    pdf.text(`   本企业: ${companyEmission.toFixed(2)} ${benchmark.unit}`, margin + 5, yPosition + 10);

    pdf.setTextColor(isBetter ? 22 : 234, isBetter ? 163 : 88, isBetter ? 74 : 12);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`   ${isBetter ? '✓ 优于行业' : '⚠ 高于行业'} ${Math.abs(diff).toFixed(1)}%`, margin + 5, yPosition + 15);
    yPosition += 21;
  });

  if (includeApprovals && approvals.length > 0) {
    if (yPosition > pageHeight - margin - 40) {
      pdf.addPage();
      yPosition = margin;
    }

    yPosition += 5;
    pdf.setFontSize(16);
    pdf.setTextColor(22, 101, 52);
    pdf.text('五、审批记录摘要', margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(10);
    const recentApprovals = approvals.slice(-5);
    recentApprovals.forEach((approval, index) => {
      if (yPosition > pageHeight - margin - 20) {
        pdf.addPage();
        yPosition = margin;
      }

      const statusText = approval.status === 'approved' ? '通过' : approval.status === 'rejected' ? '驳回' : '待审批';
      const typeText = approval.type === 'emission_record' ? '排放数据' : '项目';

      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${index + 1}. [${typeText}] ${approval.approverName} - ${statusText}`, margin, yPosition);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`   时间: ${formatDate(approval.createdAt)}`, margin + 5, yPosition + 5);
      pdf.text(`   意见: ${approval.comment}`, margin + 5, yPosition + 10);
      yPosition += 16;
    });
  }

  if (pendingTodos.length > 0) {
    if (yPosition > pageHeight - margin - 40) {
      pdf.addPage();
      yPosition = margin;
    }

    yPosition += 5;
    pdf.setFontSize(16);
    pdf.setTextColor(234, 88, 12);
    pdf.text('⚠ 待补数据清单', margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(10);
    pendingTodos.forEach((todo, index) => {
      if (yPosition > pageHeight - margin - 20) {
        pdf.addPage();
        yPosition = margin;
      }

      const isHighPriority = todo.priority === 'high';
      pdf.setTextColor(isHighPriority ? 220 : 15, isHighPriority ? 38 : 23, isHighPriority ? 38 : 42);
      pdf.setFont(isHighPriority ? 'helvetica' : 'helvetica', isHighPriority ? 'bold' : 'normal');
      pdf.text(`${index + 1}. ${todo.title}`, margin, yPosition);
      pdf.setTextColor(100, 116, 139);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`   截止日期: ${formatDate(todo.dueDate)}`, margin + 5, yPosition + 5);
      yPosition += 11;
    });
  }

  pdf.setFontSize(9);
  pdf.setTextColor(148, 163, 184);
  pdf.text('本报告由碳中和管理系统自动生成', pageWidth / 2, pageHeight - 15, { align: 'center' });

  pdf.save(`${year}年度碳中和管理报告.pdf`);
}

export async function captureChartAsImage(elementId: string): Promise<string | null> {
  const element = document.getElementById(elementId);
  if (!element) return null;

  try {
    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2,
    });
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('Error capturing chart:', error);
    return null;
  }
}
