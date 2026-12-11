<template>
  <label class="person-picker"
    >当前长者
    <select
      :value="value || ''"
      :disabled="!people.length"
      @change="emit('select', ($event.target as HTMLSelectElement).value)"
    >
      <option v-if="!value" value="" disabled>{{ placeholder }}</option>
      <option v-for="person in people" :key="person.id" :value="person.id">
        {{ person.name }}{{ person.bedLabel ? ' · ' + person.bedLabel : '' }}
      </option>
    </select>
  </label>
</template>
<script setup lang="ts">
import type { ElderDto } from '@carelink/shared-types';
defineProps<{ people: ElderDto[]; value?: string; placeholder: string }>();
const emit = defineEmits<{ select: [id: string] }>();
</script>
<style scoped>
.person-picker {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--cl-muted);
  font-size: 13px;
}
select {
  max-width: min(220px, 100%);
  min-height: 36px;
  border: 0;
  border-bottom: 1px solid #a39a83;
  border-radius: 0;
  color: var(--cl-text);
  background: transparent;
  font: inherit;
  font-weight: 650;
}
</style>
