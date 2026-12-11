
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import Vant from 'vant';
import 'vant/lib/index.css';
import './styles/theme.css';
import App from './App.vue';
import router from './router';
import { configureApiSession } from './api';
import { useAuthStore } from './stores/auth';

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
const auth = useAuthStore(pinia);
configureApiSession({
  getToken: () => auth.token,
  onUnauthorized: () => {
    auth.clear();
    const current = router.currentRoute.value;
    if (current.name && !current.meta.public) {
      void router.replace({ name: 'login', query: { redirect: current.fullPath } });
    }
  },
});
app.use(router);
app.use(Vant);
app.mount('#app');
