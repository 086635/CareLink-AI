<template>
  <el-dialog
    :model-value="true"
    :title="observation ? '记下体质观察' : '记一笔日常'"
    width="470px"
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @close="emit('close')"
  >
    <p class="journal-sub">{{ elder.name }} · 保存在此浏览器，仅当前账号可在页面中查看。</p>
    <form class="entry-form" @submit.prevent="submit">
      <template v-if="observation">
        <label
          >舌象照片（选填）<input type="file" accept="image/jpeg,image/png,image/webp" @change="choosePhoto"
        /></label>
        <img v-if="url" :src="url" class="photo" alt="本次舌象照片预览" />
        <label
          >精神感受<select v-model="energy">
            <option>未询问</option>
            <option>和平时相近</option>
            <option>容易疲倦</option>
            <option>精神较好</option>
          </select></label
        >
        <label
          >今天的胃口<select v-model="meal">
            <option>未询问</option>
            <option>和平时相近</option>
            <option>比平时少</option>
            <option>比平时好</option>
          </select></label
        >
      </template>
      <label v-else
        >记录什么<select v-model="category">
          <option v-for="k in ['饮水', '饮食', '活动', '睡眠', '排泄照护']" :key="k">{{ k }}</option>
        </select></label
      >
      <label>发生时间<input type="datetime-local" v-model="at" required /></label>
      <label
        >{{ observation ? '观察到什么' : '记下细节'
        }}<textarea
          v-model.trim="note"
          maxlength="500"
          rows="3"
          :required="!observation"
          :placeholder="observation ? '如实记录看到的舌色、舌苔或长者的感受' : '例如，散步回来后喝了半杯水'"
        ></textarea>
      </label>
      <p v-if="error" role="alert">{{ error }}</p>
      <button type="submit" class="journal-button" :disabled="saving">
        {{ saving ? '保存中…' : '保存到手记' }}
      </button>
    </form>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import type { ElderDto } from '@carelink/shared-types';
import { useAuthStore } from '@/stores/auth';
import { saveEntry, journalScope } from './notebook';
const props = defineProps<{ elder: ElderDto; observation?: boolean }>();
const emit = defineEmits<{ close: []; saved: [] }>();
const auth = useAuthStore(),
  category = ref('饮水'),
  note = ref(''),
  energy = ref('未询问'),
  meal = ref('未询问');
const now = new Date(),
  at = ref(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
const photo = ref<File>(),
  url = ref(''),
  error = ref(''),
  saving = ref(false);
function choosePhoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  URL.revokeObjectURL(url.value);
  url.value = '';
  photo.value = undefined;
  error.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    error.value = '请选择 12 MB 以内的 JPG、PNG 或 WebP 图片。';
    input.value = '';
    return;
  }
  photo.value = file;
  url.value = URL.createObjectURL(file);
}
async function submit() {
  if (saving.value || !auth.user) return;
  if (
    props.observation &&
    !photo.value &&
    !note.value &&
    energy.value === '未询问' &&
    meal.value === '未询问'
  ) {
    error.value = '请至少记录一项观察。';
    return;
  }
  if (!props.observation && !note.value) {
    error.value = '请填写记录内容。';
    return;
  }
  const when = new Date(at.value);
  if (!Number.isFinite(when.getTime()) || when.getTime() > Date.now() + 60000) {
    error.value = '请选择已经发生的时间。';
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    const summary = props.observation
      ? ['精神 · ' + energy.value, '胃口 · ' + meal.value, note.value].filter(Boolean).join('。')
      : note.value;
    await saveEntry({
      scope: journalScope(auth.user, props.elder.id),
      at: when.toISOString(),
      category: props.observation ? '体质观察' : category.value,
      note: summary,
      photo: photo.value,
    });
    emit('saved');
  } catch {
    error.value = '本机保存失败，请检查浏览器存储空间后重试。';
  } finally {
    saving.value = false;
  }
}
onUnmounted(() => URL.revokeObjectURL(url.value));
</script>
<style scoped>
.entry-form {
  display: grid;
  gap: 13px;
  margin-top: 15px;
}
.entry-form label {
  display: grid;
  gap: 5px;
  color: var(--cl-text);
}
.entry-form :is(select, input, textarea) {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  padding: 8px;
  border: 1px solid var(--cl-line);
  border-radius: 4px;
  background: var(--cl-surface);
  font: inherit;
  color: inherit;
}
.entry-form button {
  justify-self: start;
}
.entry-form p {
  color: var(--cl-red);
  margin: 0;
}
.photo {
  max-width: 180px;
  max-height: 120px;
}
</style>
