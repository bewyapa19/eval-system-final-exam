<template>
  <v-app>
    <v-main class="d-flex align-center justify-center" style="min-height:100vh;background:linear-gradient(135deg,#1e5aa8 0%,#0d2f5c 100%)">
      <slot />
    </v-main>
    <v-snackbar v-model="toast.show" :color="toast.color" location="top" :timeout="3500">{{ toast.text }}</v-snackbar>
  </v-app>
</template>
<script setup>
const { toast } = useToast()
</script>
