import type {
  Assessment,
  CareEvent,
  DemoState,
  Draft,
  Elder,
  Feature,
  Observation,
  Prediction,
  PredictionStatus,
  RiskWindow,
  ShiftWindow,
  Task,
} from './types';

export const SCALE = [
  '平和质',
  '气虚质',
  '阳虚质',
  '阴虚质',
  '痰湿质',
  '湿热质',
  '血瘀质',
  '气郁质',
  '特禀质',
];
export const QUESTIONS = [
  '近一周精力充足吗？',
  '近期容易疲倦吗？',
  '平时是否容易感觉冷？',
  '近期口干时是否想饮水？',
  '近期身体是否容易觉得沉重？',
  '天气闷热时是否容易不适？',
  '近日皮肤是否容易出现淤青？',
  '近期是否容易感到紧张？',
  '季节变化时是否容易打喷嚏？',
];
export const FEATURE_NAMES = ['舌色', '舌形', '苔色', '苔覆盖', '齿痕', '裂纹'];
export const FEATURE_VALUES = [
  ['淡红', '偏淡', '偏红'],
  ['适中', '偏胖', '偏瘦'],
  ['薄白', '白', '微黄'],
  ['局部', '均匀', '较多'],
  ['未观察到', '轻度', '明显'],
  ['未观察到', '轻度', '明显'],
];
export const ZONE = 'Asia/Shanghai';
const shortTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const fullTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: ZONE,
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const localDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export const time = (s: string) => shortTime.format(new Date(s));
export const dateTime = (s: string) => fullTime.format(new Date(s));
export const day = (s: string | Date) => localDate.format(new Date(s));
export const offset = (s: string, minutes: number) =>
  new Date(Date.parse(s) + minutes * 60_000).toISOString();
export const inputDate = (s: string) => day(s) + 'T' + time(s);
export const fromInput = (s: string) => new Date(s + '+08:00').toISOString();
export const windowLabel = (start: string, end: string) => time(start) + '–' + time(end);
const todayAt = (s: string, clock: string) => new Date(day(clock) + 'T' + s + ':00+08:00').toISOString();
function demoWindows(clock: string): ShiftWindow[] {
  return [
    {
      name: '今晚',
      start: todayAt('21:00', clock),
      end: todayAt('23:00', clock),
      probability: 70,
      values: [14, 17, 34, 69, 72, 71, 37, 19, 15],
      labels: ['18:00', '20:00', '22:00', '00:00', '02:00'],
      band: [3, 5] as [number, number],
    },
    {
      name: '明早',
      start: offset(todayAt('06:00', clock), 1440),
      end: offset(todayAt('08:00', clock), 1440),
      probability: 60,
      values: [12, 14, 20, 26, 62, 64, 54, 29, 15],
      labels: ['02:00', '04:00', '06:00', '08:00', '10:00'],
      band: [4, 6] as [number, number],
    },
  ];
}
export function mockFeatures(sample: number | null, quality: string): Feature[] {
  return FEATURE_NAMES.map((name, i) => ({
    name,
    value:
      sample === null || quality !== '合格'
        ? '待人工记录'
        : FEATURE_VALUES[i][(sample + (i === 1 ? 1 : 0)) % 3],
    confidence: sample === null || quality !== '合格' ? null : 83 + ((sample * 5 + i * 3) % 13),
  }));
}
export const demoScores = (answers: (number | null)[]) =>
  answers.map((value, i) => (value === null ? 0 : Math.min(96, 20 + value * 14 + ((i * 7) % 11))));
export function newDraft(clock: string): Draft {
  return {
    kind: '完整评估',
    at: inputDate(clock),
    source: '护理员观察',
    step: 0,
    recordKind: '饮水',
    value: null,
    unit: 'mL',
    note: '',
    answers: Array(9).fill(null),
    sample: null,
    quality: '未评估',
  };
}
export function predictionFor(
  elder: Elder,
  clock: string,
  version: string,
  index = 0,
  status?: PredictionStatus,
): Prediction {
  const ordinal = Number(elder.id.slice(1)),
    at = offset(clock, index * 3);
  const effective = status ?? (elder.device === '离线' || elder.coverage < 60 ? '数据不足' : '有效');
  const valid = effective === '有效' || effective === '已过期';
  const segment = (count: number, minutes: number): RiskWindow[] =>
    valid
      ? Array.from({ length: count }, (_, i) => ({
          start: offset(at, i * minutes),
          end: offset(at, (i + 1) * minutes),
          probability: Math.min(
            88,
            22 +
              (ordinal % 4) * 6 +
              (minutes === 30 ? 0 : 8) +
              Math.max(0, 39 - Math.abs(i - (minutes === 30 ? 5 : 2)) * 12) +
              (index % 4),
          ),
        }))
      : [];
  return {
    id: 'pred-' + elder.id + '-' + index,
    elderId: elder.id,
    at,
    validUntil: offset(at, effective === '已过期' ? -15 : 240),
    status: effective,
    version,
    halfHours: segment(8, 30),
    hours: segment(4, 60),
    cumulative: valid ? [28 + (ordinal % 4), 45 + (ordinal % 8), 66 + (ordinal % 10)] : [],
    shiftWindows: valid && elder.id === 'E01' ? demoWindows(clock) : undefined,
    count: valid ? { nextDay: 2 + (ordinal % 3), nextWeek: 16 + (ordinal % 5) * 2 } : null,
  };
}
export function createFixtures(anchor = new Date()): DemoState {
  const clock = new Date(day(anchor) + 'T18:00:00+08:00').toISOString();
  const names = [
    '林素琴',
    '陈明远',
    '周桂芳',
    '黄岚',
    '许卫东',
    '郑玉华',
    '魏松年',
    '陆秋兰',
    '罗春萍',
    '张世安',
    '顾兰',
    '姚淑芬',
  ];
  const elders: Elder[] = names.map((name, i) => ({
    id: 'E' + String(i + 1).padStart(2, '0'),
    name,
    age: 76 + ((i * 3) % 15),
    area: i < 6 ? 'A 区' : 'B 区',
    bed: String(i < 6 ? 206 + i + (i > 0 ? 1 : 0) : 305 + i - 6).padStart(3, '0'),
    level: 1 + (i % 3),
    device: [2, 7].includes(i) ? '离线' : '在线',
    coverage: [2, 7].includes(i) ? 42 : 97 - (i % 3),
    status: i === 11 ? '待建档' : '在护',
    sex: i % 3 === 1 ? '男' : '女',
    height: i === 11 ? null : 152 + i,
    weight: i === 11 ? null : 50 + i,
    functionLevel: i % 3 === 0 ? '需辅助行动' : '可自主行动',
    cognitive: i % 3 === 1 ? '已评估' : '待评估',
    independence: i % 3 === 0 ? '部分协助' : '基本自理',
    conditions: '',
    allergies: '',
    medications: '',
    incontinence: '',
    editedAt: null,
  }));
  const observations: Observation[] = [
    {
      id: 'obs-1',
      elderId: 'E01',
      kind: '饮水',
      at: todayAt('17:10', clock),
      source: '护理员观察',
      value: 150,
      unit: 'mL',
      note: '晚餐前饮水',
    },
    {
      id: 'obs-2',
      elderId: 'E01',
      kind: '排泄照护',
      at: todayAt('14:20', clock),
      source: '护理记录',
      value: null,
      unit: '',
      note: '护理员确认尿湿并完成更换',
    },
    {
      id: 'obs-3',
      elderId: 'E01',
      kind: '体质评估',
      at: todayAt('08:40', clock),
      source: '模拟评估',
      value: null,
      unit: '',
      note: '已记录舌色、舌苔与问询结果',
      assessmentId: 'assessment-1',
    },
    {
      id: 'obs-4',
      elderId: 'E01',
      kind: '睡眠',
      at: todayAt('07:10', clock),
      source: '长者自述',
      value: 6.7,
      unit: '小时',
      note: '昨夜睡眠',
    },
    {
      id: 'obs-5',
      elderId: 'E01',
      kind: '活动',
      at: todayAt('06:50', clock),
      source: '护理员观察',
      value: 10,
      unit: '分钟',
      note: '早间室内步行',
    },
  ];
  for (let i = 1; i <= 56; i++) {
    const kind = (['饮水', '睡眠', '活动', '饮食', '用药'] as const)[i % 5];
    observations.push({
      id: 'obs-history-' + i,
      elderId: 'E01',
      kind,
      at: offset(clock, -1440 * i + 15),
      source: '演示历史记录',
      value:
        kind === '饮水'
          ? 120 + (i % 5) * 20
          : kind === '睡眠'
            ? 6 + (i % 3) * 0.5
            : kind === '活动'
              ? 12 + (i % 4) * 5
              : null,
      unit: kind === '饮水' ? 'mL' : kind === '睡眠' ? '小时' : kind === '活动' ? '分钟' : '',
      note: '已记录',
    });
  }
  const events: CareEvent[] = elders.flatMap((elder, i) =>
    Array.from({ length: i === 0 ? 43 : 8 }, (_, n) => {
      const kind =
        n % 10 === 7
          ? '原始信号'
          : n % 10 === 8
            ? '疑似尿湿'
            : n % 10 === 9
              ? '更换纸尿裤'
              : n % 10 === 6
                ? '辅助如厕'
                : elder.device === '离线' && n % 3 === 0
                  ? '设备离线'
                  : '人工确认尿湿';
      return {
        id: 'evt-' + elder.id + '-' + n,
        elderId: elder.id,
        at: offset(clock, -(n * 990 + (i + 1) * 89)),
        kind,
        source:
          kind === '原始信号' || kind === '疑似尿湿' || kind === '设备离线' ? '传感器示例' : '护理记录示例',
      };
    }),
  );
  events.push({
    id: 'evt-extra-offline',
    elderId: 'E03',
    at: offset(clock, -15),
    kind: '设备离线',
    source: '传感器示例',
  });
  const assessments: Assessment[] = [0, 1, 2, 3, 4].map((i) => {
    const answers = [2, 4, 2, 1, 2, 1, 1, 1, 1],
      assessmentAt = offset(todayAt('08:40', clock), i < 3 ? -1440 * i * 8 : -1440);
    const low = i === 3;
    return {
      id: 'assessment-' + (i + 1),
      elderId: i < 3 ? 'E01' : i === 3 ? 'E08' : 'E02',
      at: assessmentAt,
      kind: '完整评估',
      source: '内置模拟评估',
      status: i < 3 ? '已归档' : '待审核',
      answers,
      scores: demoScores(answers),
      sample: i % 3,
      quality: low ? '需重采' : '合格',
      features: mockFeatures(i % 3, low ? '需重采' : '合格'),
      note: '',
      reviews: i < 3 ? [{ at: assessmentAt, action: '已归档', note: '示例审核' }] : [],
    };
  });
  const tasks: Task[] = [
    {
      id: 'task-initial-1',
      elderId: 'E02',
      kind: '常规检查',
      subject: '记录晚餐饮水',
      status: '待认领',
      start: offset(clock, 30),
      end: offset(clock, 50),
      by: '赵宁',
      madeAt: clock,
      result: '',
      note: '',
      intervention: false,
    },
    {
      id: 'task-initial-2',
      elderId: 'E01',
      kind: '常规检查',
      subject: '夜班例行巡视',
      status: '待认领',
      start: offset(clock, 120),
      end: offset(clock, 155),
      by: '赵宁',
      madeAt: clock,
      result: '',
      note: '',
      intervention: false,
    },
    {
      id: 'task-history',
      elderId: 'E01',
      kind: '预测性检查',
      subject: '历史预测性检查',
      status: '已完成',
      start: offset(clock, -1300),
      end: offset(clock, -1240),
      by: '赵宁',
      madeAt: offset(clock, -1400),
      predictionId: 'pred-E01-history',
      result: '已检查，未发现需更换情况',
      note: '示例护理后观察',
      doneAt: offset(clock, -1260),
      intervention: true,
    },
  ];
  const predictions = elders.map((elder, i) =>
    predictionFor(elder, clock, '模拟 v0.1', 0, i === 4 ? '已过期' : i === 6 ? '生成失败' : undefined),
  );
  predictions.push({
    ...predictionFor(elders[0], offset(clock, -1440), '模拟 v0.1', 0, '已过期'),
    id: 'pred-E01-history',
  });
  return {
    clock,
    elders,
    observations,
    events,
    assessments,
    predictions,
    tasks,
    drafts: {},
    profileHistory: [],
    handovers: [],
  };
}
