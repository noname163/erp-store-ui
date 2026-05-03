<script setup>
import { computed, ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseDrawer from '../components/BaseDrawer.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseModal from '../components/BaseModal.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { products } from '../data/system'

const columns = [
  { key: 'code', label: 'Product Code', type: 'code' },
  { key: 'name', label: 'Product Name', type: 'strong' },
  { key: 'category', label: 'Category' },
  { key: 'basePrice', label: 'Base Price ($)', align: 'right' },
  { key: 'stock', label: 'Stock' },
  { key: 'status', label: 'Status', type: 'status' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'right' },
]

const productActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'history', icon: 'history', label: 'View price history' },
]

const isEditDrawerOpen = ref(false)
const isHistoryModalOpen = ref(false)
const selectedProduct = ref(products[0])

const productSubtitle = computed(() =>
  selectedProduct.value ? `Modify attributes for ${selectedProduct.value.code}` : 'Modify product attributes',
)

const historySubtitle = computed(() =>
  selectedProduct.value ? `Tracking SKU ${selectedProduct.value.code}` : 'Tracking product pricing',
)

function openEditDrawer(product) {
  selectedProduct.value = product
  isEditDrawerOpen.value = true
}

function openHistoryModal(product) {
  selectedProduct.value = product
  isHistoryModalOpen.value = true
}

function handleProductAction({ action, row }) {
  if (action === 'edit') {
    openEditDrawer(row)
  }

  if (action === 'history') {
    openHistoryModal(row)
  }
}
</script>

<template>
  <PageHeader
    title="Product Catalog"
    description="Maintain products, base prices, inventory status, and price history."
    :actions="[
      { label: 'Import', variant: 'secondary', icon: 'upload' },
      { id: 'new-product', label: 'New Product', variant: 'primary', icon: 'add' },
    ]"
    @action="(action) => action.id === 'new-product' && openEditDrawer(products[0])"
  />

  <section class="toolbar">
    <BaseInput class="toolbar__search" icon="search" placeholder="Search code or name..." />
  </section>

  <DataTable
    class="desktop-table"
    :columns="columns"
    :rows="products"
    :row-actions="productActions"
    @row-action="handleProductAction"
  />

  <section class="mobile-list">
    <div v-for="product in products" :key="product.id" class="record-card-shell">
      <RecordCard
        :title="product.name"
        :eyebrow="product.code"
        :status="product.status"
        :meta="[
          { label: 'Current Price', value: product.basePrice },
          { label: 'Stock', value: product.stock },
        ]"
      />
      <div class="record-card-actions">
        <BaseButton variant="secondary" icon="edit" @click="openEditDrawer(product)">Edit</BaseButton>
        <BaseButton variant="secondary" icon="history" @click="openHistoryModal(product)">History</BaseButton>
      </div>
    </div>
  </section>

  <BaseDrawer
    title="Edit Product"
    :subtitle="productSubtitle"
    :open="isEditDrawerOpen"
    @close="isEditDrawerOpen = false"
  >
    <div class="form-grid form-grid--single">
      <FormField label="Product Name" :model-value="selectedProduct.name" />
      <FormField label="Product Code" :model-value="selectedProduct.code" />
      <FormField
        label="Category"
        type="select"
        :options="[
          { value: 'frames', label: 'Bicycle Frames' },
          { value: 'components', label: 'Components' },
          { value: 'accessories', label: 'Accessories' },
          { value: 'maintenance', label: 'Maintenance' },
        ]"
      />
      <FormField label="Base Price ($)" type="number" :model-value="selectedProduct.basePrice.replace('$', '').replace(',', '')" />
    </div>

    <div class="drawer-info">
      <span class="drawer-info__icon">i</span>
      <p>Changing the base price will automatically create a log in the Price History for audit compliance.</p>
    </div>

    <template #footer>
      <BaseButton variant="secondary" @click="isEditDrawerOpen = false">Discard</BaseButton>
      <BaseButton variant="primary" icon="save" @click="isEditDrawerOpen = false">Save Changes</BaseButton>
    </template>
  </BaseDrawer>

  <BaseModal
    title="Price History"
    :subtitle="historySubtitle"
    :open="isHistoryModalOpen"
    @close="isHistoryModalOpen = false"
  >
    <div class="timeline timeline--modal">
      <div><strong>{{ selectedProduct.basePrice }}</strong><span>Updated by Sarah Jenkins</span><time>Oct 12, 2023</time></div>
      <div><strong>$237.50</strong><span>Periodic adjustment</span><time>Jun 04, 2023</time></div>
      <div><strong>$199.00</strong><span>Initial Launch Price</span><time>Jan 15, 2023</time></div>
    </div>
    <footer class="modal-panel__footer">
      <BaseButton variant="primary" icon="analytics" @click="isHistoryModalOpen = false">
        View Detailed Price Analytics
      </BaseButton>
    </footer>
  </BaseModal>
</template>
