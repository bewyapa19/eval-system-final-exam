<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" :width="270" class="no-print">
      <div class="pa-4 d-flex align-center ga-2">
        <v-icon color="primary" size="32">mdi-school</v-icon>
        <div>
          <div class="text-subtitle-1 font-weight-bold">ระบบประเมินบุคลากร</div>
          <div class="text-caption text-medium-emphasis">Personnel Evaluation</div>
        </div>
      </div>
      <v-divider />
      <v-list density="compact" nav data-testid="main-menu">
        <template v-for="(m, i) in menu" :key="i">
          <v-list-subheader v-if="m.header">{{ m.header }}</v-list-subheader>
          <v-list-item v-else :to="m.to" :prepend-icon="m.icon" :title="m.title" :exact="m.to === '/'" color="primary" />
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar flat border class="no-print">
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-app-bar-title class="text-body-1">{{ route.meta.title || '' }}</v-app-bar-title>
      <template #append>
        <v-chip :color="roleColor" variant="flat" size="small" class="mr-2" data-testid="role-chip">
          <v-icon start>mdi-shield-account</v-icon>{{ ROLE_LABEL[user?.role] }}
        </v-chip>
        <span class="text-body-2 mr-2 d-none d-sm-inline">{{ user?.name_th }}</span>
        <v-btn icon="mdi-logout" variant="text" title="ออกจากระบบ" data-testid="logout" @click="onLogout" />
      </template>
    </v-app-bar>

    <v-main class="bg-grey-lighten-4">
      <v-container fluid class="pa-4 pa-md-6">
        <slot />
      </v-container>
    </v-main>

    <v-snackbar v-model="toast.show" :color="toast.color" location="top right" :timeout="3500" data-testid="toast">
      {{ toast.text }}
    </v-snackbar>
  </v-app>
</template>

<script setup>
const route = useRoute()
const { user, logout } = useAuth()
const menu = useMenu()
const { toast } = useToast()
const drawer = ref(true)
const roleColor = computed(() => ({ admin: 'deep-purple', evaluator: 'primary', evaluatee: 'teal' })[user.value?.role] || 'grey')

function onLogout() {
  logout()
  navigateTo('/login')
}
</script>
