<template>
  <div class="journal-home">
    <section class="cover">
      <div class="cover-copy">
        <div class="journal-kicker"><span aria-hidden="true"></span>{{ dateLabel }}</div>
        <h1>
          <span>{{ elder ? elder.name + '的' : '长者的' }}</span
          ><em>{{ season }}手记</em>
        </h1>
        <p>把今天的起居、身体感受和照护安排，记在一起。</p>
        <div class="cover-actions">
          <button class="journal-button" :disabled="!elder" @click="writing = true">
            <el-icon><EditPen /></el-icon> 记一笔日常
          </button>
          <router-link class="journal-link" :to="elder ? '/elder/' + elder.id : '/elder'"
            >翻开档案 ↗</router-link
          >
        </div>
        <PersonPicker
          :people="elders"
          :value="elder?.id"
          :placeholder="peopleLoading ? '正在读取…' : '选择在护长者'"
          @select="select"
        />
        <p v-if="peopleError" role="alert">
          {{ peopleError }} <button class="journal-link" @click="reloadPeople">重试</button>
        </p>
      </div>
      <img class="cover-art" :src="courtyard" alt="长者和照护者坐在院里的茶桌边交谈" fetchpriority="high" />
    </section>
    <section class="care-strip">
      <span class="moon" aria-hidden="true"
        ><el-icon><Moon /></el-icon
      ></span>
      <div>
        <h2>今日多看一眼</h2>
        <small>排泄照护 · 历史规律</small>
      </div>
      <div class="attention">
        <strong>{{
          firstSlot ? slotLabel(firstSlot.timeSlot) : windowLoading ? '正在读取…' : '暂无建议时段'
        }}</strong
        ><small>{{ windowError || (firstSlot ? '近七天记录中的高频时段' : '可在照护日历查看记录') }}</small>
      </div>
      <router-link class="journal-link" :to="{ name: 'calendar', query: elder ? { elder: elder.id } : {} }"
        >看照护安排 →</router-link
      >
    </section>
    <div class="spread">
      <section>
        <div class="section-title">
          <h2>近日的足迹</h2>
          <router-link v-if="elder" class="journal-link" :to="'/elder/' + elder.id">完整手记 ↗</router-link>
        </div>
        <JournalTimeline v-if="elder" :elder-id="elder.id" :limit="3" :revision="revision" />
        <p v-else class="journal-sub">选定长者后可以翻阅记录。</p>
      </section>
      <router-link class="feature" :to="{ name: 'constitution', query: elder ? { elder: elder.id } : {} }">
        <div>
          <h2>舌象与体质</h2>
          <p>留一张舌象，问问今天的胃口和精神。</p>
          <b>翻开体质手记 →</b>
        </div>
        <img :src="ginkgo" alt="" loading="lazy"
      /></router-link>
    </div>
    <details class="institution">
      <summary>机构照护概况</summary>
      <div class="status">
        <span>{{ connected ? '实时已连接' : '实时未连接' }}</span
        ><el-button :loading="loading" @click="refresh">刷新</el-button>
      </div>
      <el-alert v-if="error" :title="error" type="error" :closable="false" />
      <div class="numbers">
        <router-link v-for="item in metrics" :key="item.label" :to="item.to"
          ><b>{{ item.value ?? '—' }}</b> {{ item.label }}</router-link
        >
      </div>
      <div class="live-panels">
        <RecentEvents
          :events="data?.recentEvents ?? []"
          :empty-message="data ? '暂无照护事件' : '尚未取得照护事件'"
        /><BedOccupancy :occupied="data?.bedStatus.occupied" :free="data?.bedStatus.free" />
      </div>
    </details>
    <JournalEditor
      v-if="writing && elder"
      :key="elder.id"
      :elder="elder"
      @close="writing = false"
      @saved="
        writing = false;
        revision++;
      "
    />
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { EditPen, Moon } from '@element-plus/icons-vue';
import { useDashboard } from '@/composables/useDashboard';
import courtyard from '@/assets/courtyard.webp';
import ginkgo from '@/assets/ginkgo.webp';
import RecentEvents from './RecentEvents.vue';
import BedOccupancy from './BedOccupancy.vue';
import PersonPicker from '../journal/PersonPicker.vue';
import JournalEditor from '../journal/JournalEditor.vue';
import JournalTimeline from '../journal/JournalTimeline.vue';
import { useJournalPerson } from '../journal/useJournalPerson';
import { useCareWindow, slotLabel } from '../journal/useCareWindow';
const {
  elder,
  elders,
  loading: peopleLoading,
  error: peopleError,
  load: reloadPeople,
  select,
} = useJournalPerson();
const { patterns, error: windowError, loading: windowLoading } = useCareWindow(elder);
const firstSlot = computed(() => (patterns.value?.insufficient ? undefined : patterns.value?.suggestions[0]));
const { data, connected, loading, error, refresh } = useDashboard();
const writing = ref(false),
  revision = ref(0);
const date = new Date();
const dateLabel = date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
const season = ['冬日', '春日', '夏日', '秋日'][Math.floor(((date.getMonth() + 2) % 12) / 3)];
const metrics = computed(() => [
  { label: '位在护长者', value: data.value?.inCareElders, to: '/elder' },
  { label: '台在线设备', value: data.value?.onlineDevices, to: '/device' },
  { label: '项待处理', value: data.value?.pendingTasks, to: '/workbench?tab=tasks' },
  { label: '项已超时', value: data.value?.timeoutTasks, to: '/workbench?tab=tasks' },
]);
</script>
<style scoped>
.cover {
  display: grid;
  grid-template-columns: 46% 54%;
  background: var(--cl-paper);
}
.cover-copy {
  padding: clamp(28px, 4.4vw, 70px) 5% clamp(28px, 4vw, 62px) 11%;
  align-self: center;
}
.journal-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
}
.journal-kicker span {
  height: 1px;
  width: 29px;
  background: var(--cl-primary);
}
h1 {
  font: 700 clamp(48px, 5.5vw, 86px)/1.13 var(--cl-serif);
  letter-spacing: -0.04em;
  margin: 20px 0 15px;
}
h1 span,
h1 em {
  display: block;
  overflow-wrap: anywhere;
}
h1 em {
  color: var(--cl-primary);
  font-style: normal;
}
.cover-copy > p,
.feature p {
  font-size: 16px;
  line-height: 1.75;
  margin: 6px 0;
  color: var(--cl-muted);
}
.cover-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 20px;
  margin: 21px 0 13px;
}
.cover-art {
  width: 100%;
  height: 100%;
  min-height: 0;
  max-height: 570px;
  object-fit: cover;
  object-position: 52% 47%;
  border-radius: 28% 0 0 0 / 48% 0 0 0;
}
.care-strip {
  display: grid;
  grid-template-columns: auto 1fr 1fr auto;
  align-items: center;
  gap: clamp(15px, 2.7vw, 40px);
  padding: 21px 5%;
  background: #e8eddc;
  border-block: 1px solid #d2dac6;
}
h2 {
  font: 700 clamp(23px, 2.35vw, 34px)/1.35 var(--cl-serif);
  margin: 0;
}
.care-strip small {
  display: block;
  color: #52604c;
  font-size: 13px;
  margin-top: 4px;
}
.moon {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  border: 1px solid #a5b397;
  border-radius: 50%;
  font-size: 22px;
}
.attention strong {
  font:
    600 clamp(21px, 2.4vw, 34px)/1.3 Georgia,
    var(--cl-serif);
}
.spread {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  gap: 5%;
  padding: 36px 5%;
}
.section-title,
.status,
.numbers {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.feature {
  display: grid;
  grid-template-columns: 1.05fr 0.85fr;
  background: var(--cl-forest);
  color: #fff7e7;
  min-height: 205px;
}
.feature > div {
  align-self: center;
  padding: 24px;
}
.feature b {
  display: inline-block;
  color: #ffdda3;
  margin-top: 10px;
}
.feature p {
  color: #e6ecdb;
  font-size: 15px;
}
.feature img {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
}
.institution {
  border-top: 1px solid var(--cl-line);
  margin: 0 5% 30px;
}
.institution summary {
  padding: 14px 0;
  cursor: pointer;
  color: var(--cl-muted);
}
.numbers {
  justify-content: flex-start;
  gap: 10px 30px;
}
.numbers b {
  font:
    700 22px Georgia,
    var(--cl-serif);
  color: var(--cl-primary);
}
.live-panels {
  display: grid;
  grid-template-columns: minmax(0, 2.5fr) minmax(200px, 1fr);
  gap: 15px;
}
@media (max-width: 740px) {
  .moon {
    display: none;
  }
  .care-strip {
    grid-template-columns: 1fr 1fr auto;
  }
  .live-panels {
    grid-template-columns: 1fr;
  }
  .feature > div {
    padding: 18px;
  }
}
@media (max-width: 600px) {
  .cover,
  .spread {
    grid-template-columns: 1fr;
  }
  .cover-copy {
    padding: 25px 6% 18px;
  }
  .cover-art {
    width: 94%;
    margin-left: 6%;
    height: auto;
    aspect-ratio: 2.05;
    object-position: 50% 36%;
    border-radius: 48px 0 0 0;
  }
  h1 {
    font-size: clamp(34px, 8vw, 46px);
    margin: 12px 0;
  }
  h1 span,
  h1 em {
    display: inline;
  }
  .cover-actions {
    margin: 12px 0 5px;
  }
  .care-strip {
    grid-template-columns: 1fr auto;
    gap: 3px 10px;
  }
  .attention {
    grid-column: 1;
    grid-row: 2;
  }
  .care-strip a {
    grid-row: 1/3;
    grid-column: 2;
  }
  .care-strip small {
    font-size: 12px;
  }
  .spread {
    gap: 20px;
    padding: 24px 6%;
  }
  .feature {
    min-height: 165px;
  }
}
</style>
