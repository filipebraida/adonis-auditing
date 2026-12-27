<script setup lang="ts">
import { changes, type DemoRow } from './client'

defineProps<{ row: DemoRow }>()
</script>

<template>
  <li class="demo-row" data-row>
    <div class="demo-who">
      <span class="demo-event" data-event>{{ row.event }}</span>
      <span>{{ row.user }}</span>
      <span class="demo-ip">{{ row.metadata.ip_address }}</span>
    </div>
    <dl>
      <div v-for="change in changes(row)" :key="change.field">
        <dt>{{ change.field }}</dt>
        <dd>
          <template v-if="row.old">
            <span>{{ change.old }}</span>
            <span aria-label="became"> → </span>
          </template>
          <span class="demo-new">{{ change.new }}</span>
        </dd>
      </div>
    </dl>
  </li>
</template>
