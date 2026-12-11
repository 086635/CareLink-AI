
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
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
app.use(ElementPlus, { locale: zhCn });
app.mount('#app');
