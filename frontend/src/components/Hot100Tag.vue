<script setup lang="ts">
defineProps<{onlyTop?:boolean}>()
</script>
<template>
 <span class="aHot100" :class="{included:!onlyTop}">{{onlyTop?'非hot100':'hot100'}}</span>
</template>
