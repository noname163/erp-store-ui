<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseDrawer from '../components/BaseDrawer.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseModal from '../components/BaseModal.vue'
import BaseSelect from '../components/BaseSelect.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import IconSymbol from '../components/IconSymbol.vue'
import KpiCard from '../components/KpiCard.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { materialApi, materialPurchaseApi } from '../services/storeApi'

const columns = [
  { key: 'code', label: 'Code', type: 'code' },
  { key: 'name', label: 'Material Name', type: 'strong' },
  { key: 'unit', label: 'Unit' },
  { key: 'status', label: 'Status', type: 'status' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'right' },
]

const purchaseColumns = [
  { key: 'quantity', label: 'Qty', align: 'right' },
  { key: 'unitCost', label: 'Unit Cost', align: 'right' },
  { key: 'totalAmount', label: 'Total', align: 'right' },
]

const materialActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'purchases', icon: 'receipt_long', label: 'View purchase records' },
  { name: 'delete', icon: 'delete', label: 'Delete' },
]

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
]

const unitOptions = [
  { value: '', label: 'All Units' },
  { value: 'Metric Ton', label: 'Metric Ton' },
  { value: 'Kilogram', label: 'Kilogram' },
  { value: 'Piece', label: 'Piece' },
  { value: 'Set', label: 'Set' },
  { value: 'Liter', label: 'Liter' },
  { value: 'Meter', label: 'Meter' },
]

const materialForm = ref(emptyMaterialForm())
const purchaseForm = ref(emptyPurchaseForm())
const materials = ref([])
const purchases = ref([])
const selectedMaterial = ref(null)
const searchTerm = ref('')
const statusFilter = ref('')
const unitFilter = ref('')
const isLoading = ref(false)
const isLoadingPurchases = ref(false)
const isSavingMaterial = ref(false)
const isSavingPurchase = ref(false)
const isEditDrawerOpen = ref(false)
const isPurchaseModalOpen = ref(false)
const errorMessage = ref('')
const purchaseError = ref('')
const purchaseMessage = ref('')
let materialSearchTimer

// Pagination
const page = ref(0)
const size = ref(25)
const total = ref(0)

function canPrev() { return page.value > 0 }
function canNext() { return (page.value + 1) * size.value < total.value }
function prevPage() { if (!canPrev()) return; page.value -= 1; loadMaterials() }
function nextPage() { if (!canNext()) return; page.value += 1; loadMaterials() }

const filteredMaterials = computed(() => {
  return materials.value.filter((material) => {
    const matchesUnit = !unitFilter.value || material.unit === unitFilter.value

    return matchesUnit
  })
})

const activeCount = computed(() => materials.value.filter((material) => material.status === 'active').length)
const selectedPurchaseValue = computed(() =>
  purchases.value.reduce((total, purchase) => total + Number(purchase.raw?.totalAmount || 0), 0),
)
const detailSubtitle = computed(() =>
  selectedMaterial.value?.id ? `Editing ${selectedMaterial.value.code}` : 'Create or select a material',
)
const drawerSubtitle = computed(() =>
  selectedMaterial.value?.id ? `Modify attributes for ${selectedMaterial.value.code}` : 'Create material attributes',
)

function emptyMaterialForm() {
  return {
    materialCode: '',
    materialName: '',
    unit: '',
    status: 'ACTIVE',
  }
}

function emptyPurchaseForm() {
  return {
    purchaseDate: new Date().toISOString().slice(0, 10),
    quantity: '1',
    unitCost: '0',
    supplierName: '',
    note: '',
  }
}

function normalizeStatus(statusValue = 'ACTIVE') {
  return String(statusValue).toLowerCase() === 'inactive' ? 'inactive' : 'active'
}

function formatCurrency(value) {
  const amount = Number(value)
  return Number.isFinite(amount)
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
    : '-'
}

function mapMaterial(material) {
  return {
    id: material.id,
    code: material.materialCode || material.code || '-',
    name: material.materialName || material.name || '-',
    unit: material.unit || '-',
    status: normalizeStatus(material.status),
    raw: material,
  }
}

function mapPurchase(purchase) {
  return {
    id: purchase.id,
    quantity: purchase.quantity ?? '-',
    unitCost: formatCurrency(purchase.unitCost),
    totalAmount: formatCurrency(purchase.totalAmount || Number(purchase.quantity || 0) * Number(purchase.unitCost || 0)),
    raw: purchase,
  }
}

async function loadMaterials() {
  isLoading.value = true
  errorMessage.value = ''
  const selectedId = selectedMaterial.value?.id

  try {
    const response = await materialApi.list({
      keyword: searchTerm.value.trim(),
      status: statusFilter.value,
      page: page.value,
      size: size.value,
      sort: ['materialName,asc'],
    })
    materials.value = (response?.content || response || []).map(mapMaterial)
    total.value = response?.totalElements ?? (response?.content?.length || materials.value.length)

    const nextSelection = materials.value.find((material) => material.id === selectedId) || materials.value[0] || null

    if (nextSelection) {
      selectMaterial(nextSelection)
    } else {
      selectedMaterial.value = null
      materialForm.value = emptyMaterialForm()
      purchases.value = []
    }
  } catch (error) {
    errorMessage.value = error.message
    materials.value = []
    total.value = 0
  } finally {
    isLoading.value = false
  }
}

async function loadPurchases(materialId) {
  if (!materialId) {
    purchases.value = []
    return
  }

  isLoadingPurchases.value = true
  purchaseError.value = ''

  try {
    const response = await materialPurchaseApi.list(materialId)
    purchases.value = (response?.content || response || []).map(mapPurchase)
  } catch (error) {
    purchaseError.value = error.message
    purchases.value = []
  } finally {
    isLoadingPurchases.value = false
  }
}

function fillMaterialForm(material) {
  materialForm.value = {
    materialCode: material?.code || '',
    materialName: material?.name || '',
    unit: material?.unit === '-' ? '' : material?.unit || '',
    status: material?.raw?.status || 'ACTIVE',
  }
}

function selectMaterial(material) {
  selectedMaterial.value = material
  fillMaterialForm(material)
  loadPurchases(material.id)
}

function openCreateDrawer() {
  selectedMaterial.value = null
  purchases.value = []
  materialForm.value = emptyMaterialForm()
  isEditDrawerOpen.value = true
}

function openEditDrawer(material) {
  selectMaterial(material)
  isEditDrawerOpen.value = true
}

function openPurchaseModal(material = selectedMaterial.value) {
  if (material) {
    selectMaterial(material)
  }

  purchaseForm.value = {
    ...emptyPurchaseForm(),
  }
  purchaseMessage.value = ''
  purchaseError.value = ''
  isPurchaseModalOpen.value = true
}

function handleMaterialAction({ action, row }) {
  if (action === 'edit') {
    openEditDrawer(row)
  }

  if (action === 'purchases') {
    openPurchaseModal(row)
  }

  if (action === 'delete') {
    deleteMaterial(row)
  }
}

async function saveMaterial() {
  isSavingMaterial.value = true
  errorMessage.value = ''

  try {
    const payload = {
      materialName: materialForm.value.materialName.trim(),
      unit: materialForm.value.unit.trim() || undefined,
      status: materialForm.value.status || undefined,
    }

    if (selectedMaterial.value?.id) {
      await materialApi.update(selectedMaterial.value.id, payload)
    } else {
      await materialApi.create({
        ...payload,
        materialCode: materialForm.value.materialCode.trim(),
      })
    }

    isEditDrawerOpen.value = false
    await loadMaterials()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSavingMaterial.value = false
  }
}

async function deleteMaterial(material) {
  if (!window.confirm(`Delete material ${material.code}?`)) return

  isLoading.value = true
  errorMessage.value = ''

  try {
    await materialApi.delete(material.id)
    if (selectedMaterial.value?.id === material.id) {
      selectedMaterial.value = null
      materialForm.value = emptyMaterialForm()
      purchases.value = []
    }
    await loadMaterials()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isLoading.value = false
  }
}

async function savePurchase() {
  if (!selectedMaterial.value?.id) {
    purchaseError.value = 'Select a material before adding a purchase record.'
    return
  }

  isSavingPurchase.value = true
  purchaseError.value = ''
  purchaseMessage.value = ''

  try {
    const purchase = await materialPurchaseApi.create(selectedMaterial.value.id, {
      purchaseDate: purchaseForm.value.purchaseDate,
      quantity: Number(purchaseForm.value.quantity),
      unitCost: Number(purchaseForm.value.unitCost),
      supplierName: purchaseForm.value.supplierName.trim() || undefined,
      note: purchaseForm.value.note.trim() || undefined,
    })

    purchaseMessage.value = `Purchase recorded${purchase?.totalAmount ? `: ${formatCurrency(purchase.totalAmount)}` : '.'}`
    await loadPurchases(selectedMaterial.value.id)
  } catch (error) {
    purchaseError.value = error.message
  } finally {
    isSavingPurchase.value = false
  }
}

watch(filteredMaterials, (items) => {
  if (selectedMaterial.value && !items.some((item) => item.id === selectedMaterial.value.id)) {
    selectedMaterial.value = items[0] || null
    if (selectedMaterial.value) {
      selectMaterial(selectedMaterial.value)
    } else {
      materialForm.value = emptyMaterialForm()
      purchases.value = []
    }
  }
})

watch([searchTerm, statusFilter], () => {
  window.clearTimeout(materialSearchTimer)
  materialSearchTimer = window.setTimeout(loadMaterials, 250)
})

onMounted(loadMaterials)
</script>

<template>
  <PageHeader
    title="Material Management"
    description="Maintain raw materials, status, units, and purchase history."
    :actions="[
      { id: 'import', label: 'Import', variant: 'secondary', icon: 'upload' },
      { id: 'new-material', label: 'Create Material', variant: 'primary', icon: 'add' },
    ]"
    @action="(action) => action.id === 'new-material' && openCreateDrawer()"
  />

  <section class="kpi-grid material-kpis">
    <KpiCard label="Total Materials" :value="String(materials.length)" note="Tracked material records" icon="inventory_2" tone="info" />
    <KpiCard label="Active Materials" :value="String(activeCount)" note="Available for procurement" icon="check_circle" tone="success" />
    <KpiCard label="Selected Purchases" :value="formatCurrency(selectedPurchaseValue)" note="Purchase value for current material" icon="trending_up" tone="neutral" />
  </section>

  <section class="toolbar">
    <BaseInput v-model="searchTerm" class="toolbar__search" icon="search" placeholder="Search by code or name..." />
    <div class="toolbar__filters">
      <BaseSelect v-model="statusFilter" :options="statusOptions" />
      <BaseSelect v-model="unitFilter" :options="unitOptions" />
    </div>
  </section>

  <p v-if="isLoading" class="feedback-message">Loading materials...</p>
  <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>

  <section class="split-layout materials-layout">
    <div class="stack">
      <DataTable
        class="desktop-table"
        :columns="columns"
        :rows="filteredMaterials"
        :row-actions="materialActions"
        empty-text="No materials found."
        @row-action="handleMaterialAction"
        @row-click="selectMaterial"
      />

      <footer class="table-card__footer pagination-footer">
        <p>Showing <strong>{{ filteredMaterials.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, total) }}</strong> of <strong>{{ total }}</strong></p>
        <div class="pagination">
          <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
          <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
          <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
        </div>
      </footer>

      <section class="mobile-list">
        <div v-for="material in filteredMaterials" :key="material.id" class="record-card-shell" @click="selectMaterial(material)">
          <RecordCard
            :title="material.name"
            :eyebrow="material.code"
            :status="material.status"
            :meta="[
              { label: 'Unit', value: material.unit },
              { label: 'Status', value: material.raw?.status || '-' },
            ]"
          />
          <div class="record-card-actions">
            <BaseButton variant="secondary" icon="edit" @click.stop="openEditDrawer(material)">Edit</BaseButton>
            <BaseButton variant="secondary" icon="receipt_long" @click.stop="openPurchaseModal(material)">Purchases</BaseButton>
          </div>
        </div>
      </section>

      <section class="panel">
        <header class="panel__header">
          <div class="panel-title">
            <IconSymbol name="receipt_long" size="22" />
            <div>
              <h2>Material Purchase Records</h2>
              <p>{{ selectedMaterial ? `Recent purchases for ${selectedMaterial.code}` : 'Select a material to view records.' }}</p>
            </div>
          </div>
          <BaseButton variant="secondary" icon="add_circle" @click="openPurchaseModal()">Add Record</BaseButton>
        </header>

        <p v-if="isLoadingPurchases" class="feedback-message">Loading purchase records...</p>
        <p v-else-if="purchaseError" class="feedback-message feedback-message--error">{{ purchaseError }}</p>
        <DataTable
          class="purchase-table"
          :columns="purchaseColumns"
          :rows="purchases"
          :row-actions="[]"
          empty-text="No purchase records found."
        />
      </section>
    </div>

    <aside class="summary-card material-detail-card">
      <div class="panel-title">
        <IconSymbol name="inventory" size="24" />
        <div>
          <h2>Material Details</h2>
          <p>{{ detailSubtitle }}</p>
        </div>
      </div>

      <div v-if="selectedMaterial" class="material-summary">
        <span class="material-summary__code">{{ selectedMaterial.code }}</span>
        <StatusBadge :status="selectedMaterial.status" />
      </div>

      <div class="form-grid form-grid--single">
        <FormField v-model="materialForm.materialCode" label="Material Code" />
        <FormField v-model="materialForm.materialName" label="Material Name" />
        <div class="form-grid material-detail-grid">
          <FormField v-model="materialForm.unit" label="Unit" type="select" :options="unitOptions.slice(1)" />
          <FormField v-model="materialForm.status" label="Status" type="select" :options="statusOptions.slice(1)" />
        </div>
      </div>

      <div class="material-detail-actions">
        <BaseButton variant="primary" icon="save" full-width @click="saveMaterial">
          {{ isSavingMaterial ? 'Saving...' : 'Save Changes' }}
        </BaseButton>
        <BaseButton variant="secondary" full-width @click="selectedMaterial ? fillMaterialForm(selectedMaterial) : (materialForm = emptyMaterialForm())">
          Cancel
        </BaseButton>
      </div>

      <div class="drawer-info">
        <span class="drawer-info__icon">i</span>
        <p>Unit costs, suppliers, dates, and notes are stored on purchase records for the selected material.</p>
      </div>
    </aside>
  </section>

  <BaseDrawer
    title="Edit Material"
    :subtitle="drawerSubtitle"
    :open="isEditDrawerOpen"
    @close="isEditDrawerOpen = false"
  >
    <div class="form-grid form-grid--single">
      <FormField v-model="materialForm.materialName" label="Material Name" />
      <FormField v-model="materialForm.materialCode" label="Material Code" />
      <FormField v-model="materialForm.unit" label="Unit" type="select" :options="unitOptions.slice(1)" />
      <FormField v-model="materialForm.status" label="Status" type="select" :options="statusOptions.slice(1)" />
    </div>

    <div class="drawer-info">
      <span class="drawer-info__icon">i</span>
      <p>Material code is locked after creation to preserve purchase and inventory references.</p>
    </div>

    <template #footer>
      <BaseButton variant="secondary" @click="isEditDrawerOpen = false">Discard</BaseButton>
      <BaseButton variant="primary" icon="save" @click="saveMaterial">
        {{ isSavingMaterial ? 'Saving...' : 'Save Changes' }}
      </BaseButton>
    </template>
  </BaseDrawer>

  <BaseModal
    title="Add Purchase Record"
    :subtitle="selectedMaterial ? `Recording purchase for ${selectedMaterial.code}` : 'Select a material first'"
    :open="isPurchaseModalOpen"
    @close="isPurchaseModalOpen = false"
  >
    <div class="form-grid">
      <FormField v-model="purchaseForm.purchaseDate" label="Purchase Date" type="date" />
      <FormField v-model="purchaseForm.supplierName" label="Supplier" />
      <FormField v-model="purchaseForm.quantity" label="Quantity" type="number" />
      <FormField v-model="purchaseForm.unitCost" label="Unit Cost" type="number" />
      <FormField v-model="purchaseForm.note" class="form-grid__wide" label="Note" type="textarea" />
    </div>

    <p v-if="purchaseMessage" class="feedback-message feedback-message--success">{{ purchaseMessage }}</p>
    <p v-if="purchaseError" class="feedback-message feedback-message--error">{{ purchaseError }}</p>

    <footer class="modal-panel__footer">
      <BaseButton variant="secondary" @click="isPurchaseModalOpen = false">Close</BaseButton>
      <BaseButton variant="primary" icon="save" @click="savePurchase">
        {{ isSavingPurchase ? 'Recording...' : 'Record Purchase' }}
      </BaseButton>
    </footer>
  </BaseModal>
</template>
