<script setup>
import { ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseModal from '../components/BaseModal.vue'
import BaseSelect from '../components/BaseSelect.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { pricingRules, selectOptions } from '../data/system'

const columns = [
  { key: 'customer', label: 'Customer', type: 'strong' },
  { key: 'product', label: 'Product' },
  { key: 'pricingType', label: 'Pricing Type' },
  { key: 'value', label: 'Value', align: 'right' },
  { key: 'period', label: 'Validity Period' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'center' },
]

const isPricingRuleModalOpen = ref(false)
</script>

<template>
  <PageHeader
    title="Customer Product Pricing"
    description="Manage customer-specific product price overrides and promotional rules."
    :actions="[{ id: 'add-pricing-rule', label: 'Add Pricing Rule', variant: 'primary', icon: 'add' }]"
    @action="(action) => action.id === 'add-pricing-rule' && (isPricingRuleModalOpen = true)"
  />

  <section class="toolbar">
    <BaseInput class="toolbar__search" icon="search" placeholder="Search rules, customers..." />
    <div class="toolbar__filters">
      <BaseSelect :options="[{ value: '', label: 'All Customers' }, ...selectOptions.customers.slice(1)]" />
      <BaseSelect :options="[{ value: '', label: 'All Products' }, ...selectOptions.products.slice(1)]" />
      <BaseSelect :options="[{ value: '', label: 'Active Rules' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'expired', label: 'Expired' }]" />
    </div>
  </section>

  <DataTable class="desktop-table" :columns="columns" :rows="pricingRules" />

  <section class="mobile-list">
    <RecordCard
      v-for="rule in pricingRules"
      :key="rule.id"
      :title="rule.customer"
      :eyebrow="rule.pricingType"
      :status="rule.status"
      :meta="[
        { label: 'Product', value: rule.product },
        { label: 'Value', value: rule.value },
        { label: 'Range', value: rule.period },
        { label: 'Pricing Type', value: rule.pricingType },
      ]"
    />
  </section>

  <BaseModal
    title="Add New Pricing Rule"
    :open="isPricingRuleModalOpen"
    @close="isPricingRuleModalOpen = false"
  >
    <div class="form-grid">
      <FormField label="Select Customer" type="select" :options="selectOptions.customers" />
      <FormField label="Select Product" type="select" :options="selectOptions.products" />
      <FormField label="Pricing Type" type="select" :options="selectOptions.pricingType" />
      <FormField label="Value" type="number" placeholder="0.00" />
      <FormField label="Effective From" type="date" />
      <FormField label="Effective To" type="date" />
    </div>
    <footer class="modal-panel__footer">
      <BaseButton variant="secondary" icon="close" @click="isPricingRuleModalOpen = false">Cancel</BaseButton>
      <BaseButton variant="primary" icon="save" @click="isPricingRuleModalOpen = false">Save Rule</BaseButton>
    </footer>
  </BaseModal>
</template>
