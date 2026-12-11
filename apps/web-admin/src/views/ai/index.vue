<template>
  <div class="page-stack">
    <PageHeading title="智能照护" description="查看护理规律，生成可追溯的辅助照护报告。" />
    <el-card shadow="never">
      <template #header>
        <div class="panel-header">
          <span>个体化照护分析</span>
          <div class="analysis-controls">
            <el-select v-model="elderId" filterable placeholder="选择老人" style="width: 220px" @change="clearResults">
              <el-option v-for="e in elders" :key="e.id" :label="`${e.name}（${e.bedLabel ?? '未分床'}）`" :value="e.id" />
            </el-select>
            <el-select v-model="days" style="width: 120px">
              <el-option label="近 7 天" :value="7" />
              <el-option label="近 14 天" :value="14" />
              <el-option label="近 30 天" :value="30" />
            </el-select>
            <el-button type="primary" :loading="analyzing" :disabled="!elderId" @click="loadPatterns">分析</el-button>
            <el-button :loading="reportLoading" :disabled="!elderId" @click="generateReport">生成 AI 照护报告</el-button>
          </div>
        </div>
      </template>

      <el-alert
        v-if="patterns?.insufficient"
        type="warning"
        :title="`数据不足，不生成规律结论：${patterns.insufficientReason}`"
        :closable="false"
        style="margin-bottom: 16px"
      />

      <template v-if="patterns && !patterns.insufficient">
        <el-row :gutter="12">
          <el-col :xs="12" :sm="6" class="analysis-metric">
            <el-statistic title="有效尿湿事件" :value="patterns.confirmedEventCount" />
          </el-col>
          <el-col :xs="12" :sm="6" class="analysis-metric">
            <el-statistic title="日均更换次数" :value="patterns.changeFrequency.dailyAvg ?? 0" />
          </el-col>
          <el-col :xs="12" :sm="6" class="analysis-metric">
            <el-statistic title="平均更换间隔(小时)" :value="patterns.changeFrequency.intervalAvgHours ?? 0" />
          </el-col>
          <el-col :xs="12" :sm="6" class="analysis-metric">
            <el-statistic title="监测缺失时段" :value="patterns.offlineSpans.length" />
          </el-col>
        </el-row>

        <ElderPatternChart :points="patterns.hourlyDistribution" />

        <el-alert
          v-for="hint in patterns.anomalyHints"
          :key="hint.description"
          type="warning"
          :title="hint.description"
          :closable="false"
          style="margin-top: 8px"
        />

        <el-card shadow="never" style="margin-top: 16px" v-if="patterns.suggestions.length > 0">
          <template #header>照护时段 · 辅助建议</template>
          <div v-for="s in patterns.suggestions" :key="s.timeSlot" style="margin-bottom: 8px">
            <el-tag type="info">{{ s.timeSlot }} 时段</el-tag>
            <span style="margin-left: 8px">{{ s.basis }}</span>
          </div>
        </el-card>
      </template>
    </el-card>

    <el-card v-if="report" shadow="never">
      <template #header>
        <div class="panel-header">
          <span>AI 照护报告</span>
          <el-tag type="warning" size="small">AI 生成 · 数据范围：{{ report.dataRange.description }}</el-tag>
        </div>
      </template>
      <p>{{ report.content.summary }}</p>
      <ul>
        <li v-for="item in report.content.items" :key="item">{{ item }}</li>
      </ul>
      <el-alert
        v-for="c in report.content.caveats"
        :key="c"
        type="info"
        :title="c"
        :closable="false"
      />
      <el-alert
        v-if="report.degradedFlag"
        type="warning"
        title="本报告由确定性统计模板降级生成（LLM 输出未通过校验或服务不可用）"
        :closable="false"
        style="margin-top: 8px"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import PageHeading from '@/components/PageHeading.vue';
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import ElderPatternChart from './ElderPatternChart.vue';
import type { AiReportDto, ElderPatternDto, ElderDto } from '@carelink/shared-types';
import { fetchElders } from '@/api/elders';
import { createElderReport, fetchElderPatterns } from '@/api/ai';

const route=useRoute();
const elders = ref<ElderDto[]>([]);
const elderId = ref('');
const days = ref(14);
const patterns = ref<ElderPatternDto | null>(null);
const report = ref<AiReportDto | null>(null);
const reportLoading = ref(false);
const analyzing = ref(false);
let patternRequest = 0;

async function loadPatterns() {
  if (!elderId.value) return;
  const current = ++patternRequest;
  analyzing.value = true;
  try {
    const res = await fetchElderPatterns(elderId.value, days.value);
    if (current === patternRequest) patterns.value = res.data;
  } catch (cause) {
    if (current === patternRequest) ElMessage.error((cause as Error).message);
  } finally {
    if (current === patternRequest) analyzing.value = false;
  }
}

async function generateReport() {
  if (!elderId.value) return;
  reportLoading.value = true;
  try {
    const id = elderId.value;
    const range = days.value;
    const res = await createElderReport(id, range);
    if (id === elderId.value && range === days.value) report.value = res.data;
  } catch (cause) {
    ElMessage.error((cause as Error).message);
  } finally {
    reportLoading.value = false;
  }
}

onMounted(async () => {
  try {
    const res = await fetchElders();
    elders.value = res.data;
    if (res.data.length > 0) {
      elderId.value = res.data.find(e => e.id === route.query.elder)?.id ?? res.data[0].id;
      await loadPatterns();
    }
  } catch (cause) {
    ElMessage.error((cause as Error).message);
  }
});

function clearResults() {
  patternRequest += 1;
  analyzing.value = false;
  patterns.value = null;
  report.value = null;
}

watch(days, () => {
  clearResults();
  void loadPatterns();
});
</script>

<style scoped>
.panel-header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  align-items: center;
}
.analysis-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.analysis-controls :deep(.el-button) { margin-left: 0; }
.analysis-metric { padding-block: 6px; }
</style>
