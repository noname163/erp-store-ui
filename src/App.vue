<script setup>
import { computed, ref } from 'vue'
import BaseButton from './components/BaseButton.vue'
import IconSymbol from './components/IconSymbol.vue'
import CustomerFormPage from './pages/CustomerFormPage.vue'
import CustomersPage from './pages/CustomersPage.vue'
import BreadStopsPage from './pages/BreadStopsPage.vue'
import DeliveryAreasPage from './pages/DeliveryAreasPage.vue'
import DeliveryListPage from './pages/DeliveryListPage.vue'
import DeliveryPlanningPage from './pages/DeliveryPlanningPage.vue'
import OrderListPage from './pages/OrderListPage.vue'
import OrderPage from './pages/OrderPage.vue'
import PricingPage from './pages/PricingPage.vue'
import MaterialsPage from './pages/MaterialsPage.vue'
import ProductsPage from './pages/ProductsPage.vue'
import CategoriesPage from './pages/CategoriesPage.vue'
import { systemPages } from './data/system'

const activePageId = ref('customers')
const editingCustomerId = ref(null)
const breadTripId = ref(null)
const editingDeliveryId = ref(null)
const editingOrderId = ref(null)

const pageComponents = {
  customers: CustomersPage,
  'customer-form': CustomerFormPage,
  orders: OrderListPage,
  'order-form': OrderPage,
  pricing: PricingPage,
  'delivery-areas': DeliveryAreasPage,
  'delivery-list': DeliveryListPage,
  'bread-stops': BreadStopsPage,
  'delivery-planning': DeliveryPlanningPage,
  products: ProductsPage,
  categories: CategoriesPage,
  materials: MaterialsPage,
}

const activePage = computed(() => systemPages.find((page) => page.id === activePageId.value) || systemPages[0])
const ActivePageComponent = computed(() => pageComponents[activePage.value.id])
const visiblePages = computed(() => systemPages.filter((page) => !page.hidden))
const mobilePages = computed(() =>
  ['customers', 'products', 'materials', 'orders', 'pricing', 'bread-stops'].map((id) =>
    systemPages.find((page) => page.id === id),
  ),
)

function setPage(pageId, tripId = null) {
  breadTripId.value = tripId
  activePageId.value = pageId
}

function handlePageAction(action, payload = null) {
  if (action === 'open-customer-form') {
    editingCustomerId.value = payload || null
    setPage('customer-form')
  }

  if (action === 'close-customer-form') {
    editingCustomerId.value = null
    setPage('customers')
  }

  if (action === 'open-delivery-planning') {
    editingDeliveryId.value = payload || null
    setPage('delivery-planning')
  }

  if (action === 'close-delivery-planning') {
    editingDeliveryId.value = null
    setPage('delivery-list')
  }

  if (action === 'open-order-form') {
    editingOrderId.value = payload || null
    setPage('order-form')
  }

  if (action === 'close-order-form') {
    editingOrderId.value = null
    setPage('orders')
  }
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar" aria-label="Main navigation">
      <div class="sidebar__brand">
        <span class="sidebar__title">Admin Panel</span>
        <span class="sidebar__subtitle">Operations Manager</span>
      </div>

      <nav class="sidebar__nav">
        <button
          v-for="item in visiblePages"
          :key="item.id"
          type="button"
          class="sidebar__link"
          :class="{ 'sidebar__link--active': activePageId === item.id }"
          @click="setPage(item.id)"
        >
          <IconSymbol :name="item.icon" />
          <span>{{ item.label }}</span>
        </button>
      </nav>

      <div class="sidebar__footer">
        <BaseButton variant="primary" full-width>Support Ticket</BaseButton>
        <button class="sidebar__utility" type="button">
          <IconSymbol name="help" size="18" />
          Help Center
        </button>
        <button class="sidebar__utility" type="button">
          <IconSymbol name="logout" size="18" />
          Logout
        </button>
      </div>
    </aside>

    <div class="workspace">
      <header class="topbar">
        <div class="topbar__left">
          <IconSymbol class="topbar__menu" name="menu" />
          <span class="topbar__brand">Nexus ERP</span>
          <nav class="topbar__nav" aria-label="Workspace navigation">
            <button
              v-for="section in ['Directory', 'Sales', 'Operations', 'Inventory']"
              :key="section"
              type="button"
              :class="{ 'topbar__nav-item--active': activePage.section === section }"
            >
              {{ section }}
            </button>
          </nav>
        </div>

        <div class="topbar__right">
          <button class="icon-button" type="button" aria-label="Notifications">
            <IconSymbol name="notifications" />
          </button>
          <button class="icon-button" type="button" aria-label="Applications">
            <IconSymbol name="apps" />
          </button>
          <div class="profile">
            <div class="profile__text">
              <strong>Admin Manager</strong>
              <span>ID: 94821</span>
            </div>
            <div class="avatar avatar--primary">AD</div>
          </div>
        </div>
      </header>

      <main class="content">
        <component
          :is="ActivePageComponent"
          :customer-id="editingCustomerId"
          :initial-trip-id="breadTripId"
          @open-bread-trip="(id) => setPage('bread-stops', id)"
          :delivery-id="editingDeliveryId"
          :order-id="editingOrderId"
          @open-customer-form="(id) => handlePageAction('open-customer-form', id)"
          @close="() => handlePageAction('close-customer-form')"
          @open-delivery-planning="(id) => handlePageAction('open-delivery-planning', id)"
          @close-delivery-planning="() => handlePageAction('close-delivery-planning')"
          @open-order-form="(id) => handlePageAction('open-order-form', id)"
          @close-order-form="() => handlePageAction('close-order-form')"
        />
      </main>
    </div>

    <button class="floating-action" type="button" :aria-label="`Create on ${activePage.label}`">
      <IconSymbol name="add" size="32" />
    </button>

    <nav class="mobile-nav" aria-label="Mobile navigation">
      <button
        v-for="item in mobilePages"
        :key="item.id"
        type="button"
        class="mobile-nav__link"
        :class="{ 'mobile-nav__link--active': activePageId === item.id }"
        @click="setPage(item.id)"
      >
        <IconSymbol :name="item.mobileIcon || item.icon" />
        <span>{{ item.label.replace('Delivery Areas', 'Delivery') }}</span>
      </button>
    </nav>
  </div>
</template>
