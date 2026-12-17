<template>
  <div class="d-flex flex-column align-center justify-center text-center" style="min-height:60vh" data-testid="page-403">
    <v-icon size="96" color="error">mdi-shield-lock</v-icon>
    <div class="text-h2 font-weight-bold mt-4">403</div>
    <div class="text-h6 mt-2">คุณไม่มีสิทธิ์เข้าถึงหน้านี้</div>
    <div class="text-body-2 text-medium-emphasis mt-1">หน้า <code>{{ route.query.from }}</code> สำหรับบทบาทอื่นเท่านั้น (บทบาทของคุณ: {{ ROLE_LABEL[role] }})</div>
    <v-btn color="primary" class="mt-6" to="/" prepend-icon="mdi-home">กลับหน้าหลัก</v-btn>
  </div>
</template>
<script setup>
const route = useRoute()
const { role } = useAuth()
</script>
