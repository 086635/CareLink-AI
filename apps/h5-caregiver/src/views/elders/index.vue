<template>
  <div class="mobile-page">
    <MobileHeading title="在护老人" description="查看床位、护理等级与设备监测状态。" />
    <van-pull-refresh v-model="refreshing" @refresh="load">
      <div v-if="error" class="mobile-empty list-state" role="alert">
        {{ error }} <van-button size="small" type="primary" plain @click="load">重试</van-button>
      </div>
      <div v-else-if="!elders.length" class="mobile-empty">
        <van-loading v-if="loading" class="list-state" size="24">正在加载</van-loading>
        <van-empty v-else description="暂无在护老人" image-size="76" />
      </div>
      <div v-if="elders.length" class="mobile-stack">
        <component
          :is="elder.monitorStatus === 'NORMAL' ? 'article' : 'button'"
          v-for="elder in elders"
          :key="elder.elderId"
          class="mobile-surface elder-card"
          @click="goElder(elder)"
        >
          <span class="elder-avatar" aria-hidden="true">{{ elder.elderName.slice(0, 1) }}</span>
          <span class="elder-info"
            ><strong>{{ elder.elderName }}</strong
            ><small>{{ elder.bedLabel ?? '未分床' }} · 护理等级 L{{ elder.careLevel }}</small></span
          >
          <van-tag :type="statusTone[elder.monitorStatus]" plain>{{ statusLabel[elder.monitorStatus] }}</van-tag>
        </component>
      </div>
    </van-pull-refresh>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { fetchEldersOverview, type ElderOverviewItem } from '@/api/caregivers';
import MobileHeading from '@/components/MobileHeading.vue';

const elders = ref<ElderOverviewItem[]>([]);
const refreshing = ref(false);
const loading = ref(true);
const error = ref('');

const statusLabel = { NORMAL: '正常', PENDING_CHECK: '待核查', OFFLINE_UNKNOWN: '离线/未知' };
const statusTone = { NORMAL: 'success', PENDING_CHECK: 'warning', OFFLINE_UNKNOWN: 'default' } as const;

async function load() {
  try {
    const res = await fetchEldersOverview();
    elders.value = res.data.list;
    error.value = '';
  } catch (cause) {
    error.value = (cause as Error).message;
  } finally {
    refreshing.value = false;
    loading.value = false;
  }
}

function goElder(elder: ElderOverviewItem) {
  if (elder.monitorStatus === 'OFFLINE_UNKNOWN') {
    showToast(`${elder.elderName}：监测设备离线或未绑定，请安排人工检查`);
  } else if (elder.monitorStatus === 'PENDING_CHECK') {
    showToast(`${elder.elderName}：有 ${elder.pendingEventCount} 项待核查事件，请在待办中处理`);
  }
}

onMounted(load);
</script>

<style scoped>
.elder-card {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px;
  text-align: left;
  color: var(--care-text);
}
button.elder-card {
  cursor: pointer;
}
.elder-avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 10px;
  background: var(--care-primary-soft);
  color: var(--care-primary);
  font-weight: 700;
}
.elder-info {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 3px;
}
.elder-info strong {
  font-size: 16px;
  overflow-wrap: anywhere;
}
.elder-info small {
  color: var(--care-muted);
  font-size: 12px;
}
.list-state {
  padding: 18px;
  text-align: center;
}
</style>
