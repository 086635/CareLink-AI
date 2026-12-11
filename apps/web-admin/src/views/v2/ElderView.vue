<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>
          {{ detail ? elder.area + ' · ' + elder.bed + ' 床 · 护理 L' + elder.level : '机构长者 · 演示数据' }}
        </p>
        <h1>{{ detail ? elder.name + '的健康档案' : '老人档案' }}</h1>
      </div>
      <div v-if="detail" class="cv-actions">
        <RouterLink class="cv-link" :to="demoTo('elders', undefined, undefined, query)">返回列表</RouterLink
        ><RouterLink class="cv-button" :to="demoTo('capture', elder.id, undefined, { kind: '日常记录' })"
          >新增健康记录</RouterLink
        ><RouterLink class="cv-button cv-primary" :to="demoTo('capture', elder.id)">发起评估</RouterLink>
      </div>
    </header>
    <section v-if="!detail" class="elder-directory" aria-label="在护长者名册">
      <div class="elder-directory-head">
        <div class="elder-search">
          <span class="elder-search-icon" aria-hidden="true"></span>
          <input
            ref="searchField"
            v-model="search"
            type="search"
            aria-label="搜索姓名、床位或编号"
            placeholder="搜索姓名、床位或编号"
            @keydown.esc.prevent="clearSearch"
          />
          <button v-if="search" type="button" aria-label="清除搜索" @click="clearSearch">×</button>
        </div>
        <details class="elder-filters">
          <summary>
            筛选与排序 <span v-if="activeFilters" class="elder-filter-count">{{ activeFilters }}</span>
          </summary>
          <div class="elder-filter-fields">
            <label
              >档案状态
              <select v-model="filter" aria-label="档案筛选">
                <option v-for="option in filterOptions" :key="option">{{ option }}</option>
              </select>
            </label>
            <label
              >护理等级
              <select v-model="level" aria-label="护理等级">
                <option :value="0">所有等级</option>
                <option v-for="n in 3" :key="n" :value="n">护理 L{{ n }}</option>
              </select>
            </label>
            <label
              >排序
              <select v-model="sort" aria-label="排序">
                <option v-for="option in sortOptions" :key="option">{{ option }}</option>
              </select>
            </label>
          </div>
        </details>
      </div>
      <div class="elder-directory-tools">
        <div class="elder-areas" role="group" aria-label="选择区域">
          <button
            v-for="zone in areas"
            :key="zone"
            type="button"
            :aria-pressed="area === zone"
            @click="area = zone"
          >
            {{ zone }}
          </button>
        </div>
        <div class="elder-results">
          <span role="status">{{ people.length }} 位长者</span>
          <button v-if="Object.keys(query).length" type="button" class="cv-link" @click="clearFilters">
            清除筛选
          </button>
        </div>
      </div>
      <table v-if="people.length" role="table" class="elder-table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col">长者与床位</th>
            <th scope="col">护理等级</th>
            <th scope="col">设备 / 覆盖率</th>
            <th scope="col">有效评估</th>
            <th scope="col">近 7 日确认尿湿</th>
            <th scope="col">预测 / 待办</th>
            <th scope="col">操作</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr v-for="row in people" :key="row.id" role="row">
            <td role="cell" class="elder-person">
              <div>
                <span class="elder-avatar" aria-hidden="true">{{ row.name.slice(0, 1) }}</span>
                <div>
                  <RouterLink class="elder-name" :to="demoTo('health', row.id, undefined, query)">{{
                    row.name
                  }}</RouterLink>
                  <small>{{ row.area }} {{ row.bed }} 床 · {{ row.age }} 岁 · {{ row.id }}</small>
                </div>
              </div>
            </td>
            <td role="cell">
              <span class="elder-mobile-label" aria-hidden="true">护理等级</span
              ><span class="elder-level">L{{ row.level }}</span>
            </td>
            <td role="cell">
              <span class="elder-mobile-label" aria-hidden="true">设备 / 覆盖率</span
              ><span class="elder-device" :class="{ 'elder-device-off': row.device === '离线' }"
                ><i aria-hidden="true"></i>{{ row.device }}</span
              ><small>{{ row.coverage }}%</small>
            </td>
            <td role="cell">
              <span class="elder-mobile-label" aria-hidden="true">有效评估</span>{{ assessmentLabel(row) }}
            </td>
            <td role="cell">
              <span class="elder-mobile-label" aria-hidden="true">近 7 日确认尿湿</span
              >{{ app.confirmed(row.id, 7).length }} 次
            </td>
            <td role="cell">
              <span class="elder-mobile-label" aria-hidden="true">预测 / 待办</span
              >{{ app.latest(row.id)?.status ?? '暂无预测'
              }}<small>{{ app.openTasks(row.id).length }} 项待办</small>
            </td>
            <td role="cell" class="elder-row-actions">
              <RouterLink :to="demoTo('capture', row.id)" :aria-label="'为' + row.name + '采集'"
                >采集</RouterLink
              >
              <RouterLink :to="demoTo('prediction', row.id)" :aria-label="'查看' + row.name + '的预测'"
                >预测</RouterLink
              >
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="elder-empty">
        <strong>没有找到匹配的长者</strong>
        <p>试试缩短关键词，或清除筛选后重新查找。</p>
        <button type="button" class="cv-button" @click="clearFilters">查看全部长者</button>
      </div>
    </section>
    <template v-else>
      <div class="cv-tabs" aria-label="个人健康中心">
        <RouterLink
          v-for="t in tabs"
          :key="t.key"
          :to="demoTo('health', elder.id, undefined, { ...query, tab: t.key })"
          :aria-current="active === t.key ? 'page' : undefined"
          >{{ t.label }}</RouterLink
        >
      </div>
      <template v-if="active === 'overview'">
        <div class="cv-columns">
          <section class="cv-panel cv-stack">
            <div class="cv-between">
              <h2>基础与功能档案</h2>
              <button class="cv-link" @click="openEditor">编辑档案</button>
            </div>
            <div class="cv-data">
              <div v-for="p in profileDisplay" :key="p.name">
                <small>{{ p.name }}</small><br /><b>{{ p.value ?? '待记录' }}</b>
              </div>
            </div>
            <p class="cv-subtitle">
              当前设备 {{ elder.device }} · {{ elder.status }} ·
              {{ elder.editedAt ? '更新 ' + dateTime(elder.editedAt) : '内置样本' }}
            </p>
            <details class="cv-disclosure">
              <summary>修改记录</summary>
              <ul class="cv-list">
                <li v-for="item in profileHistory" :key="item.at">
                  {{ dateTime(item.at) }} · {{ item.fields.map((key) => fieldNames[key] || key).join('、') }}
                </li>
              </ul>
              <p v-if="!profileHistory.length">暂无修改。</p>
            </details>
          </section>
          <section class="cv-panel cv-stack">
            <h2>近一周健康小结</h2>
            <div class="cv-data">
              <div>
                <small>确认尿湿</small><strong>{{ app.confirmed(elder.id, 7).length }} 次</strong>
              </div>
              <div>
                <small>覆盖率</small><strong>{{ elder.coverage }}%</strong>
              </div>
              <div>
                <small>待照护</small><strong>{{ app.openTasks(elder.id).length }} 项</strong>
              </div>
            </div>
            <p>
              {{ effective ? '已归档体质评估 ' + day(effective.at) : '暂无有效评估' }} · 预测{{
                app.latest(elder.id)?.status
              }}
            </p>
            <RouterLink class="cv-link" :to="demoTo('insights', elder.id, undefined, { tab: 'report' })"
              >阅读带依据的健康报告 →</RouterLink
            >
          </section>
        </div>
        <section class="cv-panel cv-stack">
          <div class="cv-between">
            <h2>个人健康时间轴</h2>
            <select v-model="recordFilter" aria-label="记录类型">
              <option>全部记录</option>
              <option v-for="kind in recordKinds" :key="kind">{{ kind }}</option>
            </select>
          </div>
          <TimelineList :items="timeline" detail />
        </section>
      </template>
      <template v-else-if="active === 'constitution'">
        <div class="cv-columns">
          <section class="cv-panel cv-stack">
            <div class="cv-between">
              <h2>最近有效评估</h2>
              <span class="cv-tag">九种体质独立模拟评分</span>
            </div>
            <template v-if="effective"
              ><p>
                主要倾向 {{ tendencies(effective)[0] }} · 兼夹线索 {{ tendencies(effective)[1] }} ·
                {{ day(effective.at) }} · 演示量表 v1
              </p>
              <ScorePanel :scores="effective.scores"
            /></template>
            <p v-else>暂无已审核归档的有效评估。</p>
          </section>
          <section class="cv-panel cv-stack">
            <h2>舌象记录与评估历史</h2>
            <TongueSample v-if="effective?.sample != null" :sample="effective.sample" />
            <ul class="cv-list">
              <li v-for="item in assessments" :key="item.id">
                <div>
                  <b>{{ item.kind }}</b>
                  <p class="cv-subtitle">{{ dateTime(item.at) }} · {{ item.status }}</p>
                </div>
                <RouterLink class="cv-link" :to="demoTo('assessment', elder.id, item.id)">查看 →</RouterLink>
              </li>
            </ul>
            <p v-if="!assessments.length" class="cv-subtitle">暂无评估。</p>
          </section>
        </div>
        <section v-if="assessments.length >= 2" class="cv-panel cv-stack">
          <h2>两次舌象对比</h2>
          <div class="cv-columns cv-equal">
            <div v-for="i in [0, 1]" :key="i" class="cv-stack">
              <select v-model="compareIds[i]" :aria-label="'对比节点 ' + (i + 1)">
                <option v-for="a in assessments" :key="a.id" :value="a.id">{{ dateTime(a.at) }}</option>
              </select>
              <template v-if="compare(i)"
                ><TongueSample v-if="compare(i)?.sample != null" :sample="compare(i)!.sample!" />
                <p class="cv-subtitle">
                  {{ compare(i)?.quality }} · {{ compare(i)?.status }} · {{ compare(i)?.source }}
                </p>
                <p>
                  {{
                    compare(i)
                      ?.features.map((f) => f.name + ' ' + (f.revised || f.value))
                      .join(' · ')
                  }}
                </p></template
              >
            </div>
          </div>
          <p v-if="compare(0)?.quality !== '合格' || compare(1)?.quality !== '合格'" class="cv-alert">
            有节点缺少合格舌象，请结合采集信息复核。
          </p>
        </section>
      </template>
      <template v-else-if="active === 'incontinence' || active === 'trends'">
        <section class="cv-panel cv-stack">
          <div class="cv-between">
            <h2>{{ active === 'incontinence' ? '失禁专项' : '健康趋势' }}</h2>
            <div class="cv-filters">
              <select v-model.number="days" aria-label="统计范围">
                <option v-for="n in [7, 14, 30, 56]" :key="n" :value="n">近 {{ n }} 天</option></select
              ><RouterLink class="cv-link" :to="demoTo('prediction', elder.id)">个人风险预测 →</RouterLink>
            </div>
          </div>
          <div class="cv-data">
            <div>
              <small>确认尿湿</small><strong>{{ counts.length }} 次</strong>
            </div>
            <div>
              <small>日均</small><strong>{{ (counts.length / days).toFixed(1) }}</strong>
            </div>
            <div>
              <small>夜间确认</small><strong>{{ nightCount }} 次</strong>
            </div>
            <div>
              <small>有效监测覆盖</small><strong>{{ elder.coverage }}%</strong>
            </div>
            <div>
              <small>估计监测时长</small
              ><strong>{{ ((days * 24 * elder.coverage) / 100).toFixed(0) }} 小时</strong>
            </div>
            <div>
              <small>更换平均间隔</small><strong>{{ changeInterval }}</strong>
            </div>
          </div>
          <p v-if="elder.device === '离线'" class="cv-alert">设备离线。空白时段为缺测。</p>
          <template v-if="active === 'incontinence'"
            ><h3>时段分布 · 人工确认尿湿</h3>
            <TrendChart :values="hourly" :labels="hourLabels" kind="bar" unit=" 次" />
            <h3>事件来源</h3>
            <select v-model="eventFilter" aria-label="事件类型">
              <option>全部事件</option>
              <option v-for="key in eventKinds" :key="key">{{ key }}</option>
            </select>
            <ul class="cv-list">
              <li v-for="e in visibleEvents" :key="e.id">
                <span>{{ e.kind }} · {{ e.source }}</span
                ><time>{{ dateTime(e.at) }}</time>
              </li>
            </ul>
            <p class="cv-subtitle" v-if="!visibleEvents.length">暂无该类记录。</p></template
          >
          <template v-else>
            <div class="cv-filters">
              <select v-model="trend" aria-label="趋势指标">
                <option>确认尿湿</option>
                <option>体质观察节点</option>
                <option>饮水</option>
                <option>睡眠</option>
                <option>活动</option>
                <option>用药</option></select
              ><button class="cv-button" @click="baseline = !baseline">
                {{ baseline ? '收起两期对照' : '对比个人基线' }}</button
              ><button class="cv-button" @click="plan = true" :disabled="!app.canAssign">安排健康复评</button>
            </div>
            <TrendChart
              v-if="trendRows.length"
              :values="trendRows.map((x) => x.value)"
              :labels="trendLabels"
              :point-labels="trendRows.map((x) => x.label)"
              :kind="trend === '确认尿湿' ? 'bar' : 'line'"
            />
            <p v-else class="cv-subtitle">此范围暂无相应记录。</p>
            <p v-if="baseline" class="cv-proof">
              近 {{ days }} 天确认 {{ counts.length }} 次，前一同长区间确认 {{ priorCount }} 次。监测覆盖
              {{ elder.coverage }}%，以确认事件为统计口径。
            </p>
            <RouterLink class="cv-link" :to="demoTo('insights', elder.id, undefined, { tab: 'report' })"
              >阶段性健康报告 →</RouterLink
            >
          </template>
        </section>
      </template>
      <section v-else class="cv-panel cv-stack">
        <div class="cv-between">
          <h2>照护记录</h2>
          <select v-model="taskFilter" aria-label="任务来源">
            <option>全部任务</option>
            <option v-for="kind in taskKinds" :key="kind">{{ kind }}</option>
          </select>
        </div>
        <ul class="cv-list">
          <li v-for="t in careTasks" :key="t.id">
            <div>
              <b>{{ t.subject }}</b>
              <p class="cv-subtitle">{{ dateTime(t.start) }} · {{ t.status }} · {{ t.result || t.by }}</p>
            </div>
            <RouterLink class="cv-link" :to="demoTo('tasks', elder.id, t.id)">查看任务 →</RouterLink>
          </li>
        </ul>
        <p v-if="!careTasks.length" class="cv-subtitle">暂无记录。</p>
      </section>
    </template>
    <dialog ref="editor" class="cv-profile-dialog" @cancel="closeEditor">
      <form class="cv-form" @submit.prevent="saveProfile">
        <div class="cv-between">
          <h2>编辑基础档案（演示）</h2>
          <button type="button" class="cv-link" @click="closeEditor">关闭</button>
        </div>
        <div class="cv-columns cv-equal">
          <label class="cv-field" v-for="key in ['height', 'weight', 'level'] as const" :key="key"
            ><span>{{ fieldNames[key] }}</span
            ><input
              v-model.number="draft[key]"
              type="number"
              :min="key === 'level' ? 1 : 0"
              :max="key === 'level' ? 3 : 300"
              :required="key === 'level'"
          /></label>
          <label class="cv-field" v-for="key in profileOptions" :key="key.field"
            ><span>{{ fieldNames[key.field] }}</span
            ><select v-model="draft[key.field]">
              <option v-for="option in key.options" :key="option" :value="option">
                {{ option || '待记录' }}
              </option>
            </select></label
          >
          <label
            class="cv-field"
            v-for="key in ['conditions', 'allergies', 'medications'] as const"
            :key="key"
            ><span>{{ fieldNames[key] }}</span
            ><input v-model.trim="draft[key]" maxlength="80" placeholder="留空表示待记录"
          /></label>
        </div>
        <p class="cv-subtitle">请使用虚构素材。自由文本仅保留在当前会话。</p>
        <button type="submit" class="cv-button cv-primary">保存档案</button>
      </form>
    </dialog>
    <AssignDialog
      v-if="plan"
      :elder="elder"
      :window="{ start: offset(app.state.clock, 60), end: offset(app.state.clock, 120) }"
      kind="健康复评"
      basis="按个人健康趋势发起的模拟复评安排。"
      @close="plan = false"
      @done="plan = false"
    />
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { dateTime, day, offset, time, SCALE } from './fixtures';
import { demoTo } from './nav';
import { eventKinds, recordKinds, taskKinds, useV2 } from './service';
import type { Assessment, Elder, EventKind, Observation } from './types';
import TimelineList from './TimelineList.vue';
import TrendChart from './TrendChart.vue';
import ScorePanel from './ScorePanel.vue';
import TongueSample from './TongueSample.vue';
import AssignDialog from './AssignDialog.vue';
const props = defineProps<{ elder: Elder; detail: boolean }>();
const app = useV2(),
  route = useRoute(),
  router = useRouter();
const tabs = [
  { key: 'overview', label: '健康概览' },
  { key: 'constitution', label: '体质与舌象' },
  { key: 'incontinence', label: '失禁专项' },
  { key: 'trends', label: '健康趋势' },
  { key: 'care', label: '照护记录' },
];
const active = computed(() =>
  tabs.some((t) => t.key === route.query.tab) ? String(route.query.tab) : 'overview',
);
const filterOptions = ['全部状态', '今日评估', '待审核', '待复评', '待建档', '数据不足', '已过期'];
const sortOptions = ['床位排序', '尿湿频次降序', '待办数量降序'];
const areas = ['全部区域', 'A 区', 'B 区'];
const search = ref(''),
  area = ref('全部区域'),
  filter = ref('全部状态'),
  level = ref(0),
  sort = ref('床位排序');
const activeFilters = computed(
  () =>
    Number(filter.value !== filterOptions[0]) +
    Number(level.value !== 0) +
    Number(sort.value !== sortOptions[0]),
);
const searchField = ref<HTMLInputElement>();
function clearSearch() {
  search.value = '';
  searchField.value?.focus();
}
function clearFilters() {
  search.value = '';
  area.value = areas[0];
  filter.value = filterOptions[0];
  level.value = 0;
  sort.value = sortOptions[0];
}
function assessmentLabel(row: Elder) {
  if (row.status === '待建档') return '待建档';
  const assessment = app.effectiveAssessment(row.id);
  return assessment ? day(assessment.at) : '暂无评估';
}
const query = computed(() => {
  const filters: Record<string, string> = {};
  if (search.value) filters.q = search.value;
  if (area.value !== '全部区域') filters.area = area.value;
  if (filter.value !== '全部状态') filters.filter = filter.value;
  if (level.value) filters.level = String(level.value);
  if (sort.value !== '床位排序') filters.sort = sort.value;
  return filters;
});
watch(
  () => route.query,
  (params) => {
    search.value = typeof params.q === 'string' ? params.q : '';
    area.value = params.area === 'A 区' || params.area === 'B 区' ? params.area : '全部区域';
    filter.value = filterOptions.find((option) => option === params.filter) ?? filterOptions[0];
    level.value = ['1', '2', '3'].includes(String(params.level)) ? Number(params.level) : 0;
    sort.value = sortOptions.find((option) => option === params.sort) ?? sortOptions[0];
  },
  { immediate: true },
);
watch(query, (filters) => {
  if (props.detail || route.params.section !== 'elders') return;
  if (
    Object.keys(route.query).length === Object.keys(filters).length &&
    Object.entries(filters).every(([key, value]) => route.query[key] === value)
  )
    return;
  void router.replace(demoTo('elders', undefined, undefined, filters));
});
const people = computed(() =>
  app.state.elders
    .filter((e) => {
      if (
        search.value &&
        ![e.name, e.id, e.bed].some((v) => v.toLowerCase().includes(search.value.trim().toLowerCase()))
      )
        return false;
      if ((area.value !== '全部区域' && e.area !== area.value) || (level.value && level.value !== e.level))
        return false;
      if (filter.value === '待审核')
        return app.allAssessments(e.id).some((a) => ['待审核', '需补采'].includes(a.status));
      if (filter.value === '今日评估')
        return app.allAssessments(e.id).some((a) => day(a.at) === day(app.state.clock));
      if (filter.value === '待复评')
        return !app.effectiveAssessment(e.id) || app.openTasks(e.id).some((t) => t.kind === '健康复评');
      if (filter.value === '待建档') return e.status === '待建档';
      if (['数据不足', '已过期'].includes(filter.value)) return app.latest(e.id)?.status === filter.value;
      return true;
    })
    .sort((a, b) =>
      sort.value === '尿湿频次降序'
        ? app.confirmed(b.id, 7).length - app.confirmed(a.id, 7).length
        : sort.value === '待办数量降序'
          ? app.openTasks(b.id).length - app.openTasks(a.id).length
          : a.bed.localeCompare(b.bed),
    ),
);
const effective = computed(() => app.effectiveAssessment(props.elder.id)),
  assessments = computed(() => app.allAssessments(props.elder.id));
const compareIds = ref(['', '']);
watch(
  assessments,
  (items) => {
    if (!compareIds.value[0]) compareIds.value = [items[0]?.id || '', items[1]?.id || ''];
  },
  { immediate: true },
);
const compare = (i: number) => assessments.value.find((a) => a.id === compareIds.value[i]);
function tendencies(a: Assessment) {
  return a.scores
    .map((value, i) => ({ value, name: SCALE[i] }))
    .sort((x, y) => y.value - x.value)
    .map((x) => x.name);
}
const recordFilter = ref('全部记录'),
  days = ref(7),
  eventFilter = ref('全部事件'),
  taskFilter = ref('全部任务'),
  trend = ref('确认尿湿'),
  baseline = ref(false),
  plan = ref(false);
const counts = computed(() => app.confirmed(props.elder.id, days.value));
const nightCount = computed(
  () =>
    counts.value.filter((e) => Number(time(e.at).slice(0, 2)) >= 21 || Number(time(e.at).slice(0, 2)) < 6)
      .length,
);
const priorCount = computed(() => app.confirmed(props.elder.id, days.value * 2).length - counts.value.length);
const hourly = computed(() =>
  Array.from(
    { length: 8 },
    (_, i) => counts.value.filter((e) => Math.floor(Number(time(e.at).slice(0, 2)) / 3) === i).length,
  ),
);
const hourLabels = ['00', '03', '06', '09', '12', '15', '18', '21'];
const changeInterval = computed(() => {
  const changes = app.events(props.elder.id, days.value, '更换纸尿裤');
  return changes.length < 2
    ? '暂无'
    : (
        (Date.parse(changes[0].at) - Date.parse(changes[changes.length - 1].at)) /
        (changes.length - 1) /
        3600_000
      ).toFixed(1) + ' 小时';
});
const visibleEvents = computed(() =>
  app.events(
    props.elder.id,
    days.value,
    eventFilter.value === '全部事件' ? undefined : (eventFilter.value as EventKind),
  ),
);
const displayEvents: EventKind[] = ['人工确认尿湿', '辅助如厕', '更换纸尿裤', '设备离线'];
const timeline = computed(() => {
  const observations = app.observations(props.elder.id);
  const completed = new Set(observations.map((row) => row.taskId).filter(Boolean));
  const e: Observation[] = app
    .events(props.elder.id, 56)
    .filter((row) => displayEvents.includes(row.kind) && !completed.has(row.taskId))
    .map((r) => ({
      id: r.id,
      elderId: r.elderId,
      at: r.at,
      kind: r.kind === '辅助如厕' ? '如厕' : '排泄照护',
      source: r.source,
      value: null,
      unit: '',
      note: r.kind,
    }));
  return [...observations, ...e]
    .filter((x) => recordFilter.value === '全部记录' || x.kind === recordFilter.value)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 35);
});
const trendRows = computed(() => {
  const start = offset(app.state.clock, -days.value * 1440);
  if (trend.value === '确认尿湿') {
    const grouped = new Map<string, number>();
    for (const row of counts.value) grouped.set(day(row.at), (grouped.get(day(row.at)) || 0) + 1);
    return [...grouped.entries()].sort().map(([label, value]) => ({ label, value }));
  }
  if (trend.value === '体质观察节点')
    return assessments.value
      .filter((a) => a.at >= start && a.status === '已归档' && a.scores.length)
      .reverse()
      .map((a) => ({ label: day(a.at), value: Math.max(...a.scores) }));
  return app
    .observations(props.elder.id)
    .filter((o) => o.kind === trend.value && o.at >= start)
    .reverse()
    .map((o) => ({ label: day(o.at), value: o.value ?? 1 }));
});
const trendLabels = computed(() =>
  trendRows.value
    .filter((_, i, a) => i === 0 || i === a.length - 1 || i === Math.floor(a.length / 2))
    .map((x) => x.label.slice(5)),
);
const careTasks = computed(() =>
  app.tasks(props.elder.id).filter((t) => taskFilter.value === '全部任务' || t.kind === taskFilter.value),
);
const fieldNames: Record<string, string> = {
  sex: '性别',
  age: '年龄',
  height: '身高 cm',
  weight: '体重 kg',
  level: '护理等级',
  functionLevel: '行动',
  cognitive: '认知',
  independence: '自理',
  conditions: '既往疾病',
  allergies: '过敏',
  medications: '用药',
  incontinence: '失禁类型',
};
const profileOptions = [
  { field: 'functionLevel', options: ['', '可自主行动', '需辅助行动', '卧床'] },
  { field: 'cognitive', options: ['', '待评估', '已评估'] },
  { field: 'independence', options: ['', '基本自理', '部分协助', '完全协助'] },
  { field: 'incontinence', options: ['', '已人工确认', '待专业评估'] },
] as const;
const profileDisplay = computed(() =>
  Object.entries(fieldNames).map(([key, name]) => ({ name, value: props.elder[key as keyof Elder] || null })),
);
const profileHistory = computed(() => app.state.profileHistory.filter((r) => r.elderId === props.elder.id));
const editor = ref<HTMLDialogElement>(),
  draft = ref<Partial<Elder>>({});
function openEditor() {
  const {
    height,
    weight,
    level,
    functionLevel,
    cognitive,
    independence,
    incontinence,
    conditions,
    allergies,
    medications,
  } = props.elder;
  draft.value = {
    height,
    weight,
    level,
    functionLevel,
    cognitive,
    independence,
    incontinence,
    conditions,
    allergies,
    medications,
  };
  editor.value?.showModal();
}
function closeEditor() {
  editor.value?.close();
}
function saveProfile() {
  const data = { ...draft.value };
  for (const key of ['height', 'weight'] as const)
    if (data[key] == null || String(data[key]) === '') data[key] = null;
  app.editProfile(props.elder.id, data);
  closeEditor();
}
</script>
<style scoped>
.elder-directory {
  background: #fffef8;
  border: 1px solid #d3ded2;
  border-radius: 12px;
  overflow: clip;
}
.elder-directory-head {
  padding: 18px 22px;
  background: #24463a;
  color: #f2f7ee;
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto;
  align-items: start;
  gap: 12px;
}
.elder-search {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 46px;
  padding: 3px 12px;
  background: #f6f8ef;
  color: #294d3e;
  border-radius: 7px;
}
.elder-search:focus-within {
  outline: 2px solid #b4d6ba;
  outline-offset: 3px;
}
.elder-search-icon {
  position: relative;
  flex: 0 0 13px;
  height: 13px;
  border: 2px solid #557264;
  border-radius: 50%;
  margin-right: 5px;
}
.elder-search-icon::after {
  content: '';
  position: absolute;
  width: 6px;
  height: 2px;
  background: #557264;
  transform: rotate(45deg);
  right: -5px;
  bottom: -3px;
}
.elder-search input {
  min-width: 0;
  width: 100%;
  flex: 1;
  padding: 7px 2px;
  border: 0;
  color: inherit;
  background: transparent;
}
.elder-search input:focus {
  outline: none;
}
.elder-search input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}
.elder-search button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 22px;
  width: 34px;
  min-height: 32px;
}
.elder-filters {
  align-self: start;
  min-width: 152px;
}
.elder-filters summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 46px;
  padding: 7px 12px;
  border-radius: 7px;
  border: 1px solid #7a9684;
}
.elder-filters summary::-webkit-details-marker {
  display: none;
}
.elder-filters summary::after {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  margin: -3px 2px 0 auto;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(45deg);
}
.elder-filters[open] summary::after {
  transform: translateY(3px) rotate(225deg);
}
.elder-filters[open] {
  display: contents;
}
.elder-filter-count {
  background: #dceada;
  border-radius: 4px;
  padding: 0 5px;
  color: #173c2e;
  font-size: 12px;
}
.elder-filter-fields {
  grid-column: 1/-1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px;
  padding: 1px 0 3px;
}
.elder-filter-fields label {
  display: grid;
  gap: 5px;
  font-size: 13px;
}
.elder-filter-fields select {
  width: 100%;
  min-height: 42px;
  padding: 7px 30px 7px 10px;
  border: 1px solid #ccdacd;
  border-radius: 6px;
  background-color: #f6f8ef;
  color: #254637;
}
.elder-directory-tools {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
  padding: 13px 22px;
  border-bottom: 1px solid #d9e3d7;
}
.elder-areas,
.elder-results {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.elder-areas button {
  border: 0;
  border-radius: 5px;
  min-height: 37px;
  padding: 6px 11px;
  color: #3d5c4f;
  background: transparent;
  cursor: pointer;
}
.elder-areas button[aria-pressed='true'] {
  background: #e1ebde;
  color: #254c3a;
  font-weight: 720;
}
.elder-areas button:hover {
  background: #edf2e9;
}
.elder-results {
  color: #547062;
  font-size: 13px;
  gap: 12px;
}
.elder-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-variant-numeric: tabular-nums;
}
.elder-table th {
  padding: 10px;
  color: #4b6958;
  background: #f1f5ec;
  font-size: 12px;
  font-weight: 680;
}
.elder-table td {
  padding: 14px 10px;
  border-top: 1px solid #e0e8dd;
  font-size: 14px;
}
.elder-table :is(th, td):first-child {
  padding-left: 22px;
}
.elder-table :is(th, td):last-child {
  padding-right: 22px;
}
.elder-table tr:focus-within,
.elder-table tbody tr:hover {
  background: #f5f8ef;
}
.elder-person > div {
  display: flex;
  align-items: center;
  gap: 10px;
}
.elder-avatar {
  display: grid;
  place-items: center;
  flex: 0 0 38px;
  height: 38px;
  color: #2d5d48;
  background: #e7efe2;
  border: 1px solid #d7e4d3;
  border-radius: 50%;
  font-weight: 720;
}
.elder-table .elder-name {
  font-size: 16px;
  font-weight: 750;
  color: #214c38;
  text-decoration: underline transparent;
  text-underline-offset: 3px;
}
.elder-table .elder-name:hover {
  text-decoration-color: currentColor;
}
.elder-table small {
  display: block;
  font-size: 12px;
  line-height: 1.5;
  color: #526b60;
}
.elder-level {
  font-size: 13px;
  font-weight: 700;
}
.elder-device {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-weight: 650;
}
.elder-device i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #508369;
}
.elder-device-off {
  color: #8a5840;
}
.elder-device-off i {
  background: #a4725a;
}
.elder-row-actions {
  white-space: nowrap;
}
.elder-row-actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 4px 7px;
  color: #2c5a47;
  border-radius: 4px;
}
.elder-row-actions a + a {
  margin-left: 2px;
}
.elder-row-actions a:hover {
  background: #e7efe5;
}
.elder-mobile-label {
  display: none;
}
.elder-empty {
  display: grid;
  justify-items: start;
  gap: 8px;
  padding: 28px 22px;
  color: #436454;
}
@media (max-width: 1080px) {
  .elder-table {
    display: block;
  }
  .elder-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .elder-table tbody {
    display: grid;
  }
  .elder-table tr {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px 14px;
    padding: 13px 18px;
    border-bottom: 1px solid #e0e8dd;
  }
  .elder-table tr:last-child {
    border-bottom: 0;
  }
  .elder-table td {
    border: 0;
  }
  .elder-table td:nth-child(n) {
    padding: 0;
  }
  .elder-person {
    grid-column: 1/-1;
  }
  .elder-mobile-label {
    display: block;
    font-size: 11px;
    color: #587466;
  }
  .elder-row-actions {
    display: flex;
    gap: 5px;
    align-self: end;
    flex-wrap: wrap;
  }
  .elder-row-actions a {
    min-height: 42px;
    padding-inline: 10px;
    background: #eef4eb;
  }
}
@media (max-width: 530px) {
  .elder-directory-head {
    grid-template-columns: 1fr;
    padding: 13px;
  }
  .elder-directory-tools {
    padding: 9px 13px;
  }
  .elder-filter-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .elder-table tr {
    padding-inline: 13px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .elder-table .elder-row-actions {
    grid-column: 1/-1;
  }
}
.cv-profile-dialog {
  width: min(95%, 680px);
  max-height: 87dvh;
  overflow: auto;
  padding: 23px;
  border: 1px solid var(--cv-line);
  border-radius: 15px;
  background: var(--cv-panel);
  color: var(--cv-ink);
}
.cv-profile-dialog::backdrop {
  background: #132a2269;
}
</style>
