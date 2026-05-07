<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import FormField from '../components/FormField.vue'
import IconSymbol from '../components/IconSymbol.vue'
import PageHeader from '../components/PageHeader.vue'
import { customerApi } from '../services/storeApi'

const emit = defineEmits(['close'])

const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const customerForm = ref({
  customerCode: '',
  customerName: '',
  phone: '',
  email: '',
  status: 'ACTIVE',
  assignedSellerId: '',
  debtLimit: '',
  paymentTerms: '',
})

const addressForm = ref({
  provinceCode: '',
  districtCode: '',
  wardCode: '',
  streetAddress: '',
  fullAddress: '',
  defaultDelivery: true,
})

const previewAddresses = computed(() => [
  {
    id: 'draft-address',
    label: addressForm.value.provinceCode || 'Delivery Address',
    type: addressForm.value.defaultDelivery ? 'Default Delivery' : 'Delivery',
    address: addressForm.value.fullAddress || 'No address entered',
  },
])

function toOptionalNumber(value) {
  return value === '' || value === null || value === undefined ? undefined : Number(value)
}

function hasAddress() {
  return Boolean(addressForm.value.fullAddress.trim() || addressForm.value.provinceCode.trim())
}

async function saveCustomer() {
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const customer = await customerApi.create({
      customerCode: customerForm.value.customerCode.trim(),
      customerName: customerForm.value.customerName.trim(),
      phone: customerForm.value.phone.trim() || undefined,
      email: customerForm.value.email.trim() || undefined,
      status: customerForm.value.status || undefined,
      assignedSellerId: toOptionalNumber(customerForm.value.assignedSellerId),
      debtLimit: toOptionalNumber(customerForm.value.debtLimit),
      paymentTerms: customerForm.value.paymentTerms.trim() || undefined,
    })

    if (customer.id && hasAddress()) {
      await customerApi.addAddress(customer.id, {
        addressType: 'DELIVERY',
        provinceCode: addressForm.value.provinceCode.trim(),
        districtCode: addressForm.value.districtCode.trim() || undefined,
        wardCode: addressForm.value.wardCode.trim() || undefined,
        streetAddress: addressForm.value.streetAddress.trim() || undefined,
        fullAddress: addressForm.value.fullAddress.trim(),
        defaultDelivery: addressForm.value.defaultDelivery,
      })
    }

    successMessage.value = 'Customer saved.'
    emit('close')
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

function handleHeaderAction(action) {
  if (action.id === 'cancel') {
    emit('close')
  }

  if (action.id === 'save') {
    saveCustomer()
  }
}
</script>

<template>
  <PageHeader
    title="Customer Management"
    description="Create and edit customer profile, contact, and address records."
    :actions="[
      { id: 'cancel', label: 'Cancel', variant: 'secondary', icon: 'close' },
      { id: 'save', label: isSaving ? 'Saving...' : 'Save Customer', variant: 'primary', icon: 'save' },
    ]"
    @action="handleHeaderAction"
  />

  <p v-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
  <p v-else-if="successMessage" class="feedback-message feedback-message--success">{{ successMessage }}</p>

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
        <FormField v-model="customerForm.customerCode" label="Customer Code" placeholder="CUST-8821" />
        <FormField v-model="customerForm.customerName" label="Customer Name" placeholder="e.g. Global Logistics Inc." />
        <FormField v-model="customerForm.phone" label="Phone Number" icon="call" placeholder="+1 (555) 000-0000" />
        <FormField v-model="customerForm.email" label="Email Address" type="email" placeholder="email@example.com" />
        <FormField v-model="customerForm.assignedSellerId" label="Assigned Seller ID" type="number" placeholder="1024" />
        <FormField v-model="customerForm.debtLimit" label="Debt Limit" type="number" placeholder="50000" />
        <FormField v-model="customerForm.paymentTerms" class="form-grid__wide" label="Payment Terms" placeholder="Net 30" />
      </div>
    </article>

    <article class="panel">
      <div class="panel__header">
        <div>
          <h2>Addresses</h2>
          <p>Delivery and invoice destinations.</p>
        </div>
        <BaseButton variant="secondary" icon="add_circle">Draft Address</BaseButton>
      </div>

      <div class="form-grid">
        <FormField v-model="addressForm.provinceCode" label="Province Code" placeholder="NY" />
        <FormField v-model="addressForm.districtCode" label="District Code" placeholder="MN" />
        <FormField v-model="addressForm.wardCode" label="Ward Code" placeholder="FD" />
        <FormField v-model="addressForm.streetAddress" label="Street Address" placeholder="81 Hudson Yard" />
        <FormField v-model="addressForm.fullAddress" class="form-grid__wide" label="Full Address" type="textarea" placeholder="Full delivery address..." />
      </div>

      <div class="address-list">
        <article v-for="address in previewAddresses" :key="address.id" class="address-card">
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
