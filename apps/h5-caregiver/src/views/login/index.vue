<template>
  <main class="login-shell">
    <div class="login-banner">
      <MobileBrand />
      <h1>翻开护理手记</h1>
      <p>查看待办、登记护理和交接班。</p>
    </div>
    <div class="login-form mobile-surface">
      <p>请使用机构分配的账号登录。</p>
      <van-form @submit="onLogin">
        <van-field
          v-model="account"
          name="account"
          label="账号"
          placeholder="请输入账号"
          autocomplete="username"
          :rules="[{ required: true, message: '请输入账号' }]"
        />
        <van-field
          v-model="password"
          type="password"
          name="password"
          label="密码"
          placeholder="请输入密码"
          autocomplete="current-password"
          :rules="[{ required: true, message: '请输入密码' }]"
        />
        <p v-if="error" class="login-error" role="alert">{{ error }}</p>
        <van-button block type="primary" native-type="submit" :loading="loading">登 录</van-button>
      </van-form>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MobileBrand from '@/components/MobileBrand.vue';
import { useAuthStore } from '@/stores/auth';

const account = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

async function onLogin() {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    await auth.login(account.value, password.value);
    const redirect = (route.query.redirect as string) ?? '/todo';
    void router.push(redirect);
  } catch (cause) {
    error.value = (cause as Error).message || '登录失败';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-shell {
  min-height: 100dvh;
  max-width: var(--care-width);
  margin: auto;
  background: var(--care-canvas);
}
.login-banner {
  padding: clamp(24px, 7dvh, 70px) 24px 56px;
  background: linear-gradient(90deg,#f2ead5 35%,#f2ead5ed 50%,#f2ead522),url('@/assets/courtyard.webp') center 32% / cover;
}
h1 {
  margin: 22px 0 3px;
  font-size: 31px;
  letter-spacing: -0.04em;
}
p {
  margin: 0;
  color: var(--care-muted);
}
.login-form {
  position: relative;
  margin: -31px 16px 0;
  padding: 20px 16px;
  box-shadow: 0 9px 35px #214b8010;
}
.login-form > p {
  margin: 0 0 14px;
  font-size: 14px;
}
.login-form :deep(.van-field) {
  margin-bottom: 12px;
  border: 1px solid var(--care-line);
  border-radius: 8px;
}
.login-form :deep(.van-field__label) {
  width: 52px;
}
.login-form :deep(.van-field::after) {
  display: none;
}
.login-form :deep(.van-button) {
  margin-top: 18px;
  border-radius: 10px;
  font-weight: 700;
}
.login-error {
  color: var(--care-danger);
  font-size: 13px;
}
</style>
