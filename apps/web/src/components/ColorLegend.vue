<script setup lang="ts">
defineProps<{ items: { label: string; color: string }[] }>()
</script>

<template>
  <ul class="muted">
    <li v-for="item in items" :key="item.label">
      <span :style="{ background: item.color }" />{{ item.label }}
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 14px;
}
li {
  display: flex;
  align-items: center;
  gap: 6px;
}
span {
  width: 14px;
  height: 14px;
  border-radius: 50%;
}
</style>
