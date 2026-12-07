<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{ labels: string[] }>();
const active = ref(0);
const root = ref<HTMLElement>();

const select = (i: number) => {
  active.value = i;
  // don't keep a hidden video playing
  root.value?.querySelectorAll('video').forEach((v) => v.pause());
};
</script>

<template>
  <div ref="root" class="home-tabs">
    <div class="home-tabs-list" role="tablist">
      <button
        v-for="(label, i) in props.labels"
        :key="label"
        type="button"
        role="tab"
        class="home-tabs-tab"
        :class="{ active: active === i }"
        :aria-selected="active === i"
        @click="select(i)"
      >
        {{ label }}
      </button>
    </div>
    <div v-for="(_, i) in props.labels" v-show="active === i" :key="i" role="tabpanel" class="home-tabs-panel">
      <slot :name="`tab-${i}`" />
    </div>
  </div>
</template>
