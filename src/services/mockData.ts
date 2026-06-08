import {
  Factory,
  Equipment,
  EnergyRecord,
  ReductionProject,
  ApprovalRecord,
  TodoItem,
} from '@/types';
import { generateMonthRange, getCurrentMonth, generateId } from '@/utils/format';

export const MOCK_FACTORIES: Factory[] = [
  { id: 'f1', name: '一号厂区', address: '工业园区A区1栋', contact: '张经理' },
  { id: 'f2', name: '二号厂区', address: '工业园区A区2栋', contact: '李经理' },
  { id: 'f3', name: '三号厂区', address: '工业园区B区1栋', contact: '王经理' },
];

export const MOCK_EQUIPMENTS: Equipment[] = [
  { id: 'e1', factoryId: 'f1', name: '1号生产车间', type: '生产设备' },
  { id: 'e2', factoryId: 'f1', name: '2号生产车间', type: '生产设备' },
  { id: 'e3', factoryId: 'f1', name: '办公空调系统', type: '空调设备' },
  { id: 'e4', factoryId: 'f2', name: '1号生产线', type: '生产设备' },
  { id: 'e5', factoryId: 'f2', name: '2号生产线', type: '生产设备' },
  { id: 'e6', factoryId: 'f2', name: '锅炉房', type: '动力设备' },
  { id: 'e7', factoryId: 'f3', name: '组装车间', type: '生产设备' },
  { id: 'e8', factoryId: 'f3', name: '冷链系统', type: '制冷设备' },
];

export function generateMockEnergyRecords(): EnergyRecord[] {
  const records: EnergyRecord[] = [];
  const months = generateMonthRange(getCurrentMonth(), 12);
  const factoryIds = MOCK_FACTORIES.map(f => f.id);
  const equipmentMap = MOCK_EQUIPMENTS.reduce((acc, e) => {
    if (!acc[e.factoryId]) acc[e.factoryId] = [];
    acc[e.factoryId].push(e.id);
    return acc;
  }, {} as Record<string, string[]>);

  months.forEach((month, monthIdx) => {
    factoryIds.forEach(factoryId => {
      const equipmentIds = equipmentMap[factoryId] || [];
      equipmentIds.forEach(equipmentId => {
        const baseElectricity = 5000 + Math.random() * 10000;
        const baseGas = 1000 + Math.random() * 3000;
        const baseSteam = 50 + Math.random() * 100;

        const seasonalFactor = 1 + 0.2 * Math.sin((monthIdx / 12) * Math.PI * 2);
        const randomFactor = 0.9 + Math.random() * 0.2;

        const electricity = Math.round(baseElectricity * seasonalFactor * randomFactor);
        const gas = Math.round(baseGas * seasonalFactor * randomFactor);
        const steam = Math.round(baseSteam * seasonalFactor * randomFactor * 10) / 10;

        const isLatestMonth = monthIdx === months.length - 1;
        const isException = isLatestMonth && Math.random() < 0.15;

        records.push({
          id: generateId(),
          factoryId,
          equipmentId,
          month,
          electricity,
          gas,
          steam,
          status: isException ? 'exception' : (isLatestMonth && Math.random() < 0.1 ? 'pending' : 'normal'),
          exceptionReason: isException ? '数据异常偏高，待核实' : undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      });
    });
  });

  return records;
}

export const MOCK_PROJECTS: ReductionProject[] = [
  {
    id: 'p1',
    name: '屋顶光伏发电项目',
    type: 'solar',
    status: 'in_progress',
    budget: 150,
    actualCost: 95,
    ownerId: 'u1',
    ownerName: '张工',
    expectedReduction: 120,
    actualReduction: 65,
    startDate: '2026-01-15',
    endDate: '2026-06-30',
    description: '在一号厂区和二号厂房屋顶安装1MW光伏发电系统，预计年发电量120万kWh。',
    createdAt: '2025-12-01T10:00:00Z',
  },
  {
    id: 'p2',
    name: 'LED照明节能改造',
    type: 'energy_saving',
    status: 'completed',
    budget: 45,
    actualCost: 42,
    ownerId: 'u2',
    ownerName: '李工',
    expectedReduction: 35,
    actualReduction: 38,
    startDate: '2025-10-01',
    endDate: '2025-12-15',
    description: '将所有厂区传统荧光灯替换为LED节能灯，预计节电30%。',
    createdAt: '2025-09-15T10:00:00Z',
  },
  {
    id: 'p3',
    name: '2026年度绿电采购',
    type: 'green_power',
    status: 'in_progress',
    budget: 200,
    actualCost: 100,
    ownerId: 'u3',
    ownerName: '王经理',
    expectedReduction: 200,
    actualReduction: 85,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    description: '通过电力交易中心采购风电和光伏电力共计500万kWh。',
    createdAt: '2025-12-20T10:00:00Z',
  },
  {
    id: 'p4',
    name: '空调系统变频改造',
    type: 'energy_saving',
    status: 'planning',
    budget: 80,
    actualCost: 0,
    ownerId: 'u1',
    ownerName: '张工',
    expectedReduction: 45,
    actualReduction: 0,
    startDate: '2026-07-01',
    endDate: '2026-09-30',
    description: '对中央空调系统进行变频改造，根据负荷自动调节运行频率。',
    createdAt: '2026-03-10T10:00:00Z',
  },
  {
    id: 'p5',
    name: '余热回收利用项目',
    type: 'other',
    status: 'planning',
    budget: 120,
    actualCost: 0,
    ownerId: 'u4',
    ownerName: '赵工',
    expectedReduction: 55,
    actualReduction: 0,
    startDate: '2026-08-01',
    endDate: '2026-12-31',
    description: '回收生产设备余热用于厂区供暖和热水供应，减少燃气消耗。',
    createdAt: '2026-04-01T10:00:00Z',
  },
];

export const MOCK_APPROVALS: ApprovalRecord[] = [
  {
    id: 'a1',
    recordId: 'rec1',
    type: 'emission_record',
    approverId: 'm1',
    approverName: '陈总监',
    status: 'approved',
    comment: '数据核对无误',
    createdAt: '2026-05-20T14:30:00Z',
  },
  {
    id: 'a2',
    recordId: 'rec2',
    type: 'emission_record',
    approverId: 'm1',
    approverName: '陈总监',
    status: 'approved',
    comment: '确认无误',
    createdAt: '2026-05-18T10:15:00Z',
  },
  {
    id: 'a3',
    recordId: 'p2',
    type: 'project',
    approverId: 'm2',
    approverName: '刘副总',
    status: 'approved',
    comment: '项目效果良好，建议推广',
    createdAt: '2025-12-20T16:00:00Z',
  },
];

export const MOCK_TODOS: TodoItem[] = [
  {
    id: 't1',
    type: 'missing_data',
    title: '三号厂区6月蒸汽数据待补',
    description: '冷链系统蒸汽消耗数据尚未录入，请尽快补充',
    priority: 'high',
    dueDate: '2026-06-15',
    completed: false,
    relatedId: 'e8',
    relatedName: '冷链系统',
  },
  {
    id: 't2',
    type: 'missing_data',
    title: '二号厂区5月数据异常待核实',
    description: '用气量数据异常偏高，请核实原因并修正',
    priority: 'high',
    dueDate: '2026-06-10',
    completed: false,
    relatedId: 'e6',
    relatedName: '锅炉房',
  },
  {
    id: 't3',
    type: 'approval',
    title: '光伏项目预算调整审批',
    description: '屋顶光伏发电项目申请增加预算20万元',
    priority: 'medium',
    dueDate: '2026-06-12',
    completed: false,
    relatedId: 'p1',
    relatedName: '屋顶光伏发电项目',
  },
  {
    id: 't4',
    type: 'missing_data',
    title: '各厂区季度数据复核',
    description: '请复核Q2各厂区能源数据准确性',
    priority: 'medium',
    dueDate: '2026-06-20',
    completed: false,
  },
  {
    id: 't5',
    type: 'approval',
    title: '绿电采购合同审批',
    description: '2026年下半年绿电采购合同待审批',
    priority: 'high',
    dueDate: '2026-06-08',
    completed: false,
    relatedId: 'p3',
    relatedName: '2026年度绿电采购',
  },
];
