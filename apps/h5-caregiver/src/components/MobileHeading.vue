<template>
  <header class="heading">
    <button v-if="backTo" class="back" type="button" aria-label="返回" @click="router.push(backTo)">
      <van-icon name="arrow-left" />
    </button>
    <div>
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

defineProps<{ title: string; description?: string; backTo?: string }>();
const router = useRouter();
</script>

<style scoped>
.heading {
  display: flex;
  align-items: start;
  gap: 10px;
  margin-bottom: 19px;
}
h1 {
  margin: 0;
  font-family: var(--care-serif);
  font-size: 31px;
  line-height: 1.25;
  letter-spacing: -0.045em;
}
p {
  margin: 6px 0 0;
  color: var(--care-muted);
  font-size: 13px;
}
.back {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
  border-radius: 9px;
  border: 1px solid var(--care-line);
  background: white;
  color: var(--care-text);
  cursor: pointer;
  font-size: 17px;
}
</style>
