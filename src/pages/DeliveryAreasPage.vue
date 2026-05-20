<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseInput from '../components/BaseInput.vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { deliveryAreaApi } from '../services/storeApi'

const columns = [
  { key: 'code', label: 'Area Code', type: 'code' },
  { key: 'name', label: 'Area Name', type: 'strong' },
  { key: 'province', label: 'Province' },
  { key: 'district', label: 'District' },
  { key: 'status', label: 'Status', type: 'status' },
]

const query = ref('')
const deliveryAreas = ref([])
const selectedArea = ref(null)
const mappings = ref([])
const isLoading = ref(false)
const isSaving = ref(false)
const errorMessage = ref('')

// Pagination
const page = ref(0)
const size = ref(25)
const total = ref(0)
function canPrev() { return page.value > 0 }
function canNext() { return (page.value + 1) * size.value < total.value }
function prevPage() { if (!canPrev()) return; page.value -= 1; loadDeliveryAreas() }
function nextPage() { if (!canNext()) return; page.value += 1; loadDeliveryAreas() }
const areaForm = ref({
  areaCode: '',
  areaName: '',
  description: '',
  priority: '',
  activeFlag: true,
})
const mappingForm = ref({
  provinceCode: '',
  districtCode: '',
  wardCode: '',
  routeCode: '',
})

const selectedAreaSubtitle = computed(() => selectedArea.value?.name || 'New delivery area')

function mapArea(area) {
  return {
    id: area.id,
    code: area.areaCode,
    name: area.areaName,
    province: '-',
    district: '-',
    ward: '-',
    drivers: area.priority ?? '-',
    dailyOrders: area.description || '-',
    status: area.activeFlag === false ? 'inactive' : 'active',
    raw: area,
  }
}

async function loadDeliveryAreas() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await deliveryAreaApi.list({
      keyword: query.value.trim(),
      page: page.value,
      size: size.value,
      sort: ['priority,asc', 'areaName,asc'],
    })
    deliveryAreas.value = (response?.content || []).map(mapArea)
    total.value = response?.totalElements ?? deliveryAreas.value.length

    if (!selectedArea.value && deliveryAreas.value.length) {
      await selectArea(deliveryAreas.value[0])
    }
  } catch (error) {
    errorMessage.value = error.message
    deliveryAreas.value = []
  } finally {
    isLoading.value = false
  }
}

async function selectArea(area) {
  selectedArea.value = area
  areaForm.value = {
    areaCode: area.code || '',
    areaName: area.name || '',
    description: area.raw?.description || '',
    priority: area.raw?.priority === undefined || area.raw?.priority === null ? '' : String(area.raw.priority),
    activeFlag: area.raw?.activeFlag !== false,
  }

  try {
    mappings.value = await deliveryAreaApi.listMappings(area.id)
    const firstMapping = mappings.value[0]
    mappingForm.value = {
      provinceCode: firstMapping?.provinceCode || '',
      districtCode: firstMapping?.districtCode || '',
      wardCode: firstMapping?.wardCode || '',
      routeCode: firstMapping?.routeCode || '',
    }
  } catch (error) {
    errorMessage.value = error.message
    mappings.value = []
  }
}

function startNewArea() {
  selectedArea.value = null
  areaForm.value = {
    areaCode: '',
    areaName: '',
    description: '',
    priority: '',
    activeFlag: true,
  }
  mappingForm.value = {
    provinceCode: '',
    districtCode: '',
    wardCode: '',
    routeCode: '',
  }
  mappings.value = []
}

async function saveAreaAndMapping() {
  isSaving.value = true
  errorMessage.value = ''

  try {
    const payload = {
      areaName: areaForm.value.areaName.trim(),
      description: areaForm.value.description.trim() || undefined,
      priority: areaForm.value.priority === '' ? undefined : Number(areaForm.value.priority),
      activeFlag: areaForm.value.activeFlag,
    }
    const area = selectedArea.value?.id
      ? await deliveryAreaApi.update(selectedArea.value.id, payload)
      : await deliveryAreaApi.create({
          ...payload,
          areaCode: areaForm.value.areaCode.trim(),
        })

    if (mappingForm.value.provinceCode.trim()) {
      const mappingPayload = {
        provinceCode: mappingForm.value.provinceCode.trim(),
        districtCode: mappingForm.value.districtCode.trim() || undefined,
        wardCode: mappingForm.value.wardCode.trim() || undefined,
        routeCode: mappingForm.value.routeCode.trim() || undefined,
      }
      const mapping = mappings.value[0]

      if (mapping?.id && selectedArea.value?.id) {
        await deliveryAreaApi.updateMapping(selectedArea.value.id, mapping.id, mappingPayload)
      } else {
        await deliveryAreaApi.createMapping(area.id, mappingPayload)
      }
    }

    await loadDeliveryAreas()
    const saved = deliveryAreas.value.find((item) => item.id === area.id)
    if (saved) await selectArea(saved)
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

let searchTimer
watch(query, () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(loadDeliveryAreas, 300)
})

onMounted(loadDeliveryAreas)
</script>

<template>
  <PageHeader
    title="Delivery Areas"
    description="Configure delivery zones, geographic mapping, and active area coverage."
    :actions="[{ id: 'new-area', label: 'New Area', variant: 'primary', icon: 'add' }]"
    @action="(action) => action.id === 'new-area' && startNewArea()"
  />

  <section class="split-layout">
    <div class="stack">
      <section class="toolbar">
        <BaseInput v-model="query" class="toolbar__search" icon="search" placeholder="Filter area by name or code..." />
      </section>
      <p v-if="isLoading" class="feedback-message">Loading delivery areas...</p>
      <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
      <DataTable class="desktop-table" :columns="columns" :rows="deliveryAreas" @row-action="({ row }) => selectArea(row)" />

      <footer class="table-card__footer pagination-footer">
        <p>Showing <strong>{{ deliveryAreas.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, total) }}</strong> of <strong>{{ total }}</strong></p>
        <div class="pagination">
          <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
          <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
          <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
        </div>
      </footer>

      <section class="mobile-list">
        <RecordCard
          v-for="area in deliveryAreas"
          :key="area.id"
          :title="area.name"
          :eyebrow="area.code"
          :status="area.status"
          :meta="[
            { label: 'Priority', value: area.drivers },
            { label: 'Description', value: area.dailyOrders },
          ]"
          @click="selectArea(area)"
        />
      </section>
    </div>

    <aside class="panel">
      <div class="panel__header">
        <h2>Area Details</h2>
        <p>{{ selectedAreaSubtitle }}</p>
      </div>
      <div class="form-grid form-grid--single">
        <FormField v-model="areaForm.areaCode" label="Area Code" />
        <FormField v-model="areaForm.areaName" label="Area Name" />
        <FormField v-model="areaForm.description" label="Description" />
        <FormField v-model="areaForm.priority" label="Priority" type="number" />
      </div>
      <div class="panel__header panel__header--spaced">
        <h2>Mapping Configuration</h2>
      </div>
      <div class="form-grid form-grid--single">
        <FormField v-model="mappingForm.provinceCode" label="Province Code" />
        <FormField v-model="mappingForm.districtCode" label="District Code" />
        <FormField v-model="mappingForm.wardCode" label="Ward Code" />
        <FormField v-model="mappingForm.routeCode" label="Route Code" />
      </div>
      <div class="map-placeholder">
        <span v-for="mapping in mappings" :key="mapping.id">{{ mapping.routeCode || mapping.provinceCode }}</span>
      </div>
      <BaseButton variant="primary" icon="save" full-width @click="saveAreaAndMapping">
        {{ isSaving ? 'Saving...' : 'Save Mapping' }}
      </BaseButton>
    </aside>
  </section>
</template>
