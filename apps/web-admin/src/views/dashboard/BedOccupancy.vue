<template>
  <section class="bed-panel" aria-labelledby="occupancy-title">
    <h2 id="occupancy-title">床位使用情况</h2>
    <p class="panel-note">机构当前的在护与空闲床位</p>
    <div class="chart" :style="{ '--occupancy': rate + '%' }">
      <div class="chart-center">
        <strong>{{ total ? rate + '%' : '—' }}</strong>
        <span>使用率</span>
      </div>
    </div>
    <div class="legend">
      <div>
        <i class="legend-dot occupied" />在护床位 <strong>{{ occupied ?? '—' }}</strong>
      </div>
      <div>
        <i class="legend-dot" />空闲床位 <strong>{{ free ?? '—' }}</strong>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ occupied?: number; free?: number }>();
const total = computed(() => (props.occupied ?? 0) + (props.free ?? 0));
const rate = computed(() => (total.value ? Math.round(((props.occupied ?? 0) * 100) / total.value) : 0));
</script>

<style scoped>
.bed-panel {
  min-width: 0;
  padding: 21px;
  border-radius: var(--cl-radius);
  background: white;
  border: 1px solid var(--cl-line);
  box-shadow: var(--cl-shadow);
}
h2 {
  margin: 0;
  font-size: 17px;
}
.panel-note {
  margin: 3px 0 0;
  color: var(--cl-muted);
  font-size: 13px;
}
.chart {
  width: min(158px, 100%);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  margin: 25px auto;
  border-radius: 50%;
  background: conic-gradient(var(--cl-primary) var(--occupancy), #e6e4d8 0);
}
.chart-center {
  width: 77%;
  height: 77%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: white;
  border-radius: 50%;
}
.chart-center strong {
  font-size: 30px;
  line-height: 1.15;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
}
.chart-center span {
  color: var(--cl-muted);
  font-size: 12px;
}
.legend {
  display: grid;
  gap: 8px;
}
.legend > div {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--cl-muted);
  font-size: 13px;
}
.legend strong {
  margin-left: auto;
  color: var(--cl-text);
}
.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d1cfbf;
}
.legend-dot.occupied {
  background: var(--cl-primary);
}
</style>
