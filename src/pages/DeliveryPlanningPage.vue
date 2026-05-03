<script setup>
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import { customerAllocations, loadPlan, selectOptions } from '../data/system'

const loadColumns = [
  { key: 'product', label: 'Product', type: 'strong' },
  { key: 'plannedQty', label: 'Planned Qty', align: 'right' },
  { key: 'actualLoaded', label: 'Actual Loaded', align: 'right' },
  { key: 'actions', label: 'Action', type: 'actions', align: 'center' },
]

const allocationColumns = [
  { key: 'customer', label: 'Customer', type: 'strong' },
  { key: 'product', label: 'Product' },
  { key: 'qty', label: 'Qty', align: 'right' },
  { key: 'expectedPrice', label: 'Exp. Price', align: 'right' },
  { key: 'expectedAmount', label: 'Exp. Amount', align: 'right' },
]
</script>

<template>
  <PageHeader
    title="Manual Delivery Planning"
    description="Plan vehicle loads and customer allocations for delivery execution."
    :actions="[
      { label: 'Save Plan', variant: 'secondary', icon: 'save' },
      { label: 'Dispatch', variant: 'primary', icon: 'local_shipping' },
    ]"
  />

  <section class="form-layout form-layout--wide">
    <div class="stack">
      <article class="panel">
        <div class="form-grid">
          <FormField label="Delivery Date" type="date" model-value="2024-11-12" />
          <FormField label="Vehicle" type="select" :options="selectOptions.vehicle" />
          <FormField label="Driver" type="select" :options="selectOptions.driver" />
          <FormField label="Delivery Area" type="select" :options="[{ value: 'nw', label: 'Northwest District (NW-10)' }, { value: 'dt', label: 'Downtown Core (DT-01)' }]" />
        </div>
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Product Load Plan</h2>
          <BaseButton variant="secondary" icon="add">Add Product</BaseButton>
        </div>
        <DataTable :columns="loadColumns" :rows="loadPlan" />
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Customer Allocation</h2>
          <BaseButton variant="secondary" icon="add">Add Allocation</BaseButton>
        </div>
        <DataTable :columns="allocationColumns" :rows="customerAllocations" />
      </article>
    </div>

    <aside class="summary-card">
      <h2>Plan Summary</h2>
      <dl>
        <div><dt>Vehicle</dt><dd>VH-402</dd></div>
        <div><dt>Stops</dt><dd>18</dd></div>
        <div><dt>Planned Units</dt><dd>274</dd></div>
        <div class="summary-card__total"><dt>Expected Revenue</dt><dd>$28,450</dd></div>
      </dl>
      <BaseButton variant="primary" icon="route" full-width>Optimize Route</BaseButton>
    </aside>
  </section>
</template>
