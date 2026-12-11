
<template>
  <div class="page-stack">
    <PageHeading title="护理工作台" description="核查照护事件、分配处理任务并安排交接。" />
    <section class="page-surface">
      <el-tabs v-model="tab">
        <el-tab-pane label="事件中心" name="events" />
        <el-tab-pane label="任务列表" name="tasks" />
        <el-tab-pane label="交接班" name="handover" />
      </el-tabs>
      <EventCenter v-if="tab === 'events'" ref="eventCenter" />
      <TaskList v-if="tab === 'tasks'" ref="taskList" />
      <HandoverPanel v-if="tab === 'handover'" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import PageHeading from '@/components/PageHeading.vue';
import { useCareSocket } from '@/composables/useCareSocket';
import EventCenter from './EventCenter.vue';
import TaskList from './TaskList.vue';
import HandoverPanel from './HandoverPanel.vue';

const route = useRoute();
const tab = ref('events');
const eventCenter = ref<InstanceType<typeof EventCenter> | null>(null);
const taskList = ref<InstanceType<typeof TaskList> | null>(null);

watch(() => route.query.tab, (value) => {
  tab.value = value === 'tasks' || value === 'handover' ? value : 'events';
}, { immediate: true });

useCareSocket((socket) => {
  socket.on('event:created', () => { void eventCenter.value?.load(); });
  const refreshTasks = () => { void taskList.value?.load(); };
  socket.on('task:assigned', refreshTasks);
  socket.on('task:transferred', refreshTasks);
  socket.on('task:timeout', refreshTasks);
});
</script>
