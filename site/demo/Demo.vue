<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'

import AuditRow from './AuditRow.vue'
import { createDemo, type DemoRow } from './client'
import { highlight } from './motion'
import recorded from './record.json'
import './demo.css'

const rows = recorded as DemoRow[]
const demo = createDemo(rows)
const list = useTemplateRef<HTMLElement>('list')

defineExpose({
  async run() {
    demo.run()
    if (demo.shown.length === 1) return
    await nextTick()
    highlight(list.value?.querySelector('[data-row]'))
  },
})
</script>

<template>
  <div class="demo" data-demo>
    <div class="demo-bar">Customer 1</div>
    <ul ref="list" role="list" aria-live="polite">
      <AuditRow v-for="row in demo.shown" :key="row.event" :row="row" />
      <!-- Keeps the place of the update, so that the page does not jump. -->
      <AuditRow
        v-if="demo.shown.length === 1"
        :row="rows[1]"
        class="demo-room"
        aria-hidden="true"
      />
    </ul>
  </div>
</template>
