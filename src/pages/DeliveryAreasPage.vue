<script setup>
import BaseInput from '../components/BaseInput.vue'
import BaseButton from '../components/BaseButton.vue'
import DataTable from '../components/DataTable.vue'
import FormField from '../components/FormField.vue'
import PageHeader from '../components/PageHeader.vue'
import RecordCard from '../components/RecordCard.vue'
import { deliveryAreas, selectOptions } from '../data/system'

const columns = [
  { key: 'code', label: 'Area Code', type: 'code' },
  { key: 'name', label: 'Area Name', type: 'strong' },
  { key: 'province', label: 'Province' },
  { key: 'district', label: 'District' },
  { key: 'status', label: 'Status', type: 'status' },
]
</script>

<template>
  <PageHeader
    title="Delivery Areas"
    description="Configure delivery zones, geographic mapping, and active area coverage."
    :actions="[{ label: 'New Area', variant: 'primary', icon: 'add' }]"
  />

  <section class="split-layout">
    <div class="stack">
      <section class="toolbar">
        <BaseInput class="toolbar__search" icon="search" placeholder="Filter area by name or code..." />
      </section>
      <DataTable class="desktop-table" :columns="columns" :rows="deliveryAreas" />
      <section class="mobile-list">
        <RecordCard
          v-for="area in deliveryAreas"
          :key="area.id"
          :title="area.name"
          :eyebrow="area.code"
          :status="area.status"
          :meta="[
            { label: 'Drivers', value: area.drivers },
            { label: 'Daily Orders', value: area.dailyOrders },
          ]"
        />
      </section>
    </div>

    <aside class="panel">
      <div class="panel__header">
        <h2>Area Details</h2>
      </div>
      <div class="form-grid form-grid--single">
        <FormField label="Area Code" model-value="AREA-01" />
        <FormField label="Area Name" model-value="Downtown Core" />
      </div>
      <div class="panel__header panel__header--spaced">
        <h2>Mapping Configuration</h2>
      </div>
      <div class="form-grid form-grid--single">
        <FormField label="Province" type="select" :options="selectOptions.province" />
        <FormField label="District" type="select" :options="selectOptions.district" />
        <FormField label="Ward" type="select" :options="selectOptions.ward" />
      </div>
      <div class="map-placeholder">
        <span>10001</span>
        <span>10002</span>
        <span>10003</span>
        <span>10004</span>
      </div>
      <BaseButton variant="primary" icon="save" full-width>Save Mapping</BaseButton>
    </aside>
  </section>
</template>
