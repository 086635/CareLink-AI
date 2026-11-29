<template>
  <div class="cv-stack">
    <header class="cv-head">
      <div>
        <p>{{ elder.name }} · {{ elder.bed }} 床 · 演示数据</p>
        <h1>{{ entry ? '健康评估详情' : '健康采集工作台' }}</h1>
      </div>
      <RouterLink class="cv-button" :to="returnTo">{{
        mobileCapture ? '返回在护名单' : kind === '日常记录' ? '返回健康档案' : '返回体质档案'
      }}</RouterLink>
    </header>
    <template v-if="!entry">
      <nav class="cv-tabs" aria-label="评估步骤">
        <button
          v-for="(label, index) in steps"
          :key="label"
          :aria-current="draft.step === index ? 'page' : undefined"
          :disabled="index > draft.step"
          @click="gotoStep(index)"
        >
          {{ index + 1 }}　{{ label }}
        </button>
      </nav>
      <section class="cv-panel cv-stack">
        <div class="cv-between">
          <h2 ref="stepTitle" tabindex="-1">{{ steps[draft.step] }}</h2>
          <span class="cv-tag">{{ draft.step + 1 }} / {{ steps.length }}</span>
        </div>
        <p v-if="saved" class="cv-subtitle">已载入此类型的演示草稿。</p>
        <div v-if="draft.step === 0" class="cv-columns cv-equal">
          <label class="cv-field"
            ><span>评估类型</span
            ><select :value="kind" :disabled="mobileCapture" @change="selectKind">
              <option v-for="option in kinds" :key="option">{{ option }}</option>
            </select></label
          >
          <label class="cv-field"
            ><span>采集时间 · 机构时区</span><input v-model="draft.at" type="datetime-local" required
          /></label>
          <label class="cv-field"
            ><span>录入来源</span
            ><select v-model="draft.source">
              <option>护理员观察</option>
              <option>长者自述</option>
              <option>设备记录示例</option>
            </select></label
          >
        </div>
        <div v-else-if="draft.step === 1" class="cv-stack">
          <div class="cv-columns cv-equal">
            <label class="cv-field"
              ><span>记录类型</span
              ><select v-model="draft.recordKind">
                <option v-for="kind in recordKinds.filter((k) => k !== '体质评估')" :key="kind">
                  {{ kind }}
                </option>
              </select></label
            >
            <label class="cv-field"
              ><span>数值（可选）</span><input v-model.number="draft.value" type="number" min="0" step="0.1"
            /></label>
            <label class="cv-field"
              ><span>单位</span
              ><select v-model="draft.unit">
                <option value="">无</option>
                <option>mL</option>
                <option>小时</option>
                <option>分钟</option>
                <option>次</option>
              </select></label
            >
            <label class="cv-field"
              ><span>观察内容（本次会话）</span
              ><textarea
                rows="2"
                v-model.trim="draft.note"
                maxlength="240"
                placeholder="例如：上午辅助如厕一次，晚上反映怕冷"
              ></textarea>
            </label>
          </div>
          <div class="cv-actions">
            <button class="cv-button" type="button" @click="extract">模拟结构化提取</button
            ><span aria-live="polite" class="cv-subtitle">{{ extracted }}</span>
          </div>
          <p v-if="requiresFollowup" class="cv-alert">
            该演示样本触发人工评估提示。保存后可由主管在健康趋势安排复评。
          </p>
        </div>
        <div v-else-if="steps[draft.step] === '舌象采集'" class="cv-columns cv-equal">
          <div class="cv-stack">
            <p>演示采集关注光线、清晰度与舌面完整性。仅使用合成样本或测试图。</p>
            <div class="cv-filters">
              <button
                v-for="number in 3"
                :key="number"
                class="cv-button"
                :aria-pressed="draft.sample === number - 1"
                @click="selectSample(number - 1)"
              >
                合成示意 {{ number }}
              </button>
            </div>
            <label class="cv-field"
              ><span>上传测试图（仅临时预览）</span
              ><input
                ref="fileInput"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                @change="previewFile"
            /></label>
            <button v-if="photo || draft.sample !== null" class="cv-link" @click="removePhoto">
              移除后重采
            </button>
            <label class="cv-field"
              ><span>模拟图像质量</span
              ><select v-model="draft.quality" :disabled="draft.sample === null">
                <option>未评估</option>
                <option>合格</option>
                <option>需重采</option>
              </select></label
            >
          </div>
          <div>
            <img
              v-if="photo"
              class="cv-preview-photo"
              :src="photo"
              alt="测试图临时预览"
              @error="onPhotoError"
            /><TongueSample v-else-if="draft.sample !== null" :sample="draft.sample" />
            <p class="cv-subtitle" v-else>请选择内置样本查看演示。</p>
          </div>
        </div>
        <div v-else-if="steps[draft.step] === '体质量表'" class="cv-stack">
          <div class="cv-between">
            <p>演示题组 · 体质量表 v1 · {{ answered }} / {{ QUESTIONS.length }} 题</p>
            <progress :value="answered" :max="QUESTIONS.length"></progress>
          </div>
          <div class="cv-columns cv-equal">
            <label v-for="(question, i) in QUESTIONS" :key="question" class="cv-field"
              ><span>{{ i + 1 }}. {{ question }}</span
              ><select v-model="draft.answers[i]">
                <option :value="null">未填写</option>
                <option v-for="(label, j) in ['无', '偶尔', '有时', '经常', '总是']" :key="label" :value="j">
                  {{ label }}
                </option>
              </select></label
            >
          </div>
        </div>
        <div v-else class="cv-stack">
          <p class="cv-proof">
            评估来源 {{ draft.source }} ·
            {{ draft.sample === null ? '无可分析的内置样本' : '合成示意 ' + (draft.sample + 1) }} ·
            {{ draft.quality }}。
          </p>
          <p v-if="draft.quality !== '合格'" class="cv-alert">
            图像信息不足，可以返回补采或按需补采状态提交。
          </p>
          <div class="cv-actions">
            <button class="cv-button" :disabled="busy" @click="analyze">
              {{ busy ? '正在模拟分析…' : analyzed ? '重新模拟分析' : '模拟分析' }}</button><span
              aria-live="polite"
              >{{ analyzed ? '模拟结果已生成，等待人工复核。' : '' }}</span
            >
          </div>
          <ul v-if="analyzed" class="cv-list">
            <li v-for="f in mockFeatures(draft.sample, draft.quality)" :key="f.name">
              <span>{{ f.name }}</span><b>{{ f.value }}</b>
            </li>
          </ul>
        </div>
        <p v-if="message" :class="error ? 'cv-alert' : 'cv-proof'" role="status">{{ message }}</p>
        <div class="cv-actions">
          <button v-if="draft.step > 0" class="cv-button" @click="gotoStep(draft.step - 1)">上一步</button>
          <button v-if="draft.step < steps.length - 1" class="cv-button cv-primary" @click="next">
            下一步
          </button>
          <button v-else-if="draft.kind === '日常记录'" class="cv-button cv-primary" @click="finish">
            保存到健康档案
          </button>
          <button v-else class="cv-button cv-primary" :disabled="!analyzed || busy" @click="finish">
            提交审核
          </button>
          <button class="cv-button" @click="saveDraft">保存草稿</button
          ><button class="cv-link" @click="cancelDraft">取消</button>
        </div>
      </section>
    </template>
    <template v-else-if="assessment">
      <div class="cv-tabs">
        <span class="cv-tag">{{ assessment.status }}</span><span
          >{{ dateTime(assessment.at) }} · {{ assessment.source }} · 模拟识别 v0.1</span
        >
      </div>
      <div class="cv-columns cv-equal">
        <section class="cv-panel cv-stack">
          <div class="cv-between">
            <h2>舌象与图像质量</h2>
            <span class="cv-tag">{{ assessment.quality }}</span>
          </div>
          <div v-if="assessment.sample !== null" class="cv-tabs">
            <button v-for="x in imageModes" :key="x" :aria-pressed="mode === x" @click="mode = x">
              {{ x }}
            </button>
          </div>
          <TongueSample v-if="assessment.sample !== null" :sample="assessment.sample" :mode="mode" />
          <p v-else class="cv-subtitle">本记录没有可归档的合成图像。</p>
          <RouterLink
            v-if="assessment.status === '需补采'"
            class="cv-link"
            :to="demoTo('capture', elder.id, undefined, { kind: assessment.kind })"
            >重新采集 →</RouterLink
          >
        </section>
        <section class="cv-panel cv-stack">
          <h2>结构化特征</h2>
          <p class="cv-subtitle">保留模拟原始输出。置信度用于标记特征输出，人工值单独记录。</p>
          <div v-for="(feature, i) in assessment.features" :key="feature.name" class="cv-feature-line">
            <b>{{ feature.name }}</b><span
              >{{ feature.value }} ·
              {{ feature.confidence === null ? '待核查' : '模拟置信度 ' + feature.confidence + '%' }}</span
            ><select
              v-if="app.canReview && assessment.status !== '已归档'"
              v-model="revised[i]"
              :aria-label="'修正' + feature.name"
            >
              <option>{{ feature.value }}</option>
              <option v-for="x in FEATURE_VALUES[i].filter((v) => v !== feature.value)" :key="x">
                {{ x }}
              </option></select
            ><b v-else-if="feature.revised">已修正 {{ feature.revised }}</b>
          </div>
        </section>
      </div>
      <div class="cv-columns cv-equal">
        <section class="cv-panel cv-stack">
          <h2>体质评分与简报</h2>
          <p>分数为九项独立模拟评分，量表作答与舌象特征分别展示。</p>
          <ScorePanel :scores="assessment.scores" />
          <details v-if="assessment.scores.length" class="cv-disclosure">
            <summary>查看演示量表作答</summary>
            <ul class="cv-list">
              <li v-for="(a, i) in assessment.answers" :key="i">
                {{ QUESTIONS[i] }}
                <b>{{ a === null ? '缺失' : ['无', '偶尔', '有时', '经常', '总是'][a] }}</b>
              </li>
            </ul>
          </details>
          <details class="cv-disclosure">
            <summary>查看综合报告依据</summary>
            <p>
              演示量表 v1、{{ assessment.quality }}舌象、健康档案与护理记录。{{
                assessment.note || '无额外问询记录。'
              }}
            </p>
            <p class="cv-subtitle">有冲突或缺失时交由审核员处理。</p>
          </details>
        </section>
        <section class="cv-panel cv-stack">
          <h2>专业审核（演示）</h2>
          <template v-if="assessment.status !== '已归档'">
            <label class="cv-field"
              ><span>审核或补采说明</span
              ><textarea
                v-model.trim="reviewNote"
                rows="3"
                maxlength="240"
                :disabled="!app.canReview"
              ></textarea>
            </label>
            <p v-if="!app.canReview" class="cv-proof">切换顶部演示角色为「审核员」即可复核。</p>
            <div class="cv-actions" v-else>
              <button class="cv-button" @click="review('需补采')">退回补采</button>
              <button class="cv-button" :disabled="assessment.status === '已审核'" @click="review('已审核')">
                确认审核</button
              ><button
                class="cv-button cv-primary"
                :disabled="assessment.status !== '已审核'"
                @click="review('已归档')"
              >
                归档评估
              </button>
            </div>
          </template>
          <p v-if="message" role="status" :class="error ? 'cv-alert' : 'cv-proof'">{{ message }}</p>
          <ul class="cv-list">
            <li v-for="(r, i) in assessment.reviews" :key="i">
              <span>{{ r.action }} · {{ dateTime(r.at) }}</span>
              <p>{{ r.note }}</p>
            </li>
          </ul>
          <p v-if="!assessment.reviews.length" class="cv-subtitle">暂无审核记录。</p>
          <RouterLink
            v-if="assessment.status === '已归档'"
            class="cv-link"
            :to="demoTo('health', elder.id, undefined, { tab: 'trends' })"
            >查看归档后的健康趋势 →</RouterLink
          >
        </section>
      </div>
    </template>
    <section v-else class="cv-panel">未找到这位长者对应的评估。</section>
  </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import { dateTime, FEATURE_VALUES, mockFeatures, QUESTIONS } from './fixtures';
import { useV2, recordKinds } from './service';
import { demoTo } from './nav';
import type { AssessmentKind, AssessmentStatus, Elder } from './types';
import ScorePanel from './ScorePanel.vue';
import TongueSample from './TongueSample.vue';
const props = defineProps<{ elder: Elder; entry: string }>();
const app = useV2(),
  route = useRoute(),
  router = useRouter();
const mobileCapture = route.query.mobile === '1';
const kinds: AssessmentKind[] = ['完整评估', '舌象观察', '日常记录'];
const kind = mobileCapture ? '日常记录' : (kinds.find((option) => option === route.query.kind) ?? kinds[0]);
const returnTo = mobileCapture
  ? demoTo('mobile', undefined, undefined, { tab: 'elders' })
  : demoTo('health', props.elder.id, undefined, kind === '日常记录' ? undefined : { tab: 'constitution' });
const previous = app.latestDraft(props.elder.id, kind);
const draft = ref({ ...previous, answers: [...previous.answers] });
const saved = ref(!!app.savedDraft(props.elder.id, kind));
const steps = computed(() =>
  draft.value.kind === '日常记录'
    ? ['选择记录', '日常信息']
    : draft.value.kind === '舌象观察'
      ? ['选择评估', '日常信息', '舌象采集', '结果预览']
      : ['选择评估', '日常信息', '舌象采集', '体质量表', '结果预览'],
);
const answered = computed(() => draft.value.answers.filter((x) => x !== null).length);
const message = ref(''),
  error = ref(false),
  dirty = ref(false),
  busy = ref(false),
  analyzed = ref(false),
  extracted = ref('');
const requiresFollowup = computed(() => /尿痛|发热|血尿|突然失禁/.test(draft.value.note));
const fileInput = ref<HTMLInputElement>(),
  photo = ref('');
const stepTitle = ref<HTMLElement>();
let timer: number | undefined;
const imageModes = ['原图', '舌体轮廓', '局部检测框'],
  mode = ref('原图'),
  reviewNote = ref(''),
  revised = ref<string[]>([]);
const assessment = computed(() => {
  const found = app.assessmentById(props.entry);
  return found?.elderId === props.elder.id ? found : undefined;
});
watch(
  assessment,
  (value) => {
    revised.value = value?.features.map((f) => f.revised || f.value) ?? [];
  },
  { immediate: true },
);
watch(
  () => [
    draft.value.at,
    draft.value.source,
    draft.value.recordKind,
    draft.value.value,
    draft.value.unit,
    draft.value.note,
    ...draft.value.answers,
    draft.value.sample,
    draft.value.quality,
  ],
  () => {
    dirty.value = true;
    clearAnalysis();
  },
  { flush: 'sync' },
);
function status(text: string, isError = false) {
  message.value = text;
  error.value = isError;
}
function selectKind(event: Event) {
  const select = event.target as HTMLSelectElement;
  const option = kinds.find((value) => value === select.value);
  if (!option || option === kind) return;
  if (dirty.value && !window.confirm('切换类型会丢失当前未保存的修改，继续？')) {
    select.value = kind;
    return;
  }
  dirty.value = false;
  void router.replace(demoTo('capture', props.elder.id, undefined, { kind: option }));
}
async function gotoStep(step: number) {
  draft.value.step = step;
  clearAnalysis();
  status('');
  await nextTick();
  stepTitle.value?.focus();
}
function next() {
  if (!draft.value.at || !Number.isFinite(Date.parse(draft.value.at + '+08:00'))) {
    status('请选择有效的采集时间。', true);
    return;
  }
  if (steps.value[draft.value.step] === '体质量表' && answered.value !== QUESTIONS.length) {
    status('体质量表还有未填写的项目。', true);
    return;
  }
  void gotoStep(draft.value.step + 1);
}
function normalizeValue() {
  if (String(draft.value.value) === '') draft.value.value = null;
}
function saveDraft() {
  normalizeValue();
  app.saveDraft(props.elder.id, draft.value);
  dirty.value = false;
  saved.value = true;
  status('结构化演示草稿已保存。自由文本与临时图像在刷新后清除。');
}
function cancelDraft() {
  if ((dirty.value || saved.value) && !window.confirm('取消并清除本次草稿？')) return;
  if (saved.value) app.dropDraft(props.elder.id, kind);
  dirty.value = false;
  void router.push(returnTo);
}
const canLeave = () => !dirty.value || window.confirm('离开会丢失未保存的内容，继续？');
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
function finish() {
  if (!draft.value.at || !Number.isFinite(Date.parse(draft.value.at + '+08:00'))) {
    status('请选择有效的采集时间。', true);
    return;
  }
  if (draft.value.kind === '日常记录') {
    normalizeValue();
    if (draft.value.value !== null && (!Number.isFinite(draft.value.value) || draft.value.value < 0)) {
      status('请填写有效数值。', true);
      return;
    }
    if (draft.value.value === null && !draft.value.note) {
      status('请填写观察内容或数值。', true);
      return;
    }
    app.addObservation(props.elder.id, draft.value);
    dirty.value = false;
    void router.push(mobileCapture ? returnTo : demoTo('health', props.elder.id));
    return;
  }
  if (draft.value.kind === '完整评估' && answered.value !== QUESTIONS.length) {
    status('请完成体质量表。', true);
    return;
  }
  const row = app.createAssessment(props.elder.id, draft.value);
  if (row) {
    dirty.value = false;
    void router.push(demoTo('assessment', props.elder.id, row.id));
  }
}
function releasePhoto() {
  if (photo.value) URL.revokeObjectURL(photo.value);
  photo.value = '';
}
function removePhoto() {
  releasePhoto();
  if (fileInput.value) fileInput.value.value = '';
  draft.value.sample = null;
  draft.value.quality = '未评估';
}
function selectSample(n: number) {
  removePhoto();
  draft.value.sample = n;
  draft.value.quality = '合格';
  status('');
}
function previewFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    input.value = '';
    status('请选择 12 MB 以内的 JPG、PNG 或 WebP 测试图。', true);
    return;
  }
  releasePhoto();
  draft.value.sample = null;
  draft.value.quality = '未评估';
  photo.value = URL.createObjectURL(file);
  dirty.value = true;
  status('测试图仅供临时预览。模拟特征需要选择内置样本。');
}
function onPhotoError() {
  removePhoto();
  status('图片无法预览，请重新选择测试图。', true);
}
function extract() {
  if (draft.value.note.includes('辅助如厕')) {
    draft.value.recordKind = '如厕';
    draft.value.value = 1;
    draft.value.unit = '次';
    extracted.value = '识别到演示示例「辅助如厕一次」，请核对后保存。';
  } else extracted.value = '没有匹配到示例，请手工填写结构化字段。';
}
function clearAnalysis() {
  window.clearTimeout(timer);
  busy.value = false;
  analyzed.value = false;
}
function analyze() {
  busy.value = true;
  analyzed.value = false;
  timer = window.setTimeout(() => {
    analyzed.value = true;
    busy.value = false;
  }, 280);
}
function review(target: AssessmentStatus) {
  if (target === '需补采' && !reviewNote.value) {
    status('请填写补采说明。', true);
    return;
  }
  if (
    target === '已审核' &&
    assessment.value?.features.some((f, i) => (f.revised || f.value) !== revised.value[i]) &&
    !reviewNote.value
  ) {
    status('请填写特征修订理由。', true);
    return;
  }
  const result = app.review(props.entry, target, reviewNote.value, revised.value);
  status(result || '审核记录已保存。', !!result);
  if (!result) reviewNote.value = '';
}
onBeforeUnmount(() => {
  releasePhoto();
  window.clearTimeout(timer);
});
</script>
<style scoped>
.cv-preview-photo {
  max-height: 285px;
  width: 100%;
  object-fit: contain;
  background: #f7efe5;
  border-radius: 12px;
}
.cv-feature-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px 13px;
  padding: 5px 0;
  border-bottom: 1px solid var(--cv-line);
}
.cv-feature-line span {
  color: var(--cv-muted);
}
.cv-tabs :disabled {
  opacity: 0.55;
  cursor: default;
}
.cv-panel progress {
  accent-color: var(--cv-green);
}
</style>
