<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import FormField from '../components/FormField.vue'
import IconSymbol from '../components/IconSymbol.vue'
import PageHeader from '../components/PageHeader.vue'
import { customerApi } from '../services/storeApi'

const emit = defineEmits(['close'])

const props = defineProps({
  customerId: {
    type: [String, Number],
    default: null,
  },
})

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
  id: '',
})

const previewAddresses = computed(() => [
  {
    id: 'draft-address',
    label: addressForm.value.provinceCode || 'Delivery Address',
    type: addressForm.value.defaultDelivery ? 'Default Delivery' : 'Delivery',
    address: addressForm.value.fullAddress || 'No address entered',
  },
])

const addresses = ref([])

async function loadCustomer(customerId) {
  if (!customerId) return
  try {
    const data = await customerApi.get(customerId)
    console.log('Loaded customer data:', data)
    customerForm.value.customerCode = data.customerCode || ''
    customerForm.value.customerName = data.customerName || ''
    customerForm.value.phone = data.phone || ''
    customerForm.value.email = data.email || ''
    customerForm.value.status = data.status || 'ACTIVE'
    customerForm.value.assignedSellerId = data.assignedSellerId ?? ''
    customerForm.value.debtLimit = data.debtLimit ?? ''
    customerForm.value.paymentTerms = data.paymentTerms || ''
  } catch (err) {
    errorMessage.value = err.message
  }
}

async function loadAddresses(customerId) {
  if (!customerId) return (addresses.value = [])
  try {
    const res = await customerApi.listAddresses(customerId)
    addresses.value = (res || []).map((a) => ({
      id: a.id,
      provinceCode: a.provinceCode,
      districtCode: a.districtCode,
      wardCode: a.wardCode,
      streetAddress: a.streetAddress,
      fullAddress: a.fullAddress,
      defaultDelivery: a.defaultDelivery,
      raw: a,
    }))
  } catch (err) {
    errorMessage.value = err.message
    addresses.value = []
  }
}

async function removeAddress(addressId) {
  if (!props.customerId || !addressId) return
  if (!window.confirm('Delete address?')) return
  try {
    await customerApi.deleteAddress(props.customerId, addressId)
    await loadAddresses(props.customerId)
  } catch (err) {
    errorMessage.value = err.message
  }
}

async function setDefault(addressId) {
  if (!props.customerId || !addressId) return
  try {
    await customerApi.setDefaultAddress(props.customerId, addressId)
    await loadAddresses(props.customerId)
  } catch (err) {
    errorMessage.value = err.message
  }
}

function editAddress(address) {
  addressForm.value = {
    id: address.id || '',
    provinceCode: address.provinceCode || '',
    districtCode: address.districtCode || '',
    wardCode: address.wardCode || '',
    streetAddress: address.streetAddress || '',
    fullAddress: address.fullAddress || '',
    defaultDelivery: Boolean(address.defaultDelivery),
  }
}

async function saveAddress() {
  if (!props.customerId && !customerForm.value.customerCode) {
    errorMessage.value = 'Save customer first before adding addresses.'
    return
  }

  const targetCustomerId = props.customerId || null
  const payload = {
    addressType: 'DELIVERY',
    provinceCode: addressForm.value.provinceCode.trim(),
    districtCode: addressForm.value.districtCode.trim() || undefined,
    wardCode: addressForm.value.wardCode.trim() || undefined,
    streetAddress: addressForm.value.streetAddress.trim() || undefined,
    fullAddress: addressForm.value.fullAddress.trim(),
    defaultDelivery: addressForm.value.defaultDelivery,
  }

  try {
    if (addressForm.value.id && targetCustomerId) {
      await customerApi.updateAddress(targetCustomerId, addressForm.value.id, payload)
    } else if (targetCustomerId) {
      await customerApi.addAddress(targetCustomerId, payload)
    } else {
      // customer not created yet - create then add address
      const created = await customerApi.create({
        customerCode: customerForm.value.customerCode.trim(),
        customerName: customerForm.value.customerName.trim(),
      })
      if (created?.id) {
        await customerApi.addAddress(created.id, payload)
        emit('close')
      }
    }

    if (props.customerId) await loadAddresses(props.customerId)
    addressForm.value = {
      provinceCode: '',
      districtCode: '',
      wardCode: '',
      streetAddress: '',
      fullAddress: '',
      defaultDelivery: true,
      id: '',
    }
  } catch (err) {
    errorMessage.value = err.message
  }
}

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
    let customer
    const payload = {
      customerCode: customerForm.value.customerCode.trim(),
      customerName: customerForm.value.customerName.trim(),
      phone: customerForm.value.phone.trim() || undefined,
      email: customerForm.value.email.trim() || undefined,
      status: customerForm.value.status || undefined,
      assignedSellerId: toOptionalNumber(customerForm.value.assignedSellerId),
      debtLimit: toOptionalNumber(customerForm.value.debtLimit),
      paymentTerms: customerForm.value.paymentTerms.trim() || undefined,
    }

    if (props.customerId) {
      customer = await customerApi.update(props.customerId, payload)
    } else {
      customer = await customerApi.create(payload)
    }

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
      await loadAddresses(customer.id)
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

watch(
  () => props.customerId,
  (id) => {
    if (id) {
      loadCustomer(id)
      loadAddresses(id)
    } else {
      // clear for create mode
      addresses.value = []
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (props.customerId) {
    loadCustomer(props.customerId)
    loadAddresses(props.customerId)
  }
})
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
        <template v-if="addresses.length">
          <article v-for="address in addresses" :key="address.id" class="address-card">
            <div>
              <span>{{ address.defaultDelivery ? 'Default Delivery' : 'Delivery' }}</span>
              <strong>{{ address.provinceCode || 'Unknown' }}</strong>
              <p>{{ address.fullAddress }}</p>
            </div>
            <div class="address-actions">
              <button class="icon-button" type="button" :aria-label="`Edit ${address.id}`" @click="editAddress(address)">
                <IconSymbol name="edit" size="20" />
              </button>
              <button class="icon-button" type="button" :aria-label="`Default ${address.id}`" @click="setDefault(address.id)">
                <IconSymbol name="check_circle" size="20" />
              </button>
              <button class="icon-button" type="button" :aria-label="`Delete ${address.id}`" @click="removeAddress(address.id)">
                <IconSymbol name="delete" size="20" />
              </button>
            </div>
          </article>
        </template>
        <template v-else>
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
        </template>
      </div>

      <div class="warning-panel">
        <h3>Deactivate Customer</h3>
        <p>Inactive customers are hidden from new orders but remain available in reporting history.</p>
      </div>
    </article>
  </section>
</template>
