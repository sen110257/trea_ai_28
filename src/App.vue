<template>
  <div class="min-h-screen w-full">
    <header class="glass-card m-4 md:m-6 p-4 md:p-6 animate-slide-down">
      <div class="flex items-center justify-between">
        <router-link to="/" class="flex items-center gap-3 group">
          <div class="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold text-lg md:text-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
            FC
          </div>
          <div class="hidden sm:block">
            <h1 class="text-lg md:text-xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
              文件格式转换工具
            </h1>
            <p class="text-xs md:text-sm text-gray-500">纯前端本地处理 · 保护隐私</p>
          </div>
        </router-link>
        
        <nav class="flex items-center gap-2 md:gap-4">
          <router-link 
            v-slot="{ isActive, navigate }" 
            to="/"
          >
            <button 
              @click="navigate"
              :class="isActive ? 'btn-primary' : 'btn-secondary'"
              class="px-3 md:px-4 py-2 text-sm md:text-base"
            >
              <span class="hidden md:inline">首页</span>
              <span class="md:hidden">🏠</span>
            </button>
          </router-link>
          
          <router-link 
            v-slot="{ isActive, navigate }" 
            to="/history"
          >
            <button 
              @click="navigate"
              :class="isActive ? 'btn-primary' : 'btn-secondary'"
              class="px-3 md:px-4 py-2 text-sm md:text-base"
            >
              <span class="hidden md:inline">历史记录</span>
              <span class="md:hidden">📋</span>
            </button>
          </router-link>
        </nav>
      </div>
    </header>
    
    <main class="px-4 md:px-6 pb-8">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    
    <footer class="text-center py-6 text-gray-500 text-sm">
      <p>✨ 纯前端本地处理 · 不上传服务器 · 保护您的隐私</p>
    </footer>
  </div>
</template>

<script setup>
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
