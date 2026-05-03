<script setup>
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import { orderItems, selectOptions } from '../data/system'

const columns = [
  { key: 'product', label: 'Product', type: 'strong' },
  { key: 'quantity', label: 'Quantity', align: 'right' },
  { key: 'unitPrice', label: 'Unit Price', align: 'right' },
  { key: 'lineAmount', label: 'Line Amount', align: 'right' },
  { key: 'actions', label: '', type: 'actions', align: 'center' },
]
</script>

<template>
  <PageHeader
    title="Create New Order"
    description="Build a customer order with line items, pricing, and fulfillment notes."
    :actions="[
      { label: 'Save Draft', variant: 'secondary', icon: 'draft' },
      { label: 'Submit Order', variant: 'primary', icon: 'check' },
    ]"
  />

  <section class="form-layout form-layout--wide">
    <div class="stack">
      <article class="panel">
        <div class="panel__header">
          <h2>Order Details</h2>
        </div>
        <div class="form-grid">
          <FormField label="Customer" type="select" :options="selectOptions.customers" />
          <FormField label="Order Date" type="date" model-value="2024-10-24" />
          <FormField label="Reference Number" model-value="PO-94821" />
          <FormField label="Payment Terms" type="select" :options="selectOptions.paymentTerms" />
        </div>
      </article>

      <article class="panel">
        <div class="panel__header">
          <h2>Order Items</h2>
          <BaseButton variant="secondary" icon="add">Add Item</BaseButton>
        </div>
        <DataTable :columns="columns" :rows="orderItems" />
      </article>

      <article class="panel">
        <FormField label="Internal Notes" type="textarea" placeholder="Add private notes for fulfillment team..." />
      </article>
    </div>

    <aside class="summary-card">
      <h2>Order Summary</h2>
      <dl>
        <div><dt>Subtotal</dt><dd>$4,319.88</dd></div>
        <div><dt>Tax</dt><dd>$345.59</dd></div>
        <div><dt>Shipping</dt><dd>$120.00</dd></div>
        <div class="summary-card__total"><dt>Total</dt><dd>$4,785.47</dd></div>
      </dl>
      <BaseButton variant="primary" icon="receipt_long" full-width>Review Order</BaseButton>
    </aside>
  </section>
</template>
