<template>
  <div class="page-stack">
    <header class="chapter" :class="{ botanical: body }">
      <div>
        <router-link :to="{ name: 'dashboard', query: elder ? { elder: elder.id } : {} }" class="journal-link"
          >← 今日手记</router-link
        >
        <h1 class="journal-title">{{ body ? '体质手记' : '照护日历' }}</h1>
        <p class="journal-sub">
          {{ body ? '记录舌象、胃口与精神感受。' : '翻阅每日照护记录，安排下一次巡视。' }}
        </p>
        <PersonPicker
          :value="elder?.id"
          :people="elders"
          :placeholder="loading ? '正在读取…' : '选择在护长者'"
          @select="select"
        />
      </div>
      <img v-if="body" :src="ginkgo" alt="" />
    </header>
    <p v-if="error" role="alert">{{ error }} <button class="journal-link" @click="load">重试</button></p>
    <template v-if="elder">
      <template v-if="body"
        ><div class="head-row">
          <h2>舌象与问询</h2>
          <button class="journal-button" @click="writing = true">记下体质观察</button>
        </div>
        <JournalTimeline :elder-id="elder.id" observations :revision="revision" />
        <div class="report">
          <h2>照护报告</h2>
          <p>使用机构已登记的护理数据生成报告。本机舌象与问询可在上方单独回看。</p>
          <router-link :to="{ name: 'ai', query: { elder: elder.id } }" class="journal-link"
            >打开照护分析 →</router-link
          >
        </div>
      </template>
      <CareCalendar v-else :key="elder.id" :elder="elder" />
    </template>
    <p v-else-if="!loading && !error" class="journal-sub">
      请先选择一位在护长者。 <router-link class="journal-link" to="/elder">打开健康档案 →</router-link>
    </p>
    <JournalEditor
      v-if="body && writing && elder"
      :key="elder.id"
      :elder="elder"
      observation
      @close="writing = false"
      @saved="
        writing = false;
        revision++;
      "
    />
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ginkgo from '@/assets/ginkgo.webp';
import { useJournalPerson } from './useJournalPerson';
import PersonPicker from './PersonPicker.vue';
import CareCalendar from './CareCalendar.vue';
import JournalTimeline from './JournalTimeline.vue';
import JournalEditor from './JournalEditor.vue';
const route = useRoute(),
  body = computed(() => route.name === 'constitution');
const { elder, elders, loading, error, load, select } = useJournalPerson();
const writing = ref(false),
  revision = ref(0);
watch(
  () => [route.name, elder.value?.id],
  () => {
    writing.value = false;
  },
);
</script>
<style scoped>
.chapter {
  background: var(--cl-paper);
  display: grid;
  grid-template-columns: 1fr;
  min-width: 0;
}
.chapter.botanical {
  grid-template-columns: minmax(0, 1fr) 35%;
}
.chapter > div {
  padding: clamp(18px, 3vw, 38px);
}
.chapter img {
  width: 100%;
  height: 100%;
  max-height: 240px;
  object-fit: cover;
}
.head-row {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
}
h2 {
  font: 700 27px/1.4 var(--cl-serif);
  margin: 0;
}
.report {
  padding: 18px 0;
  border-top: 1px solid var(--cl-line);
}
.report p {
  color: var(--cl-muted);
}
@media (max-width: 540px) {
  .chapter.botanical {
    grid-template-columns: minmax(0, 1fr) 24%;
  }
}
</style>
