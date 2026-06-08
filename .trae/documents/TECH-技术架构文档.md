## 1. 架构设计
本系统采用前后端分离的纯前端架构，使用 React + TypeScript + Vite 构建，数据通过 Mock 模拟，支持未来接入真实后端 API。

```mermaid
graph TD
    A["浏览器层"] --> B["React 应用层"]
    B --> C["路由层 (React Router)"]
    B --> D["状态管理层 (Zustand)"]
    B --> E["UI 组件层"]
    E --> E1["布局组件"]
    E --> E2["业务组件"]
    E --> E3["图表组件 (Recharts)"]
    B --> F["服务层"]
    F --> F1["API 接口封装"]
    F --> F2["Mock 数据服务"]
    F --> F3["工具函数库"]
    G["样式层"] --> G1["Tailwind CSS"]
    G --> G2["CSS 变量主题系统"]
```

## 2. 技术选型

### 2.1 核心技术栈
- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **样式方案**：Tailwind CSS 3 + CSS 变量
- **路由管理**：React Router DOM 6
- **状态管理**：Zustand
- **图表库**：Recharts
- **图标库**：Lucide React
- **UI 组件**：自研组件库 + Headless UI
- **文件处理**：xlsx (Excel解析)

### 2.2 项目初始化
- **模板选择**：react-ts (React + TypeScript 纯前端)
- **包管理器**：npm (Windows 环境)
- **初始化命令**：`npm init vite-init@latest -y . "--" --template react-ts --force`

## 3. 路由定义
| 路由路径 | 页面名称 | 说明 |
|---------|---------|------|
| `/` | 总览页 | 数据概览、趋势图表、减排进度 |
| `/emission` | 排放录入页 | 能源数据录入、账单导入、异常标记 |
| `/projects` | 减排项目页 | 项目列表、登记编辑、效果跟踪 |
| `/reports` | 报表页 | 碳盘查摘要、基准对比、导出审批 |

## 4. 数据模型

### 4.1 实体关系图
```mermaid
erDiagram
    ENERGY_RECORD {
        string id "记录ID"
        string factoryId "厂区ID"
        string equipmentId "设备ID"
        string month "月份 YYYY-MM"
        number electricity "用电量 kWh"
        number gas "用气量 m³"
        number steam "蒸汽量 t"
        string status "状态：正常/异常/待审核"
        string exceptionReason "异常原因"
        string createdAt "创建时间"
        string updatedAt "更新时间"
    }
    
    FACTORY {
        string id "厂区ID"
        string name "厂区名称"
        string address "地址"
        string contact "联系人"
    }
    
    EQUIPMENT {
        string id "设备ID"
        string factoryId "所属厂区"
        string name "设备名称"
        string type "设备类型"
    }
    
    REDUCTION_PROJECT {
        string id "项目ID"
        string name "项目名称"
        string type "类型：光伏/节能改造/绿电采购"
        string status "状态：规划中/进行中/已完成"
        number budget "预算 万元"
        number actualCost "实际支出 万元"
        string ownerId "负责人ID"
        number expectedReduction "预期减排 tCO2"
        number actualReduction "实际减排 tCO2"
        string startDate "开始日期"
        string endDate "结束日期"
        string description "项目描述"
    }
    
    APPROVAL_RECORD {
        string id "审批ID"
        string recordId "关联记录ID"
        string type "审批类型"
        string approverId "审批人ID"
        string status "状态：通过/驳回"
        string comment "审批意见"
        string createdAt "审批时间"
    }
    
    TODO_ITEM {
        string id "待办ID"
        string type "类型：待补数据/待审批"
        string title "标题"
        string description "描述"
        string priority "优先级：高/中/低"
        string dueDate "截止日期"
        boolean completed "是否完成"
    }
    
    FACTORY ||--o{ ENERGY_RECORD : "拥有"
    FACTORY ||--o{ EQUIPMENT : "包含"
    EQUIPMENT ||--o{ ENERGY_RECORD : "产生"
    REDUCTION_PROJECT ||--o{ APPROVAL_RECORD : "关联"
    ENERGY_RECORD ||--o{ APPROVAL_RECORD : "关联"
```

### 4.2 TypeScript 类型定义
```typescript
// 能源消耗记录
interface EnergyRecord {
  id: string;
  factoryId: string;
  equipmentId: string;
  month: string;
  electricity: number;
  gas: number;
  steam: number;
  status: 'normal' | 'exception' | 'pending';
  exceptionReason?: string;
  createdAt: string;
  updatedAt: string;
}

// 厂区
interface Factory {
  id: string;
  name: string;
  address: string;
  contact: string;
}

// 减排项目
interface ReductionProject {
  id: string;
  name: string;
  type: 'solar' | 'energy_saving' | 'green_power' | 'other';
  status: 'planning' | 'in_progress' | 'completed';
  budget: number;
  actualCost: number;
  ownerId: string;
  expectedReduction: number;
  actualReduction: number;
  startDate: string;
  endDate: string;
  description: string;
}

// 碳排放因子（用于折算）
interface EmissionFactor {
  electricity: number; // tCO2/kWh
  gas: number;         // tCO2/m³
  steam: number;       // tCO2/t
}

// 月度汇总
interface MonthlySummary {
  month: string;
  electricity: number;
  gas: number;
  steam: number;
  totalEmission: number;
}
```

### 4.3 碳排放折算公式
```
总碳排放 = 用电量 × 电力排放因子 + 用气量 × 燃气排放因子 + 蒸汽量 × 蒸汽排放因子

中国区域电网平均排放因子：约 0.5810 tCO2/MWh = 0.000581 tCO2/kWh
天然气排放因子：约 2.1622 kgCO2/m³ = 0.0021622 tCO2/m³
蒸汽排放因子（按典型工业锅炉）：约 0.11 tCO2/t
```

## 5. 目录结构
```
d:\code\TraeProjects\1021/
├── src/
│   ├── components/          # 通用组件
│   │   ├── layout/         # 布局组件
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── Layout.tsx
│   │   ├── ui/             # 基础UI组件
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── Badge.tsx
│   │   └── charts/         # 图表组件
│   │       ├── LineChart.tsx
│   │       ├── PieChart.tsx
│   │       └── BarChart.tsx
│   ├── pages/              # 页面组件
│   │   ├── Dashboard.tsx
│   │   ├── EmissionEntry.tsx
│   │   ├── Projects.tsx
│   │   └── Reports.tsx
│   ├── store/              # 状态管理
│   │   ├── useEnergyStore.ts
│   │   ├── useProjectStore.ts
│   │   └── useReportStore.ts
│   ├── services/           # 服务层
│   │   ├── api.ts
│   │   ├── mockData.ts
│   │   └── emissionCalc.ts
│   ├── types/              # 类型定义
│   │   └── index.ts
│   ├── utils/              # 工具函数
│   │   ├── format.ts
│   │   ├── excelParser.ts
│   │   └── constants.ts
│   ├── App.tsx             # 根组件
│   ├── main.tsx            # 入口文件
│   └── index.css           # 全局样式
├── public/                 # 静态资源
├── .trae/
│   └── documents/          # 项目文档
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

## 6. 核心实现要点

### 6.1 主题系统
使用 CSS 变量 + Tailwind 扩展配置实现绿色环保主题：
```css
:root {
  --color-primary: #15803d;
  --color-primary-light: #22c55e;
  --color-primary-dark: #166534;
  --color-secondary: #86efac;
  --color-warning: #f97316;
  --color-info: #3b82f6;
}
```

### 6.2 状态管理
使用 Zustand 管理全局状态，按业务领域拆分 Store：
- 能源数据 Store：管理能源消耗记录、厂区、设备数据
- 项目 Store：管理减排项目数据
- 报表 Store：管理报表数据、审批记录、待办事项

### 6.3 图表可视化
使用 Recharts 实现：
- 碳排放趋势折线图（近12个月）
- 能源结构环形图
- 减排效果对比柱状图
- 预算执行进度图

### 6.4 文件导入
使用 xlsx 库解析 Excel 账单文件，自动识别数据列并映射到系统字段，支持批量导入和数据校验。

### 6.5 数据导出
支持导出：
- Excel 格式数据报表
- PDF 格式正式报告（前端生成或模板下载）
