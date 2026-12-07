<script setup lang="ts">
import overview from './diagram-overview.svg?raw';
import tabs from './diagram-tabs.svg?raw';

const props = defineProps<{ name: 'overview' | 'tabs' }>();
const svg = { overview, tabs }[props.name];
</script>

<template>
  <figure class="busly-diagram" v-html="svg" />
</template>
