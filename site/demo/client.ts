import { reactive } from 'vue'

/** A row of `audits`, as `bin/record_demo.ts` read it back. */
export interface DemoRow {
  event: string
  user: string
  old: Record<string, unknown> | null
  new: Record<string, unknown> | null
  metadata: Record<string, unknown>
}

/** The rows on screen, the newest first: a run adds the update, and the next one starts over. */
export function createDemo([created, updated]: DemoRow[]) {
  const demo = reactive({
    shown: [created],
    run() {
      demo.shown = demo.shown.length === 1 ? [updated, created] : [created]
    },
  })
  return demo
}

export function changes(row: DemoRow): { field: string; old: unknown; new: unknown }[] {
  return Object.keys({ ...row.old, ...row.new }).map((field) => ({
    field,
    old: row.old?.[field],
    new: row.new?.[field],
  }))
}
