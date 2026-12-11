import { onMounted, onUnmounted } from 'vue';
import { createSocket, type ServerSocket } from '@carelink/api-client';
import { useAuthStore } from '@/stores/auth';

export function useCareSocket(subscribe: (socket: ServerSocket) => void) {
  const auth = useAuthStore();
  let socket: ServerSocket | undefined;

  onMounted(() => {
    socket = createSocket(() => auth.token);
    subscribe(socket);
    socket.connect();
  });

  onUnmounted(() => {
    socket?.disconnect();
  });
}
