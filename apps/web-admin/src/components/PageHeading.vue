<template>
  <header class="page-heading">
    <div>
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string; description?: string }>();
</script>

<style scoped>
.page-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  min-width: 0;
}
h1 {
  margin: 0;
  font-family: var(--cl-serif);
  font-size: clamp(28px, 3.5vw, 42px);
  font-weight: 750;
  letter-spacing: -0.035em;
  line-height: 1.26;
  overflow-wrap: anywhere;
}
p {
  margin: 7px 0 0;
  color: var(--cl-muted);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
