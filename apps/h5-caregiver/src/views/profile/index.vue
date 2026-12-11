<template>
  <div class="mobile-page">
    <MobileHeading title="我的" description="查看账号信息和本人执行的护理记录。" />
    <div v-if="auth.user" class="profile-card">
      <div class="avatar">{{ auth.user.name.slice(0, 1) }}</div>
      <div class="profile-info">
        <div class="profile-name">{{ auth.user.name }}</div>
        <div class="profile-meta">{{ auth.user.orgName }} · {{ roleLabel }}</div>
      </div>
    </div>

    <van-cell-group inset title="我的信息">
      <van-cell title="账号" :value="auth.user?.account" />
      <van-cell title="角色" :value="roleLabel" />
      <van-cell title="在岗状态" :value="auth.user ? (auth.user.onDuty ? '在岗' : '离岗') : '—'" />
    </van-cell-group>

    <van-cell-group inset title="护理历史（本人执行）">
      <van-cell v-if="error" :title="error" is-link value="重试" @click="load(failedPage ?? 1)" />
      <van-loading v-if="loading && records.length === 0" class="empty" size="22">正在加载</van-loading>
      <div v-else-if="!error && records.length === 0" class="empty">
        <van-empty description="暂无护理记录" image-size="60" />
      </div>
      <van-cell
        v-for="r in records"
        :key="r.id"
        :title="checkResultLabel(r.checkResult)"
        :label="formatTime(r.executedAt)"
        :value="r.simulated ? '模拟' : '真实'"
      />
      <div v-if="hasMore" class="load-more">
        <van-button block plain size="small" :loading="loading" @click="load(page + 1)">加载更多</van-button>
      </div>
    </van-cell-group>

    <div class="logout">
      <van-button block type="danger" plain @click="onLogout">退出登录</van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { CareRecordDto } from '@carelink/shared-types';
import { fetchMyRecords } from '@/api/records';
import MobileHeading from '@/components/MobileHeading.vue';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();
const router = useRouter();
const records = ref<CareRecordDto[]>([]);
const page = ref(1);
const hasMore = ref(false);
const loading = ref(false);
const error = ref('');
const failedPage = ref<number | null>(null);

const roleLabel = computed(() => {
  switch (auth.user?.role) {
    case 'ADM':
      return '机构管理者';
    case 'SUP':
      return '护理主管';
    case 'CG':
      return '护理员';
    default:
      return '—';
  }
});

function checkResultLabel(result: string): string {
  switch (result) {
    case 'CONFIRMED_MOISTURE':
      return '已确认尿湿';
    case 'NO_CHANGE_NEEDED':
      return '暂不需要更换';
    case 'FALSE_ALARM':
      return '设备误报';
    case 'NEED_FURTHER':
      return '需要进一步处理';
    default:
      return result;
  }
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString('zh-CN', { hour12: false });
}

async function load(targetPage: number) {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  failedPage.value = null;
  try {
    const res = await fetchMyRecords(targetPage, 10);
    records.value = targetPage === 1 ? res.data.list : [...records.value, ...res.data.list];
    page.value = targetPage;
    hasMore.value = targetPage * 10 < res.data.total;
  } catch (cause) {
    error.value = (cause as Error).message;
    failedPage.value = targetPage;
  } finally {
    loading.value = false;
  }
}

async function onLogout() {
  try {
    await auth.logout();
  } finally {
    void router.replace('/login');
  }
}

onMounted(() => load(1));
</script>

<style scoped>
.profile-card {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0;
  padding: 20px;
  background: #294f40;
  border-radius: var(--care-radius);
  color: #fffdf8;
}
.avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 700;
}
.profile-name {
  font-size: 18px;
  font-weight: 600;
}
.profile-meta {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 4px;
}
.empty {
  padding: 24px 0;
}
.load-more {
  padding: 12px 16px;
}
.logout {
  margin-top: 18px;
}
.logout :deep(.van-button) {
  border-radius: 10px;
  font-weight: 700;
}
</style>
