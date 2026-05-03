<script setup>
import BaseButton from '../components/BaseButton.vue'
import FormField from '../components/FormField.vue'
import IconSymbol from '../components/IconSymbol.vue'
import PageHeader from '../components/PageHeader.vue'
import { addresses } from '../data/system'

const emit = defineEmits(['close'])
</script>

<template>
  <PageHeader
    title="Customer Management"
    description="Create and edit customer profile, contact, and address records."
    :actions="[
      { id: 'cancel', label: 'Cancel', variant: 'secondary', icon: 'close' },
      { id: 'save', label: 'Save Customer', variant: 'primary', icon: 'save' },
    ]"
    @action="(action) => ['cancel', 'save'].includes(action.id) && emit('close')"
  />

  <section class="form-layout">
    <article class="panel">
      <div class="panel__header">
        <div>
          <h2>Customer Details</h2>
          <p>Core billing and operational contact details.</p>
        </div>
        <span class="toggle-pill">Active</span>
      </div>

      <div class="form-grid">
        <FormField label="Customer Code" model-value="CUST-8821" />
        <FormField label="Customer Name" placeholder="e.g. Global Logistics Inc." invalid />
        <FormField label="Phone Number" icon="call" placeholder="+1 (555) 000-0000" />
        <FormField label="Email Address" type="email" placeholder="email@example.com" />
        <FormField class="form-grid__wide" label="Internal Notes" type="textarea" placeholder="Customer handling notes..." />
      </div>
    </article>

    <article class="panel">
      <div class="panel__header">
        <div>
          <h2>Addresses</h2>
          <p>Delivery and invoice destinations.</p>
        </div>
        <BaseButton variant="secondary" icon="add_circle">Add Address</BaseButton>
      </div>

      <div class="address-list">
        <article v-for="address in addresses" :key="address.id" class="address-card">
          <div>
            <span>{{ address.type }}</span>
            <strong>{{ address.label }}</strong>
            <p>{{ address.address }}</p>
          </div>
          <button class="icon-button" type="button" :aria-label="`Edit ${address.label}`">
            <IconSymbol name="edit" size="20" />
          </button>
        </article>
      </div>

      <div class="warning-panel">
        <h3>Deactivate Customer</h3>
        <p>Inactive customers are hidden from new orders but remain available in reporting history.</p>
      </div>
    </article>
  </section>
</template>
