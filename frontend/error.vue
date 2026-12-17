<template>
  <v-app><v-main class="d-flex align-center justify-center text-center" style="min-height:100vh">
    <div><div class="text-h3 font-weight-bold">{{ error?.statusCode || 'Error' }}</div>
      <div class="my-3">{{ error?.statusCode === 404 ? 'ไม่พบหน้าที่ต้องการ' : 'เกิดข้อผิดพลาด' }}</div>
      <v-btn color="primary" @click="clearError({ redirect: '/' })">กลับหน้าหลัก</v-btn></div>
  </v-main></v-app>
</template>
<script setup>defineProps({ error: Object })</script>
