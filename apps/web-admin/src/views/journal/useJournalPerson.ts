import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { ElderDto } from '@carelink/shared-types';
import { fetchElders } from '@/api/elders';

export function useJournalPerson() {
  const route = useRoute();
  const router = useRouter();
  const elders = ref<ElderDto[]>([]);
  const loading = ref(true);
  const error = ref('');
  const elder = computed(() => {
    if (route.query.elder) return elders.value.find((e) => e.id === route.query.elder);
    return elders.value[0];
  });
  async function load() {
    loading.value = true;
    try {
      elders.value = (await fetchElders()).data.filter((e) => e.status === 'IN_CARE');
      error.value = '';
    } catch {
      error.value = '暂时无法读取在护长者名单。';
    } finally {
      loading.value = false;
    }
  }
  function select(id: string) {
    void router.replace({ query: { ...route.query, elder: id } });
  }
  onMounted(load);
  return { elder, elders, loading, error, load, select };
}
