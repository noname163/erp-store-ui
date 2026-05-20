<script setup>
import IconSymbol from './IconSymbol.vue'
import StatusBadge from './StatusBadge.vue'

defineProps({
  columns: {
    type: Array,
    required: true,
  },
  rows: {
    type: Array,
    required: true,
  },
  emptyText: {
    type: String,
    default: 'No records found.',
  },
  rowActions: {
    type: Array,
    default: () => [
      { name: 'edit', icon: 'edit', label: 'Edit' },
      { name: 'more', icon: 'more_vert', label: 'More actions' },
    ],
  },
})

const emit = defineEmits(['row-action', 'row-click'])
</script>

<template>
  <section class="table-card">
    <div class="table-scroll">
      <table class="data-table">
        <thead>
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              :class="{
                'data-table__right': column.align === 'right',
                'data-table__center': column.align === 'center',
              }"
            >
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id" class="data-table__row--clickable" @click="emit('row-click', row)">
            <td
              v-for="column in columns"
              :key="column.key"
              :class="{
                'data-table__right': column.align === 'right',
                'data-table__center': column.align === 'center',
                'data-table__code': column.type === 'code',
              }"
            >
              <StatusBadge v-if="column.type === 'status'" :status="row[column.key]" />
              <strong v-else-if="column.type === 'strong'" class="table-strong">{{ row[column.key] }}</strong>
              <div v-else-if="column.type === 'actions'" class="row-actions">
                <button
                  v-for="action in rowActions"
                  :key="action.name"
                  class="icon-button"
                  type="button"
                  :aria-label="`${action.label} ${row.name || row.id}`"
                  @click.stop="emit('row-action', { action: action.name, row })"
                >
                  <IconSymbol :name="action.icon" size="20" />
                </button>
              </div>
              <span v-else>{{ row[column.key] }}</span>
            </td>
          </tr>
          <tr v-if="rows.length === 0">
            <td class="empty-state" :colspan="columns.length">{{ emptyText }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.data-table__row--clickable {
  transition: background-color 120ms ease;
}
.data-table__row--clickable:hover {
  cursor: pointer;
  background-color: rgba(0, 0, 0, 0.03);
}
</style>
