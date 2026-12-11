import { ref, watch, onScopeDispose, type Ref } from 'vue';
import type { ElderDto, ElderPatternDto } from '@carelink/shared-types';
import { fetchElderPatterns } from '@/api/ai';
import { useAuthStore } from '@/stores/auth';

export function useCareWindow(elder: Readonly<Ref<ElderDto | undefined>>) {
  const auth = useAuthStore(),
    patterns = ref<ElderPatternDto>(),
    error = ref(''),
    loading = ref(false);
  let request = 0;
  async function load() {
    const seq = ++request;
    patterns.value = undefined;
    error.value = '';
    loading.value = false;
    if (!elder.value || auth.role === 'CG') return;
    loading.value = true;
    try {
      const result = await fetchElderPatterns(elder.value.id, 7);
      if (seq === request) patterns.value = result.data;
    } catch {
      if (seq === request) error.value = '暂时无法读取照护时段。';
    } finally {
      if (seq === request) loading.value = false;
    }
  }
  watch(() => elder.value?.id, load, { immediate: true });
  onScopeDispose(() => {
    request++;
  });
  return { patterns, error, loading, load };
}
export function slotLabel(slot: string) {
  return slot
    .split('-')
    .map((hour) => hour + ':00')
    .join('–');
}
