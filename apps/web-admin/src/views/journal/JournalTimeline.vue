<template>
  <div class="timeline">
    <p v-if="error" role="alert">{{ error }} <button class="journal-link" @click="load">重试</button></p>
    <p v-else-if="!visible.length" class="journal-sub">
      {{ loading ? '正在翻阅记录…' : '这里还没有记录。' }}
    </p>
    <ol v-if="visible.length">
      <li v-for="row in visible" :key="row.id">
        <time :datetime="row.at">{{ format(row.at) }}</time>
        <div>
          <strong>{{ row.title }}</strong>
          <p>{{ row.note }}</p>
          <button v-if="row.photo" class="journal-link" @click="show(row.photo)">查看舌象照片</button>
        </div>
      </li>
    </ol>
    <el-dialog v-if="photo" :model-value="true" title="舌象照片" width="500px" @close="closePhoto"
      ><img :src="photo" alt="已保存的舌象照片"
    /></el-dialog>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue';
import { fetchElderRecords } from '@/api/records';
import { useAuthStore } from '@/stores/auth';
import { readEntries, journalScope } from './notebook';
interface Row {
  id: string;
  at: string;
  title: string;
  note: string;
  photo?: File;
}
const props = defineProps<{
  elderId: string;
  limit?: number;
  observations?: boolean;
  localOnly?: boolean;
  day?: string;
  revision?: number;
}>();
const auth = useAuthStore(),
  rows = ref<Row[]>([]),
  error = ref(''),
  loading = ref(false),
  photo = ref('');
let request = 0;
const labels: Record<string, string> = {
  CONFIRMED_MOISTURE: '尿湿护理',
  NO_CHANGE_NEEDED: '护理检查',
  FALSE_ALARM: '已核实设备误报',
  NEED_FURTHER: '待跟进的护理',
};
function dateKey(s: string) {
  return new Date(s).toLocaleDateString('sv-SE');
}
const visible = computed(() => {
  const matched = rows.value.filter((r) => !props.day || dateKey(r.at) === props.day);
  return props.limit ? matched.slice(0, props.limit) : matched;
});
function format(s: string) {
  return new Date(s).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
async function load() {
  const seq = ++request;
  rows.value = [];
  error.value = '';
  closePhoto();
  if (!auth.user || !props.elderId) return;
  loading.value = true;
  const range = props.day ? {
    from: new Date(props.day + 'T00:00:00').toISOString(),
    to: new Date(props.day + 'T23:59:59.999').toISOString(),
  } : undefined;
  const [local, records] = await Promise.allSettled([
    readEntries(journalScope(auth.user, props.elderId)),
    props.observations || props.localOnly
      ? Promise.resolve([])
      : fetchElderRecords(props.elderId, range).then((r) => r.data.list),
  ]);
  if (seq !== request) return;
  if (local.status === 'rejected' || records.status === 'rejected') error.value = '部分记录未能读取。';
  const all: Row[] =
    local.status === 'fulfilled'
      ? local.value
          .filter((e) => !props.observations || e.category === '体质观察')
          .map((e) => ({
            id: e.id,
            at: e.at,
            title: e.category + ' · 本机手记',
            note: e.note,
            photo: e.photo,
          }))
      : [];
  if (records.status === 'fulfilled')
    for (const r of records.value)
      all.push({
        id: 'care-' + r.id,
        at: r.executedAt,
        title: (labels[r.checkResult] || '护理记录') + (r.simulated ? '（模拟）' : ''),
        note: r.note || '已登记护理结果',
      });
  rows.value = all.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  loading.value = false;
}
function closePhoto() {
  if (photo.value) URL.revokeObjectURL(photo.value);
  photo.value = '';
}
function show(blob: File) {
  closePhoto();
  photo.value = URL.createObjectURL(blob);
}
watch(() => [props.elderId, props.observations, props.day, props.revision], load, { immediate: true });
onUnmounted(() => {
  request++;
  closePhoto();
});
</script>
<style scoped>
ol {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--cl-line);
}
li {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--cl-line);
  align-items: baseline;
}
time {
  font:
    15px/1.7 Georgia,
    serif;
  color: var(--cl-primary);
  font-variant-numeric: tabular-nums;
}
strong {
  font-size: 16px;
}
p {
  color: var(--cl-muted);
  overflow-wrap: anywhere;
  margin: 2px 0;
}
img {
  display: block;
  width: 100%;
  max-height: 66vh;
  object-fit: contain;
}
@media (max-width: 500px) {
  li {
    grid-template-columns: 72px minmax(0, 1fr);
    gap: 9px;
  }
}
</style>
