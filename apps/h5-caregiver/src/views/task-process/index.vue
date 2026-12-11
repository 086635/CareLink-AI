<template>
  <div class="mobile-page">
    <MobileHeading title="任务处理" back-to="/todo" description="完成现场检查后登记护理结果。" />
    <div v-if="task" class="mobile-stack">
      <section class="mobile-surface task-summary">
        <div>
          <p>任务信息</p>
          <h2>{{ task.elderName ?? '未关联老人' }}</h2>
          <span>{{ typeLabel(task.taskType) }} · 已等待 {{ waitLabel }}</span>
        </div>
        <van-tag :type="task.timeoutFlag ? 'danger' : statusTagType(task.status)" plain
          >{{ task.timeoutFlag ? '超时 · ' : '' }}{{ statusLabel(task.status) }}</van-tag
        >
      </section>

      <section class="mobile-surface form-section">
        <h2>实际检查结果</h2>
        <van-radio-group v-model="form.checkResult">
          <van-radio :name="CheckResult.CONFIRMED_MOISTURE">已确认尿湿</van-radio>
          <van-radio :name="CheckResult.NO_CHANGE_NEEDED">暂不需要更换</van-radio>
          <van-radio :name="CheckResult.FALSE_ALARM">设备误报</van-radio>
        </van-radio-group>
      </section>

      <section v-if="form.checkResult === CheckResult.CONFIRMED_MOISTURE" class="mobile-surface form-section">
        <h2>护理操作</h2>
        <van-radio-group v-model="form.careResult">
          <van-radio :name="CareResult.CHANGED">已更换纸尿裤</van-radio>
          <van-radio :name="CareResult.NEED_FURTHER">需要进一步处理</van-radio>
        </van-radio-group>
      </section>

      <section v-if="form.checkResult === CheckResult.FALSE_ALARM" class="mobile-surface form-section">
        <h2>误报原因 <small>必填</small></h2>
        <van-field v-model="form.note" type="textarea" rows="2" placeholder="例如设备佩戴异常" aria-label="误报原因" />
      </section>

      <section class="mobile-surface form-section">
        <h2>补充信息 <small>选填</small></h2>
        <van-field v-model="form.note2" type="textarea" rows="2" placeholder="填写补充备注" aria-label="补充备注" />
        <div class="skin-row">
          <span>皮肤状态异常</span><van-switch v-model="form.skinAbnormal" size="24" aria-label="皮肤状态异常" />
        </div>
      </section>

      <van-button block type="primary" class="submit" :loading="submitting" @click="onSubmit">确认完成护理</van-button>
    </div>
    <div v-else class="mobile-empty task-state">
      <van-loading v-if="loading" size="24">正在加载任务</van-loading>
      <template v-else
        ><p role="alert">{{ error }}</p>
        <van-button size="small" plain type="primary" @click="load">重试</van-button></template
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showSuccessToast, showToast } from 'vant';
import { CareResult, CheckResult, type CareTaskDto } from '@carelink/shared-types';
import { fetchTask } from '@/api/tasks';
import { recordQuickChange } from '@/api/records';
import MobileHeading from '@/components/MobileHeading.vue';
import { statusLabel, statusTagType, typeLabel } from '@/presentation/taskLabels';

const route = useRoute();
const router = useRouter();
const taskId = route.params.taskId as string;
const task = ref<CareTaskDto | null>(null);
const loading = ref(true);
const error = ref('');
const submitting = ref(false);
const form = ref({
  checkResult: CheckResult.CONFIRMED_MOISTURE,
  careResult: CareResult.CHANGED,
  note: '',
  note2: '',
  skinAbnormal: false,
});

const waitLabel = computed(() => {
  if (!task.value) return '—';
  const diff = Date.now() - new Date(task.value.createdAt).getTime();
  return `${Math.floor(diff / 60000)} 分钟`;
});

async function load() {
  loading.value = true;
  try {
    const res = await fetchTask(taskId);
    task.value = res.data;
  } catch (cause) {
    error.value = (cause as Error).message || '加载任务失败';
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function onSubmit() {
  if (submitting.value) return;
  if (form.value.checkResult === CheckResult.FALSE_ALARM && !form.value.note.trim()) {
    showToast('误报原因必填');
    return;
  }
  if (form.value.checkResult === CheckResult.CONFIRMED_MOISTURE && !form.value.careResult) {
    showToast('请选择护理操作');
    return;
  }
  submitting.value = true;
  try {
    const res = await recordQuickChange({
      taskId,
      checkResult: form.value.checkResult,
      careResult: form.value.checkResult === CheckResult.CONFIRMED_MOISTURE ? form.value.careResult : undefined,
      note: form.value.checkResult === CheckResult.FALSE_ALARM ? form.value.note : form.value.note2 || undefined,
      skinAbnormal: form.value.skinAbnormal || undefined,
    });
    showSuccessToast(`登记完成：任务${statusLabel(res.data.taskStatus)}${res.data.eventStatus ? '，事件已联动' : ''}`);
    void router.replace('/todo');
  } catch (cause) {
    showToast((cause as Error).message);
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.task-summary {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 8px;
  padding: 15px;
  background: var(--care-primary-soft);
}
.task-summary p,
.task-summary div > span {
  margin: 0;
  color: var(--care-muted);
  font-size: 13px;
}
.task-summary h2 {
  margin: 3px 0 4px;
  font-size: 19px;
}
.form-section {
  padding: 14px;
}
.form-section h2 {
  margin: 0 0 9px;
  font-size: 16px;
}
.form-section h2 small {
  color: var(--care-muted);
  margin-left: 3px;
  font-size: 12px;
  font-weight: 500;
}
.form-section :deep(.van-radio) {
  padding: 8px 10px;
  margin-top: 7px;
  min-height: 42px;
  border: 1px solid var(--care-line);
  border-radius: 8px;
}
.form-section :deep(.van-radio[aria-checked='true']) {
  border-color: #be9b83;
  background: var(--care-primary-soft);
}
.form-section :deep(.van-field) {
  padding: 8px 10px;
  border: 1px solid var(--care-line);
  border-radius: 8px;
}
.skin-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
  padding-top: 8px;
  font-size: 14px;
}
.submit {
  border-radius: 10px;
  font-weight: 700;
}
.task-state {
  padding: 28px 15px;
  text-align: center;
}
</style>
