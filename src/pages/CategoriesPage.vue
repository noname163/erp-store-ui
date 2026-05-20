<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import BaseDrawer from '../components/BaseDrawer.vue'
import BaseInput from '../components/BaseInput.vue'
import BaseSelect from '../components/BaseSelect.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { categoryApi } from '../services/storeApi'

const columns = [
  { key: 'code', label: 'Category Code', type: 'code' },
  { key: 'name', label: 'Category Name', type: 'strong' },
  { key: 'status', label: 'Status', type: 'status' },
  { key: 'actions', label: 'Actions', type: 'actions', align: 'right' },
]

const rowActions = [
  { name: 'edit', icon: 'edit', label: 'Edit' },
  { name: 'delete', icon: 'delete', label: 'Delete' },
]

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
]

const categories = ref([])
const selectedCategory = ref(null)
const searchTerm = ref('')
const statusFilter = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
const isDrawerOpen = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
let searchTimer

// Pagination
const page = ref(0)
const size = ref(25)
const total = ref(0)
function canPrev() { return page.value > 0 }
function canNext() { return (page.value + 1) * size.value < total.value }
function prevPage() { if (!canPrev()) return; page.value -= 1; loadCategories() }
function nextPage() { if (!canNext()) return; page.value += 1; loadCategories() }

const categoryForm = ref(emptyCategoryForm())

const drawerSubtitle = computed(() =>
  selectedCategory.value?.id
    ? `Modify ${selectedCategory.value.code}`
    : 'Create a new product category',
)

function emptyCategoryForm() {
  return {
    categoryCode: '',
    categoryName: '',
    status: 'ACTIVE',
  }
}

function normalizeStatus(status = 'ACTIVE') {
  return String(status).toLowerCase() === 'inactive' ? 'inactive' : 'active'
}

function mapCategory(category) {
  return {
    id: category.id,
    code: category.categoryCode,
    name: category.categoryName,
    status: normalizeStatus(category.status),
    raw: category,
  }
}

async function loadCategories() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await categoryApi.list({
      keyword: searchTerm.value.trim(),
      status: statusFilter.value,
      page: page.value,
      size: size.value,
      sort: ['categoryName,asc'],
    })
    categories.value = (response?.content || []).map(mapCategory)
    total.value = response?.totalElements ?? (response?.content?.length || categories.value.length)
  } catch (error) {
    errorMessage.value = error.message
    categories.value = []
  } finally {
    isLoading.value = false
  }
}

function openCreateDrawer() {
  selectedCategory.value = null
  categoryForm.value = emptyCategoryForm()
  successMessage.value = ''
  isDrawerOpen.value = true
}

function openEditDrawer(category) {
  selectedCategory.value = category
  categoryForm.value = {
    categoryCode: category.code || '',
    categoryName: category.name || '',
    status: category.raw?.status || 'ACTIVE',
  }
  successMessage.value = ''
  isDrawerOpen.value = true
}

function handleRowAction({ action, row }) {
  if (action === 'edit') openEditDrawer(row)
  if (action === 'delete') deleteCategory(row)
}

async function saveCategory() {
  isSaving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const payload = {
      categoryName: categoryForm.value.categoryName.trim(),
      status: categoryForm.value.status || undefined,
    }

    if (selectedCategory.value?.id) {
      await categoryApi.update(selectedCategory.value.id, payload)
      successMessage.value = 'Category updated.'
    } else {
      await categoryApi.create({
        ...payload,
        categoryCode: categoryForm.value.categoryCode.trim(),
      })
      successMessage.value = 'Category created.'
    }

    isDrawerOpen.value = false
    await loadCategories()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSaving.value = false
  }
}

async function deleteCategory(category) {
  if (!window.confirm(`Delete category ${category.code}?`)) return

  isLoading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await categoryApi.delete(category.id)
    successMessage.value = 'Category deleted.'
    await loadCategories()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isLoading.value = false
  }
}

watch([searchTerm, statusFilter], () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(loadCategories, 250)
})

onMounted(loadCategories)
</script>

<template>
  <PageHeader
    title="Category Management"
    description="Maintain product categories used across the catalog."
    :actions="[{ id: 'new-category', label: 'Create Category', variant: 'primary', icon: 'add' }]"
    @action="(action) => action.id === 'new-category' && openCreateDrawer()"
  />

  <section class="toolbar">
    <BaseInput v-model="searchTerm" class="toolbar__search" icon="search" placeholder="Search code or name..." />
    <div class="toolbar__filters">
      <BaseSelect v-model="statusFilter" :options="statusOptions" />
    </div>
  </section>

  <p v-if="isLoading" class="feedback-message">Loading categories...</p>
  <p v-else-if="errorMessage" class="feedback-message feedback-message--error">{{ errorMessage }}</p>
  <p v-else-if="successMessage" class="feedback-message feedback-message--success">{{ successMessage }}</p>

  <DataTable
    class="desktop-table"
    :columns="columns"
    :rows="categories"
    :row-actions="rowActions"
    empty-text="No categories found."
    @row-action="handleRowAction"
  />

  <footer class="table-card__footer pagination-footer">
    <p>Showing <strong>{{ categories.length ? page*size + 1 : 0 }}</strong> to <strong>{{ Math.min((page+1)*size, total) }}</strong> of <strong>{{ total }}</strong></p>
    <div class="pagination">
      <BaseButton variant="ghost" icon="chevron_left" :disabled="!canPrev()" @click="prevPage" />
      <button class="pagination__page pagination__page--active" type="button">{{ page + 1 }}</button>
      <BaseButton variant="ghost" icon="chevron_right" :disabled="!canNext()" @click="nextPage" />
    </div>
  </footer>

  <section class="mobile-list">
    <div v-for="category in categories" :key="category.id" class="record-card-shell">
      <RecordCard
        :title="category.name"
        :eyebrow="category.code"
        :status="category.status"
        :meta="[{ label: 'Status', value: category.raw?.status || '-' }]"
      />
      <div class="record-card-actions">
        <BaseButton variant="secondary" icon="edit" @click="openEditDrawer(category)">Edit</BaseButton>
        <BaseButton variant="secondary" icon="delete" @click="deleteCategory(category)">Delete</BaseButton>
      </div>
    </div>
  </section>

  <BaseDrawer
    title="Edit Category"
    :subtitle="drawerSubtitle"
    :open="isDrawerOpen"
    @close="isDrawerOpen = false"
  >
    <div class="form-grid form-grid--single">
      <FormField v-model="categoryForm.categoryName" label="Category Name" />
      <FormField v-model="categoryForm.categoryCode" label="Category Code" />
      <FormField v-model="categoryForm.status" label="Status" type="select" :options="statusOptions.slice(1)" />
    </div>

    <div class="drawer-info">
      <span class="drawer-info__icon">i</span>
      <p>Category code is locked after creation to preserve product references.</p>
    </div>

    <template #footer>
      <BaseButton variant="secondary" @click="isDrawerOpen = false">Discard</BaseButton>
      <BaseButton variant="primary" icon="save" @click="saveCategory">
        {{ isSaving ? 'Saving...' : 'Save Changes' }}
      </BaseButton>
    </template>
  </BaseDrawer>
</template>
