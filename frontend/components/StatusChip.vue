<template>
  <v-chip :color="s.color" size="small" variant="tonal" :prepend-icon="s.icon" :data-status="status" class="font-weight-medium">
    {{ s.label }}
  </v-chip>
</template>
<script setup>
const props = defineProps({ status: { type: String, default: '' } })
const s = computed(() => STATUS[props.status] || { color: 'grey', label: props.status || '-', icon: 'mdi-help' })
</script>
