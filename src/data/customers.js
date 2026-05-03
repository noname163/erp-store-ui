export const navItems = [
  { label: 'Dashboard', icon: 'dashboard', mobileIcon: 'home' },
  { label: 'Customers', icon: 'group', mobileIcon: 'person', active: true },
  { label: 'Financials', icon: 'payments', mobileIcon: 'receipt_long' },
  { label: 'Operations', icon: 'settings_accessibility', mobileIcon: 'route' },
  { label: 'Reports', icon: 'analytics', mobileIcon: 'more_horiz' },
  { label: 'Settings', icon: 'settings' },
]

export const statusOptions = [
  { value: '', label: 'Status: All' },
  { value: 'active', label: 'Active' },
  { value: 'review', label: 'Review' },
  { value: 'inactive', label: 'Inactive' },
]

export const regionOptions = [
  { value: '', label: 'Region: Global' },
  { value: 'na', label: 'North America' },
  { value: 'eu', label: 'Europe' },
  { value: 'as', label: 'Asia' },
]

export const quickFilters = [
  { value: 'all', label: 'All Customers' },
  { value: 'high-value', label: 'High Value' },
  { value: 'pending-sync', label: 'Pending Sync' },
  { value: 'inactive', label: 'Inactive' },
]

export const customers = [
  {
    code: 'CUST-8821',
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    phone: '+1 (555) 012-3456',
    status: 'active',
    createdAt: 'Oct 24, 2023',
    region: 'na',
    initials: 'JD',
    volume: '$42,500.00',
    volumeValue: 42500,
    avatarClass: 'avatar--blue',
  },
  {
    code: 'CUST-8822',
    name: 'Marcus Smith',
    email: 'marcus.s@nexus.io',
    phone: '+44 20 7946 0958',
    status: 'active',
    createdAt: 'Oct 26, 2023',
    region: 'eu',
    initials: 'MS',
    volume: '$72,900.00',
    volumeValue: 72900,
    avatarClass: 'avatar--slate',
  },
  {
    code: 'CUST-8823',
    name: 'Elena Lopez',
    email: 'elena@techcorp.com',
    phone: '+34 91 123 4567',
    status: 'review',
    createdAt: 'Nov 02, 2023',
    region: 'eu',
    initials: 'EL',
    volume: '$12,240.00',
    volumeValue: 12240,
    avatarClass: 'avatar--amber',
  },
  {
    code: 'CUST-8824',
    name: 'Satoshi Kim',
    email: 'kim.s@logisticspro.jp',
    phone: '+81 3 4567 8901',
    status: 'active',
    createdAt: 'Nov 05, 2023',
    region: 'as',
    initials: 'SK',
    volume: '$105,700.00',
    volumeValue: 105700,
    avatarClass: 'avatar--teal',
  },
  {
    code: 'CUST-6623',
    name: 'Echo Industries',
    email: 'ops@echo.example',
    phone: '+1 (555) 771-1000',
    status: 'inactive',
    createdAt: 'Nov 12, 2023',
    region: 'na',
    initials: 'EI',
    volume: '$0.00',
    volumeValue: 0,
    avatarClass: 'avatar--slate',
  },
]

export const kpis = [
  {
    label: 'New Acquisitions',
    value: '+24',
    note: '12% vs last month',
    icon: 'person_add',
    tone: 'success',
  },
  {
    label: 'Churn Rate',
    value: '1.2%',
    note: 'Below target threshold',
    icon: 'analytics',
    tone: 'info',
  },
  {
    label: 'Average Lifetime Value',
    value: '$12,450',
    note: 'Updated daily at midnight',
    icon: 'paid',
    tone: 'neutral',
  },
]
