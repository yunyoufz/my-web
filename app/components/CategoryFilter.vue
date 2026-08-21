<script setup lang="ts">
interface Cat { id: number; name: string; parent_id?: number | null }
defineProps<{ categories: Cat[]; modelValue: number | null }>()
defineEmits<{ (e: 'update:modelValue', v: number | null): void }>()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button
      class="px-4 py-2 rounded-xl text-sm border transition"
      :class="modelValue === null ? 'bg-primary-blue/80 text-white border-transparent' : 'border-white/15 text-muted hover:border-primary-cyan/50'"
      @click="$emit('update:modelValue', null)"
    >
      全部
    </button>
    <button
      v-for="c in categories"
      :key="c.id"
      class="px-4 py-2 rounded-xl text-sm border transition"
      :class="modelValue === c.id ? 'bg-primary-blue/80 text-white border-transparent' : 'border-white/15 text-muted hover:border-primary-cyan/50'"
      @click="$emit('update:modelValue', c.id)"
    >
      {{ c.name }}
    </button>
  </div>
</template>
