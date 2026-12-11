export type DemoRole = '主管' | '护理员' | '审核员' | '研发';
export type PredictionStatus = '有效' | '数据不足' | '已过期' | '生成失败';
export type RecordKind =
  '饮水' | '饮食' | '如厕' | '睡眠' | '活动' | '用药' | '皮肤' | '症状' | '排泄照护' | '体质评估';
export type EventKind = '人工确认尿湿' | '疑似尿湿' | '原始信号' | '辅助如厕' | '更换纸尿裤' | '设备离线';
export type AssessmentStatus = '待审核' | '需补采' | '已审核' | '已归档';
export type AssessmentKind = '完整评估' | '舌象观察' | '日常记录';
export type PhotoQuality = '合格' | '需重采' | '未评估';
export type TaskKind =
  '预测性检查' | '健康复评' | '常规检查' | '实际尿湿' | '设备异常' | '跌倒核查' | '预算巡检';
export interface WardIncident {
  id: string;
  elderId: string;
  at: string;
  source: string;
  details: string;
  status: '告警' | '已确认' | '已处置';
  taskId?: string;
  confirmedAt?: string;
  closedAt?: string;
}
export interface WardHandover {
  at: string;
  items: { label: string; source: string; elderId: string; taskId?: string }[];
}
export type TaskStatus = '待认领' | '处理中' | '已完成' | '未执行';
export type RiskPoint = { at: string; value: number };
export interface Elder {
  id: string;
  name: string;
  age: number;
  area: 'A 区' | 'B 区';
  bed: string;
  level: number;
  device: '在线' | '离线';
  coverage: number;
  status: '在护' | '待建档';
  sex: string;
  height: number | null;
  weight: number | null;
  functionLevel: string;
  cognitive: string;
  independence: string;
  conditions: string;
  allergies: string;
  medications: string;
  incontinence: string;
  editedAt: string | null;
}
export interface Observation {
  id: string;
  elderId: string;
  at: string;
  kind: RecordKind;
  source: string;
  value: number | null;
  unit: string;
  note: string;
  assessmentId?: string;
  taskId?: string;
}
export interface CareEvent {
  id: string;
  elderId: string;
  at: string;
  kind: EventKind;
  source: string;
  taskId?: string;
}
export interface Draft {
  kind: AssessmentKind;
  at: string;
  source: string;
  step: number;
  recordKind: RecordKind;
  value: number | null;
  unit: string;
  note: string;
  answers: (number | null)[];
  sample: number | null;
  quality: PhotoQuality;
}
export interface Feature {
  name: string;
  value: string;
  confidence: number | null;
  revised?: string;
}
export interface Review {
  at: string;
  action: AssessmentStatus;
  note: string;
}
export interface Assessment {
  id: string;
  elderId: string;
  kind: AssessmentKind;
  at: string;
  source: string;
  status: AssessmentStatus;
  answers: (number | null)[];
  scores: number[];
  sample: number | null;
  quality: PhotoQuality;
  features: Feature[];
  note: string;
  reviews: Review[];
}
export interface RiskWindow {
  start: string;
  end: string;
  probability: number;
}
export interface ShiftWindow extends RiskWindow {
  name: string;
  values: number[];
  labels: string[];
  band: [number, number];
}
export interface Prediction {
  id: string;
  elderId: string;
  at: string;
  validUntil: string;
  status: PredictionStatus;
  version: string;
  halfHours: RiskWindow[];
  hours: RiskWindow[];
  cumulative: number[];
  shiftWindows?: ShiftWindow[];
  count: { nextDay: number; nextWeek: number } | null;
}
export interface Task {
  id: string;
  elderId: string;
  kind: TaskKind;
  subject: string;
  status: TaskStatus;
  start: string;
  end: string;
  by: string;
  madeAt: string;
  predictionId?: string;
  result: string;
  note: string;
  doneAt?: string;
  intervention: boolean;
}
export interface Dismissal {
  elderId: string;
  predictionId: string;
  start: string;
  end: string;
  at: string;
}
export interface DemoState {
  wardIncidents?: WardIncident[];
  wardHandover?: WardHandover;
  clock: string;
  elders: Elder[];
  observations: Observation[];
  events: CareEvent[];
  assessments: Assessment[];
  predictions: Prediction[];
  tasks: Task[];
  drafts: Record<string, Draft>;
  dismissals?: Dismissal[];
  profileHistory: { elderId: string; at: string; fields: string[] }[];
  handovers: { at: string; text: string }[];
}
