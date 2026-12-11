import { computed, shallowRef, ref } from 'vue';
import { defineStore } from 'pinia';
import {
  createFixtures,
  demoScores,
  fromInput,
  mockFeatures,
  newDraft,
  offset,
  predictionFor,
} from './fixtures';
import type {
  Assessment,
  AssessmentKind,
  AssessmentStatus,
  DemoRole,
  DemoState,
  Draft,
  Elder,
  EventKind,
  Observation,
  RiskWindow,
  Task,
  TaskKind,
  WardIncident,
  WardHandover,
} from './types';

const STORAGE = 'carelink-v2-sim-2';
const sleep = () => new Promise<void>((resolve) => window.setTimeout(resolve, 280));
const id = (prefix: string) => prefix + '-' + crypto.randomUUID();
export const roles: DemoRole[] = ['主管', '护理员', '审核员', '研发'];
export const caregivers = ['赵宁', '王萍'] as const;
export const recordKinds = [
  '饮水',
  '饮食',
  '如厕',
  '睡眠',
  '活动',
  '用药',
  '皮肤',
  '症状',
  '排泄照护',
  '体质评估',
] as const;
export const eventKinds: EventKind[] = [
  '人工确认尿湿',
  '疑似尿湿',
  '原始信号',
  '辅助如厕',
  '更换纸尿裤',
  '设备离线',
];
export const taskKinds: TaskKind[] = [
  '预测性检查',
  '健康复评',
  '常规检查',
  '实际尿湿',
  '设备异常',
  '跌倒核查',
  '预算巡检',
];
export const results = [
  '已检查，未发现需更换情况',
  '已协助如厕',
  '实际确认尿湿',
  '已复评',
  '未执行',
  '需继续跟进',
];
export const fallResults = ['已到场并登记处置', '现场核实为日常动作'];

function readSaved(raw: string | null): DemoState | undefined {
  try {
    const value = JSON.parse(raw || 'null') as DemoState | null;
    if (
      value &&
      Array.isArray(value.elders) &&
      Array.isArray(value.tasks) &&
      Array.isArray(value.assessments) &&
      value.drafts
    )
      return value;
  } catch {
    /* 使用初始模拟样本。 */
  }
}

function loadState() {
  try {
    return readSaved(localStorage.getItem(STORAGE)) ?? createFixtures();
  } catch {
    return createFixtures();
  }
}

function serializable(state: DemoState): DemoState {
  // 仅结构化演示值进入存储。用户输入的自由文本与测试图像仅在当前会话保留。
  const initial = createFixtures(new Date(state.clock));
  const baseNotes = new Map(initial.observations.map((r) => [r.id, r.note]));
  const taskResults = new Map(state.tasks.map((task) => [task.id, task.result]));
  return {
    ...state,
    elders: state.elders.map((r) => ({ ...r, conditions: '', allergies: '', medications: '' })),
    observations: state.observations.map((r) => ({
      ...r,
      note: r.taskId ? (taskResults.get(r.taskId) ?? '') : (baseNotes.get(r.id) ?? ''),
    })),
    assessments: state.assessments.map((r) => ({
      ...r,
      note: '',
      reviews: r.reviews.map((v) => ({ ...v, note: '' })),
    })),
    tasks: state.tasks.map((r) => ({ ...r, note: '' })),
    drafts: Object.fromEntries(Object.entries(state.drafts).map(([k, v]) => [k, { ...v, note: '' }])),
    handovers: state.handovers.map((r) => ({ ...r, text: '' })),
  };
}

export const useV2 = defineStore('carelink-v2', () => {
  const state = shallowRef(loadState());
  const role = ref<DemoRole>('主管');
  const caregiver = ref<(typeof caregivers)[number]>(caregivers[0]);
  const selected = ref(state.value.elders[0].id);
  const version = ref('模拟 v0.1');
  const threshold = ref(60);
  const storageError = ref('');
  const canAssign = computed(() => role.value === '主管');
  const canReview = computed(() => role.value === '审核员');
  const nextTime = () =>
    offset(
      state.value.clock,
      state.value.tasks.length +
        state.value.assessments.length +
        state.value.handovers.length +
        state.value.profileHistory.length,
    );
  type AssessmentAction = '保存草稿' | '提交审核';

  function save(next: DemoState) {
    state.value = next;
    try {
      localStorage.setItem(STORAGE, JSON.stringify(serializable(next)));
      storageError.value = '';
    } catch {
      storageError.value = '浏览器存储不可用，修改仅在此次会话有效。';
    }
  }
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE) {
      const value = readSaved(event.newValue);
      if (value) state.value = value;
    }
  });
  const elderById = (key: string) => state.value.elders.find((e) => e.id === key);
  const assessmentById = (key: string) => state.value.assessments.find((e) => e.id === key);
  const allAssessments = (key: string) =>
    state.value.assessments.filter((a) => a.elderId === key).sort((a, b) => b.at.localeCompare(a.at));
  const effectiveAssessment = (key: string) =>
    allAssessments(key).find((a) => a.status === '已归档' && a.kind === '完整评估');
  const observations = (key: string) =>
    state.value.observations.filter((a) => a.elderId === key).sort((a, b) => b.at.localeCompare(a.at));
  const tasks = (key?: string) =>
    state.value.tasks.filter((a) => !key || a.elderId === key).sort((a, b) => a.start.localeCompare(b.start));
  const openTasks = (key?: string) => tasks(key).filter((t) => ['待认领', '处理中'].includes(t.status));
  const predictions = (key: string) => state.value.predictions.filter((p) => p.elderId === key);
  const latest = (key: string) => predictions(key)[0];
  const events = (key: string, days: number, kind?: EventKind) =>
    state.value.events
      .filter(
        (e) =>
          e.elderId === key && e.at >= offset(state.value.clock, -days * 1440) && (!kind || e.kind === kind),
      )
      .sort((a, b) => b.at.localeCompare(a.at));
  const confirmed = (key: string, days: number) => events(key, days, '人工确认尿湿');
  const draftKey = (elderId: string, kind: AssessmentKind) => elderId + ':' + kind;
  function savedDraft(elderId: string, kind: AssessmentKind) {
    const legacy = state.value.drafts[elderId];
    return state.value.drafts[draftKey(elderId, kind)] ?? (legacy?.kind === kind ? legacy : undefined);
  }

  function latestDraft(elderId: string, kind: AssessmentKind): Draft {
    return savedDraft(elderId, kind) ?? { ...newDraft(state.value.clock), kind };
  }

  function withoutDraft(elderId: string, kind: AssessmentKind) {
    const drafts = { ...state.value.drafts };
    delete drafts[draftKey(elderId, kind)];
    if (drafts[elderId]?.kind === kind) delete drafts[elderId];
    return drafts;
  }

  function saveDraft(key: string, draft: Draft) {
    if (elderById(key))
      save({
        ...state.value,
        drafts: {
          ...withoutDraft(key, draft.kind),
          [draftKey(key, draft.kind)]: { ...draft, answers: [...draft.answers] },
        },
      });
  }
  function dropDraft(key: string, kind: AssessmentKind) {
    save({ ...state.value, drafts: withoutDraft(key, kind) });
  }
  function addObservation(key: string, draft: Draft) {
    const row: Observation = {
      id: id('obs'),
      elderId: key,
      at: fromInput(draft.at),
      kind: draft.recordKind,
      source: draft.source,
      value: draft.value,
      unit: draft.unit,
      note: draft.note,
    };
    const drafts = withoutDraft(key, draft.kind);
    save({ ...state.value, drafts, observations: [row, ...state.value.observations] });
    return row;
  }
  function createAssessment(key: string, draft: Draft, action: AssessmentAction = '提交审核') {
    if (action === '保存草稿') {
      saveDraft(key, draft);
      return;
    }
    const quality = draft.sample === null ? '未评估' : draft.quality;
    const row: Assessment = {
      id: id('assessment'),
      elderId: key,
      at: fromInput(draft.at),
      kind: draft.kind,
      source: draft.source,
      answers: [...draft.answers],
      scores: draft.kind === '完整评估' ? demoScores(draft.answers) : [],
      quality,
      sample: draft.sample,
      features: mockFeatures(draft.sample, quality),
      status: quality === '合格' ? '待审核' : '需补采',
      note: draft.note,
      reviews: [],
    };
    const drafts = withoutDraft(key, draft.kind);
    save({ ...state.value, drafts, assessments: [row, ...state.value.assessments] });
    return row;
  }
  function review(key: string, target: AssessmentStatus, comment: string, features?: string[]): string {
    const found = assessmentById(key);
    if (!canReview.value) return '请切换审核员（演示）。';
    if (!found || found.status === '已归档') return '该评估已归档或不存在。';
    if (target === '已归档' && found.status !== '已审核') return '请先确认审核。';
    if (target === '已审核' && (found.sample === null || found.quality !== '合格'))
      return '该舌象需补采，经核查后再确认。';
    const row = {
      ...found,
      status: target,
      reviews: [...found.reviews, { at: nextTime(), action: target, note: comment }],
      features: found.features.map((feature, index) => {
        const submitted = features?.[index];
        if (!submitted || target !== '已审核') return feature;
        return { ...feature, revised: submitted === feature.value ? undefined : submitted };
      }),
    };
    const newRows =
      target === '已归档'
        ? [
            {
              id: id('obs'),
              elderId: row.elderId,
              at: row.at,
              kind: '体质评估' as const,
              source: '模拟专业审核',
              value: null,
              unit: '',
              note: '评估已归档',
              assessmentId: row.id,
            },
          ]
        : [];
    save({
      ...state.value,
      assessments: state.value.assessments.map((a) => (a.id === key ? row : a)),
      observations: [...newRows, ...state.value.observations],
    });
    return '';
  }
  function editProfile(key: string, patch: Partial<Elder>) {
    const found = elderById(key);
    if (!found) return;
    const fields = Object.keys(patch).filter(
      (field) => patch[field as keyof Elder] !== found[field as keyof Elder],
    );
    if (!fields.length) return;
    const at = nextTime();
    save({
      ...state.value,
      elders: state.value.elders.map((e) => (e.id === key ? { ...e, ...patch, id: key, editedAt: at } : e)),
      profileHistory: [{ elderId: key, at, fields }, ...state.value.profileHistory],
    });
  }
  async function refreshPrediction(key: string, simulateFailure = false) {
    await sleep();
    const elder = elderById(key);
    if (!elder) return;
    const next = predictionFor(
      elder,
      state.value.clock,
      version.value,
      predictions(key).length,
      simulateFailure ? '生成失败' : undefined,
    );
    save({ ...state.value, predictions: [next, ...state.value.predictions] });
    return next;
  }
  function addTask(
    key: string,
    kind: TaskKind,
    window: Pick<RiskWindow, 'start' | 'end'>,
    by: string,
    predictionId?: string,
  ) {
    if (!canAssign.value || !elderById(key)) return { error: '请由主管安排护理任务（演示）。' };
    if (kind === '预测性检查' && !predictions(key).some((p) => p.id === predictionId && p.status === '有效'))
      return { error: '该预测未处于有效状态。' };
    const existing = tasks(key).find(
      (t) => t.kind === kind && t.start === window.start && t.end === window.end,
    );
    if (existing) return { task: existing, existing: true };
    const now = nextTime();
    const task: Task = {
      id: id('task'),
      elderId: key,
      kind,
      subject: kind,
      status: '待认领',
      start: window.start,
      end: window.end,
      by,
      madeAt: now,
      predictionId,
      result: '',
      note: '',
      intervention: false,
    };
    const dismissals = state.value.dismissals?.filter(
      (v) =>
        v.elderId !== key ||
        v.predictionId !== predictionId ||
        v.start !== window.start ||
        v.end !== window.end,
    );
    save({ ...state.value, tasks: [...state.value.tasks, task], dismissals });
    return { task, existing: false };
  }
  function dismissed(key: string, predictionId: string, window: Pick<RiskWindow, 'start' | 'end'>) {
    return (
      state.value.dismissals?.some(
        (row) =>
          row.elderId === key &&
          row.predictionId === predictionId &&
          row.start === window.start &&
          row.end === window.end,
      ) ?? false
    );
  }
  function dismiss(key: string, predictionId: string, window: Pick<RiskWindow, 'start' | 'end'>) {
    if (
      !canAssign.value ||
      !predictions(key).some((p) => p.id === predictionId && p.status === '有效') ||
      dismissed(key, predictionId, window)
    )
      return;
    save({
      ...state.value,
      dismissals: [
        { elderId: key, predictionId, start: window.start, end: window.end, at: nextTime() },
        ...(state.value.dismissals ?? []),
      ],
    });
  }
  function canWork(row: Task, mobile = false) {
    return (
      (!mobile && role.value === '主管') ||
      ((mobile || role.value === '护理员') && row.by === caregiver.value)
    );
  }
  function claim(key: string, mobile = false) {
    const row = state.value.tasks.find((t) => t.id === key);
    if (!row || row.status !== '待认领' || !canWork(row, mobile)) return false;
    save({
      ...state.value,
      tasks: state.value.tasks.map((t) => (t.id === key ? { ...t, status: '处理中' } : t)),
    });
    return true;
  }
  function complete(key: string, result: string, note: string, intervention: boolean, mobile = false) {
    const row = state.value.tasks.find((t) => t.id === key);
    if (!row || row.status !== '处理中' || !canWork(row, mobile)) return false;
    const allowedResults = row.kind === '跌倒核查' ? fallResults : results;
    if (!allowedResults.includes(result)) return false;
    if (result === '未执行' && !note.trim()) return false;
    const at = nextTime();
    const tasks = state.value.tasks.map((t) =>
      t.id === key
        ? {
            ...t,
            status: result === '未执行' ? ('未执行' as const) : ('已完成' as const),
            result,
            note,
            intervention: result !== '未执行' && intervention,
            doneAt: at,
          }
        : t,
    );
    const obs: Observation = {
      id: id('obs'),
      elderId: row.elderId,
      at,
      kind: row.kind === '跌倒核查' ? '症状' : '排泄照护',
      source: row.kind === '跌倒核查' ? '模拟跌倒核查' : '模拟护理反馈',
      value: null,
      unit: '',
      note: result + (note ? ' · ' + note : ''),
      taskId: key,
    };
    const log =
      result === '实际确认尿湿'
        ? [
            {
              id: id('evt'),
              elderId: row.elderId,
              at,
              kind: '人工确认尿湿' as const,
              source: '模拟护理反馈',
              taskId: key,
            },
          ]
        : [];
    save({
      ...state.value,
      tasks,
      observations: [obs, ...state.value.observations],
      events: [...log, ...state.value.events],
    });
    return true;
  }
  function handover(input: string) {
    if (input.trim())
      save({ ...state.value, handovers: [{ at: nextTime(), text: input.trim() }, ...state.value.handovers] });
  }
  function reset() {
    const next = createFixtures();
    role.value = '主管';
    caregiver.value = caregivers[0];
    selected.value = next.elders[0].id;
    version.value = '模拟 v0.1';
    threshold.value = 60;
    save(next);
  }
  function saveWardIncidents(wardIncidents: WardIncident[]) {
    save({ ...state.value, wardIncidents });
  }
  function saveWardHandover(wardHandover: WardHandover) {
    save({ ...state.value, wardHandover });
  }
  return {
    state,
    role,
    caregiver,
    selected,
    version,
    threshold,
    storageError,
    canAssign,
    canReview,
    elderById,
    assessmentById,
    allAssessments,
    effectiveAssessment,
    observations,
    tasks,
    openTasks,
    predictions,
    latest,
    events,
    confirmed,
    latestDraft,
    savedDraft,
    saveDraft,
    dropDraft,
    addObservation,
    createAssessment,
    review,
    editProfile,
    refreshPrediction,
    addTask,
    dismissed,
    dismiss,
    canWork,
    claim,
    complete,
    handover,
    reset,
    saveWardIncidents,
    saveWardHandover,
  };
});
