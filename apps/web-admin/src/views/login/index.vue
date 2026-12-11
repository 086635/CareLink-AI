<template>
  <main class="login-page">
    <section class="photo-panel">
      <img :src="carePhoto" alt="" fetchpriority="high" />
      <div class="photo-caption">
        <strong>日常有人照应</strong>
        <p>长者健康手记</p>
      </div>
    </section>
    <section class="login-side">
      <div class="login-card">
        <BrandLockup />
        <h1>翻开照护手记</h1>
        <p class="login-intro">请使用机构分配的账号登录。</p>
        <el-form :model="form" label-position="top" @submit.prevent="onLogin">
          <el-form-item label="账号">
            <el-input
              v-model="form.account"
              placeholder="请输入账号"
              size="large"
              autocomplete="username"
              :prefix-icon="User"
            />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              autocomplete="current-password"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>
          <p v-if="error" class="error-message" role="alert">{{ error }}</p>
          <el-button type="primary" size="large" class="login-btn" :loading="loading" native-type="submit"
            >登 录</el-button
          >
        </el-form>
        <p class="demo-entry"><RouterLink to="/demo">体验 V2 照护总览（演示） ↗</RouterLink></p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Lock, User } from '@element-plus/icons-vue';
import carePhoto from '@/assets/courtyard.webp';
import BrandLockup from '@/components/BrandLockup.vue';
import { useAuthStore } from '@/stores/auth';

const form = reactive({ account: '', password: '' });
const loading = ref(false);
const error = ref('');
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

async function onLogin() {
  if (loading.value) return;
  if (!form.account || !form.password) {
    error.value = '请输入账号和密码';
    return;
  }
  error.value = '';
  loading.value = true;
  try {
    await auth.login(form.account, form.password);
    const redirect = (route.query.redirect as string) ?? '/dashboard';
    void router.push(redirect);
  } catch (cause) {
    error.value = (cause as Error).message || '登录失败';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.demo-entry {
  margin: 16px 0 0;
  text-align: center;
}
.demo-entry a {
  color: var(--cl-green);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.login-page {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  min-height: 100dvh;
  background: var(--cl-paper);
}
.photo-panel {
  position: relative;
  min-height: 100%;
  overflow: hidden;
  isolation: isolate;
  background: #415643;
}
.photo-panel img,
.photo-panel::after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.photo-panel img {
  object-fit: cover;
  object-position: 50% 42%;
  z-index: -2;
}
.photo-panel::after {
  content: '';
  z-index: -1;
  background: linear-gradient(180deg, transparent 53%, #223a2de8 100%);
}
.photo-caption {
  position: absolute;
  left: clamp(26px, 5vw, 68px);
  bottom: clamp(30px, 7vh, 72px);
  color: white;
}
.photo-caption strong {
  font-size: clamp(32px, 4.4vw, 58px);
  font-weight: 750;
  letter-spacing: -0.04em;
}
.photo-caption p {
  margin: 5px 0 0;
  color: #e5edf7;
  font-size: 16px;
  letter-spacing: 0.06em;
}
.login-side {
  display: grid;
  place-items: center;
  padding: clamp(20px, 5vw, 68px);
}
.login-card {
  width: min(100%, 460px);
  padding: clamp(24px, 4vw, 46px);
  border-top: 3px solid var(--cl-primary);
  background: var(--cl-surface);
}
h1 {
  margin: 32px 0 4px;
  font:700 clamp(32px, 3vw, 44px)/1.3 var(--cl-serif);
  letter-spacing: -0.04em;
}
.login-intro {
  margin: 0 0 25px;
  color: var(--cl-muted);
}
.login-btn {
  width: 100%;
  min-height: 44px;
  margin-top: 5px;
}
.error-message {
  color: var(--cl-red);
  margin: -4px 0 10px;
}

@media (max-width: 740px) {
  .login-page {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 210px auto;
  }
  .photo-panel img {
    object-position: 50% 43%;
  }
  .photo-caption {
    bottom: 20px;
  }
  .photo-caption strong {
    font-size: 26px;
  }
  .photo-caption p {
    font-size: 13px;
  }
  .login-side {
    align-items: start;
  }
}
</style>
