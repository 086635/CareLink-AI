<template>
  <p v-if="!items.length" class="cv-subtitle">此范围暂无记录。</p>
  <ul v-else class="cv-list cv-timeline">
    <li v-for="item in items" :key="item.id">
      <div class="cv-timeline-title">
        <span aria-hidden="true"><component :is="icons[item.kind] || Clock" class="cv-icon" /></span>
        <div>
          <b>{{ item.kind === '饮水' ? '饮水记录' : item.kind }}</b>
          <p class="cv-subtitle">
            {{ item.note || item.source }}
            <template v-if="item.value !== null">{{ item.value }} {{ item.unit }}</template>
          </p>
          <details v-if="detail" class="cv-disclosure">
            <summary>查看来源</summary>
            {{ item.source }}
            <RouterLink
              v-if="item.assessmentId"
              class="cv-link"
              :to="demoTo('assessment', item.elderId, item.assessmentId)"
              >评估记录 ↗</RouterLink
            >
            <RouterLink v-if="item.taskId" class="cv-link" :to="demoTo('tasks', item.elderId, item.taskId)"
              >护理任务 ↗</RouterLink
            >
          </details>
        </div>
      </div>
      <time :datetime="item.at">{{ compact ? time(item.at) : dateTime(item.at) }}</time>
    </li>
  </ul>
</template>
<script setup lang="ts">
import { CircleCheck, Clock, DocumentChecked, Mug } from '@element-plus/icons-vue';
import { dateTime, time } from './fixtures';
import { demoTo } from './nav';
import type { Component } from 'vue';
import type { Observation } from './types';
defineProps<{ items: Observation[]; detail?: boolean; compact?: boolean }>();
const icons: Partial<Record<Observation['kind'], Component>> = {
  饮水: Mug,
  体质评估: DocumentChecked,
  排泄照护: CircleCheck,
};
</script>
<style scoped>
.cv-timeline-title {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}
.cv-timeline-title > span {
  display: grid;
  place-items: center;
  flex: 0 0 31px;
  height: 31px;
  border-radius: var(--cv-radius-control);
  background: #e9f0e7;
  color: #467459;
}
.cv-timeline time {
  font-size: var(--cv-font-caption);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
