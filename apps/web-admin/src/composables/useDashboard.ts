import { onMounted, ref } from 'vue';
import { fetchDashboard, type DashboardData } from '@/api/analytics';
import { useCareSocket } from './useCareSocket';

export function useDashboard() {
  const data = ref<DashboardData | null>(null);
  const connected = ref(false);
  const loading = ref(false);
  const error = ref('');
  let pending = false;

  async function refresh() {
    if (loading.value) {
      pending = true;
      return;
    }
    loading.value = true;
    try {
      do {
        pending = false;
        try {
          const response = await fetchDashboard();
          data.value = response.data;
          error.value = '';
        } catch (cause) {
          error.value = (cause as Error).message || '暂时无法获取照护数据';
        }
      } while (pending);
    } finally {
      loading.value = false;
    }
  }

  onMounted(refresh);
  useCareSocket((socket) => {
    socket.on('connect', () => {
      connected.value = true;
    });
    socket.on('disconnect', () => {
      connected.value = false;
    });
    socket.on('event:created', refresh);
    socket.on('dashboard:refresh', refresh);
    socket.on('device:offline', refresh);
  });

  return { data, connected, loading, error, refresh };
}
