export const systemPages = [
  { id: 'customers', label: 'Customers', icon: 'group', mobileIcon: 'person', section: 'Directory' },
  {
    id: 'customer-form',
    label: 'Customer Form',
    icon: 'person_add',
    mobileIcon: 'person_add',
    section: 'Directory',
    hidden: true,
  },
  { id: 'orders', label: 'Orders', icon: 'receipt_long', mobileIcon: 'receipt_long', section: 'Sales' },
  {
    id: 'order-form',
    label: 'Order Form',
    icon: 'receipt_long',
    mobileIcon: 'receipt_long',
    section: 'Sales',
    hidden: true,
  },
  { id: 'pricing', label: 'Pricing', icon: 'payments', mobileIcon: 'payments', section: 'Sales' },
  { id: 'delivery-areas', label: 'Delivery Areas', icon: 'map', mobileIcon: 'route', section: 'Operations' },
  { id: 'delivery-list', label: 'Deliveries', icon: 'local_shipping', mobileIcon: 'local_shipping', section: 'Operations' },
  { id: 'bread-stops', label: 'Bread stops', icon: 'local_shipping', mobileIcon: 'local_shipping', section: 'Operations' },
  { id: 'delivery-planning', label: 'Delivery Planning', icon: 'local_shipping', mobileIcon: 'local_shipping', section: 'Operations', hidden: true },
  { id: 'products', label: 'Products', icon: 'inventory_2', mobileIcon: 'inventory_2', section: 'Inventory' },
  { id: 'categories', label: 'Categories', icon: 'category', mobileIcon: 'category', section: 'Inventory' },
  { id: 'materials', label: 'Materials', icon: 'category', mobileIcon: 'category', section: 'Inventory' },
]

export const products = [
  {
    id: 'PRD-1001',
    code: 'PRD-1001',
    name: 'Industrial Sensor Hub v4',
    category: 'Industrial Automation',
    basePrice: '$249.99',
    status: 'active',
    stock: 'In Stock',
  },
  {
    id: 'PRD-2048',
    code: 'PRD-2048',
    name: 'Network Gateway Pro',
    category: 'Connectivity',
    basePrice: '$185.00',
    status: 'review',
    stock: 'Low Stock',
  },
  {
    id: 'PRD-3105',
    code: 'PRD-3105',
    name: 'Executive Series Chrono',
    category: 'Premium Goods',
    basePrice: '$1,200.00',
    status: 'inactive',
    stock: 'Out of Stock',
  },
]

export const pricingRules = [
  {
    id: 'RULE-100',
    customer: 'Global Logistics Corp',
    product: 'Enterprise Cloud Pack',
    pricingType: 'Contractual',
    value: '$120.00',
    period: 'Jan 01, 2024 - Dec 12, 2024',
    status: 'active',
  },
  {
    id: 'RULE-101',
    customer: 'Northside Retailers',
    product: 'Dedicated API Tier',
    pricingType: 'Promotional',
    value: '15% off',
    period: 'Oct 01, 2024 - Jan 01, 2025',
    status: 'active',
  },
  {
    id: 'RULE-102',
    customer: 'QuickMart Chain',
    product: 'Premium Support Addon',
    pricingType: 'Standard Override',
    value: '$39.00',
    period: 'Draft',
    status: 'inactive',
  },
]

export const deliveryAreas = [
  {
    id: 'AREA-01',
    code: 'AREA-01',
    name: 'Downtown Core',
    province: 'New York',
    district: 'Manhattan',
    ward: 'Financial District',
    drivers: '12',
    dailyOrders: '148',
    status: 'active',
  },
  {
    id: 'AREA-02',
    code: 'AREA-02',
    name: 'North Heights',
    province: 'New York',
    district: 'Brooklyn',
    ward: 'Upper East Side',
    drivers: '8',
    dailyOrders: '92',
    status: 'active',
  },
  {
    id: 'AREA-03',
    code: 'AREA-03',
    name: 'West Gate',
    province: 'California',
    district: 'Queens',
    ward: 'SoHo',
    drivers: '0',
    dailyOrders: '0',
    status: 'inactive',
  },
]

export const orderItems = [
  {
    id: 'ITEM-01',
    product: 'Industrial Sensor Hub v4',
    quantity: '12',
    unitPrice: '$249.99',
    lineAmount: '$2,999.88',
  },
  {
    id: 'ITEM-02',
    product: 'Network Gateway Pro',
    quantity: '4',
    unitPrice: '$185.00',
    lineAmount: '$740.00',
  },
  {
    id: 'ITEM-03',
    product: 'Wireless Transceiver',
    quantity: '8',
    unitPrice: '$72.50',
    lineAmount: '$580.00',
  },
]

export const loadPlan = [
  {
    id: 'LOAD-01',
    product: 'Enterprise Cloud Pack',
    plannedQty: '120',
    actualLoaded: '118',
    action: 'Adjust',
  },
  {
    id: 'LOAD-02',
    product: 'Industrial Sensor Hub v4',
    plannedQty: '64',
    actualLoaded: '64',
    action: 'Adjust',
  },
  {
    id: 'LOAD-03',
    product: 'Power Module Gen 2',
    plannedQty: '90',
    actualLoaded: '86',
    action: 'Adjust',
  },
]

export const customerAllocations = [
  {
    id: 'ALLOC-01',
    customer: 'Global Logistics Inc.',
    product: 'Sensor Hub',
    qty: '24',
    expectedPrice: '$249.99',
    expectedAmount: '$5,999.76',
  },
  {
    id: 'ALLOC-02',
    customer: 'TechFlow Systems',
    product: 'Gateway Pro',
    qty: '18',
    expectedPrice: '$185.00',
    expectedAmount: '$3,330.00',
  },
]

export const addresses = [
  {
    id: 'ADDR-01',
    label: 'Main Warehouse',
    type: 'Primary',
    address: '81 Hudson Yard, Manhattan, NY 10001',
  },
  {
    id: 'ADDR-02',
    label: 'Retail Outlet B',
    type: 'Secondary',
    address: '240 Market Street, Brooklyn, NY 11201',
  },
]

export const selectOptions = {
  customers: [
    { value: '', label: 'Select Customer...' },
    { value: 'global-logistics', label: 'Global Logistics Inc.' },
    { value: 'techflow', label: 'TechFlow Systems' },
    { value: 'nordic', label: 'Nordic Retail Group' },
  ],
  paymentTerms: [
    { value: 'net-30', label: 'Net 30' },
    { value: 'net-60', label: 'Net 60' },
    { value: 'receipt', label: 'Due on Receipt' },
    { value: 'prepaid', label: 'Prepaid' },
  ],
  products: [
    { value: '', label: 'Select a product...' },
    { value: 'cloud-pack', label: 'Enterprise Cloud Pack' },
    { value: 'api-tier', label: 'Dedicated API Tier' },
    { value: 'support', label: 'Premium Support Addon' },
  ],
  pricingType: [
    { value: 'fixed', label: 'Fixed Price' },
    { value: 'discount', label: 'Discount Percent' },
  ],
  province: [
    { value: 'ny', label: 'New York' },
    { value: 'ca', label: 'California' },
    { value: 'tx', label: 'Texas' },
  ],
  district: [
    { value: 'manhattan', label: 'Manhattan' },
    { value: 'brooklyn', label: 'Brooklyn' },
    { value: 'queens', label: 'Queens' },
  ],
  ward: [
    { value: 'financial', label: 'Financial District' },
    { value: 'upper-east', label: 'Upper East Side' },
    { value: 'soho', label: 'SoHo' },
  ],
  vehicle: [
    { value: 'vh-402', label: 'Freightliner M2 - VH-402' },
    { value: 'vh-105', label: 'Isuzu NPR - VH-105' },
    { value: 'vh-089', label: 'Ford Transit - VH-089' },
  ],
  driver: [
    { value: 'jameson', label: 'Jameson Carter' },
    { value: 'maria', label: 'Maria Rodriguez' },
    { value: 'david', label: 'David Chen' },
  ],
}
