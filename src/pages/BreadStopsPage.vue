<script setup>
import { onMounted, ref } from 'vue'
import { customerApi, deliveryApi, productApi } from '../services/storeApi'
import { savedPlan, beginPlan, finishPlan } from '../services/stopPlanAttempt'
import { breadRequest } from '../services/breadApi'

const props = defineProps({ initialTripId: Number })
const trips = ref([]), customers = ref([]), products = ref([])
const trip = ref(''), stops = ref([]), selected = ref(null), detail = ref(null)
const tripPlan = ref(null)
const customer = ref(''), employee = ref(''), date = ref('')
const items = ref([]), payments = ref([]), reason = ref(''), note = ref('')
const rejectionReason = ref('')
const correctedProduct = ref(''), correctedPrice = ref(''), correctionReason = ref('')
const busy = ref(false), error = ref(''), message = ref(''), pending = ref(null)
const planAttempt = ref(savedPlan(sessionStorage))
const newItem = () => ({ productId: '', deliveredQty: '', exchangedQty: '0', returnedQty: '0' })
const name = id => products.value.find(p => p.id === id)?.productName || String(id)
async function action(fn) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  message.value = ''
  try { await fn() } catch (e) { error.value = e.message === 'PRICE_NOT_FOUND' ? 'No price is effective on the delivery date. The stop remains in draft.' : e.message }
  finally { busy.value = false }
}
async function catalog(api) {
  const rows = []
  for (let page = 0; ; page++) {
    const result = await api.list({ page, size: 100 })
    rows.push(...(result.content ?? result))
    if (page + 1 >= (result.totalPages ?? 1)) return rows
  }
}
onMounted(() => action(async () => {
  ;[trips.value, customers.value, products.value] = await Promise.all([
    catalog(deliveryApi), catalog(customerApi), catalog(productApi),
  ])
  if (props.initialTripId && trips.value.some(t => t.id === props.initialTripId)) {
    trip.value = props.initialTripId
    await chooseTrip()
  }
}))
async function refresh() {
  stops.value = await breadRequest('?tripId=' + encodeURIComponent(trip.value))
}
async function chooseTrip() {
  selected.value = null
  detail.value = null
  stops.value = []
  date.value = trips.value.find(t => t.id === trip.value)?.deliveryDate || ''
  tripPlan.value = null
  if (trip.value) {
    await refresh()
    tripPlan.value = await breadRequest('/trips/' + trip.value)
  }
}
async function editTrip() {
  const plan = tripPlan.value.plan
  await breadRequest('/trips/' + trip.value, {
    revision: plan.planning_revision, routeName: plan.route_name,
    destinationNote: plan.destination_note, note: plan.note,
  }, 'PATCH')
  tripPlan.value = await breadRequest('/trips/' + trip.value)
  message.value = 'Trip updated.'
}
async function select(stop) {
  detail.value = null
  selected.value = stop
  detail.value = await breadRequest('/' + stop.id)
  rejectionReason.value = ''
  items.value = [newItem()]
  payments.value = []
  reason.value = note.value = correctedProduct.value = correctedPrice.value = correctionReason.value = ''
}
async function plan() {
  planAttempt.value = beginPlan(sessionStorage, {
    tripId: trip.value, customerId: customer.value, employeeRef: employee.value, deliveryDate: date.value,
  })
  let result
  try {
    result = await breadRequest('', planAttempt.value)
  } catch (e) {
    if ([400, 403, 409].includes(e.status)) {
      finishPlan(sessionStorage)
      planAttempt.value = null
    }
    throw e
  }
  trip.value = planAttempt.value.tripId
  planAttempt.value = null
  finishPlan(sessionStorage)
  await chooseTrip()
  await select(stops.value.find(s => s.id === result.deliveryId))
  message.value = 'Stop planned.'
}
async function confirm() {
  if (!pending.value) {
    pending.value = {
      deliveryId: selected.value.id, version: selected.value.version, idempotencyKey: crypto.randomUUID(),
      items: items.value.map(i => ({ ...i })), payments: payments.value.map(p => ({ ...p })),
      discrepancyReason: reason.value || null,
    }
  }
  let result
  try { result = await breadRequest('/confirm', pending.value) }
  catch (e) {
    if ([400,401,403,404].includes(e.status) || (e.status === 409 && e.message !== 'IDEMPOTENCY_REQUEST_IN_PROGRESS')) pending.value = null
    throw e
  }
  pending.value = null
  await refresh()
  await select(stops.value.find(s => s.id === result.deliveryId))
  message.value = 'Confirmed · ' + result.paymentStatus
}
async function manage(operation, payload) {
  const id = selected.value.id
  await breadRequest('/' + id + '/' + operation, payload)
  await refresh()
  await select(stops.value.find(s => s.id === id))
  message.value = 'Saved.'
}
</script>

<template>
  <section class="bread">
    <h1>Bread stops</h1>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="message" role="status">{{ message }}</p>
    <fieldset :disabled="busy || !!pending">
      <label>Vehicle trip <select aria-label="Vehicle trip" v-model="trip" @change="action(chooseTrip)">
        <option value="">Select a trip</option>
        <option v-for="t in trips" :key="t.id" :value="t.id">{{ t.deliveryCode }} · {{ t.deliveryDate }}</option>
      </select></label>
    </fieldset>
    <button v-if="planAttempt" :disabled="busy" @click="action(plan)">Retry saved stop plan</button>
    <template v-if="trip">
      <form v-if="tripPlan?.canEdit" @submit.prevent="action(editTrip)">
        <fieldset :disabled="busy || !!pending"><legend>Trip details</legend>
          <label>Route name <input v-model="tripPlan.plan.route_name" maxlength="100"></label>
          <label>Destination note <input v-model="tripPlan.plan.destination_note"></label>
          <label>Trip note <input v-model="tripPlan.plan.note"></label>
          <button>Save trip details</button>
        </fieldset>
      </form>
      <form @submit.prevent="action(plan)">
        <fieldset :disabled="busy || !!pending || !!planAttempt"><legend>Plan customer stop</legend>
          <label>Customer <select aria-label="Customer" v-model="customer" required><option value="">Select customer</option>
            <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.customerName }}</option>
          </select></label>
          <label>Assigned employee reference <input v-model.trim="employee" required maxlength="200"></label>
          <label>Delivery date <input type="date" v-model="date" required></label><button>Plan stop</button>
        </fieldset>
      </form>
      <h2>Customer stops</h2>
      <button v-for="s in stops" :key="s.id" :disabled="busy || !!pending" @click="action(() => select(s))">
        #{{ s.id }} · {{ s.customer_name }} · {{ s.status }}
      </button>
    </template>
    <article v-if="detail && selected">
      <h2>{{ selected.customer_name }} · #{{ selected.id }}</h2>
      <form v-if="detail.canConfirm && selected.status === 'DRAFT'" @submit.prevent="action(confirm)">
        <fieldset :disabled="busy || !!pending"><legend>Delivered products</legend>
          <div v-for="(i,n) in items" :key="n" class="row">
            <label>Product <select aria-label="Product" v-model="i.productId" required><option value="">Select product</option>
              <option v-for="p in products" :key="p.id" :value="p.id">{{ p.productName }}</option>
            </select></label>
            <label>Delivered <input v-model="i.deliveredQty" required type="number" min="0" step=".001"></label>
            <label>Exchanged <input v-model="i.exchangedQty" required type="number" min="0" step=".001"></label>
            <label>Returned <input v-model="i.returnedQty" required type="number" min="0" step=".001"></label>
            <button type="button" v-if="items.length > 1" @click="items.splice(n,1)">Remove product</button>
          </div>
          <button type="button" @click="items.push(newItem())">Add product</button>
        </fieldset>
        <fieldset :disabled="busy || !!pending"><legend>Money received</legend>
          <div v-for="(p,n) in payments" :key="n" class="row">
            <label>Method <select aria-label="Method" v-model="p.method"><option>CASH</option><option>BANK_TRANSFER</option><option>CARD</option></select></label>
            <label>Amount <input v-model="p.amount" type="number" min=".01" step=".01" required></label>
            <button type="button" @click="payments.splice(n,1)">Remove payment</button>
          </div>
          <button type="button" @click="payments.push({method:'CASH',amount:''})">Add payment</button>
          <label>Reason for any discrepancy <input v-model="reason"></label>
        </fieldset>
        <button :disabled="busy">{{ pending ? 'Retry confirmation' : 'Confirm stop' }}</button>
      </form>
      <template v-if="selected.status === 'CONFIRMED'">
        <p v-if="!detail.reviewSnapshot.length">{{ selected.payment_status }} · {{ selected.review_status }}</p>
        <p v-if="!detail.reviewSnapshot.length">Sales {{ selected.sales_amount }} · Received {{ selected.paid_amount }} · Difference {{ selected.difference_amount }}</p>
        <ul><li v-for="i in detail.items" :key="i.product_id">{{ name(i.product_id) }} · {{ i.sold_quantity }} × {{ i.unit_price_snapshot }} = {{ i.line_amount }}</li></ul>
        <ul><li v-for="(p,n) in detail.payments" :key="n">{{ p.payment_method }} · {{ p.amount }}</li></ul>
        <section v-for="r in detail.reviewSnapshot" :key="r.reconciliation_version">
          <h3>Reconciliation v{{ r.reconciliation_version }}</h3>
          <p>{{ r.payment_status }} · {{ r.review_status }}</p>
          <p>{{ r.reason_source === 'CONFIRMATION' ? 'Confirmation reason' : 'Price correction reason' }}: {{ r.discrepancy_reason }}</p>
          <p>Sales {{ r.sales_amount }} · Received {{ r.paid_amount }} · Difference {{ r.difference_amount }}</p>
          <p v-if="r.review_note">{{ r.review_status === 'REJECTED' ? 'Rejection reason' : 'Manager note' }}: {{ r.review_note }}</p>
        </section>
        <form v-if="detail.reviewSnapshot[0]?.review_status === 'PENDING_REVIEW'"
          @submit.prevent="action(() => manage('approve', {reconciliationVersion:detail.reviewSnapshot[0].reconciliation_version, note}))">
          <fieldset :disabled="busy"><legend>Discrepancy review</legend><label>Review note <input v-model="note"></label><button>Approve discrepancy</button></fieldset>
        </form>
        <form v-if="detail.canManage && detail.reviewSnapshot[0]?.review_status === 'PENDING_REVIEW'"
          @submit.prevent="action(() => manage('reject', {reconciliationVersion:detail.reviewSnapshot[0].reconciliation_version, reason:rejectionReason}))">
          <fieldset :disabled="busy"><label>Rejection reason <input v-model.trim="rejectionReason" required></label><button>Reject discrepancy</button></fieldset>
        </form>
        <form v-if="detail.canManage" @submit.prevent="action(() => manage('price', {version:selected.version,productId:correctedProduct,unitPriceSnapshot:correctedPrice,reason:correctionReason}))">
          <fieldset :disabled="busy"><legend>Correct recorded price</legend>
            <label>Confirmed product <select aria-label="Confirmed product" v-model="correctedProduct" required><option value="">Select product</option><option v-for="i in detail.items" :key="i.product_id" :value="i.product_id">{{ name(i.product_id) }}</option></select></label>
            <label>Corrected price <input v-model="correctedPrice" type="number" min="0" step=".01" required></label>
            <label>Correction reason <input v-model.trim="correctionReason" required></label><button>Save price correction</button>
          </fieldset>
        </form>
        <section v-if="detail.priceHistory.length"><h3>Price corrections</h3>
          <ul><li v-for="h in detail.priceHistory" :key="h.version_after">{{ h.change_reason }} · {{ h.changed_by_actor }} · v{{ h.version_before }} → v{{ h.version_after }}</li></ul>
        </section>
      </template>
    </article>
  </section>
</template>
<style scoped>
.bread { display:grid; gap:1rem; max-width:72rem; }
.bread fieldset,.bread article { border:1px solid #ccd5dc; border-radius:.5rem; padding:1rem; background:white; }
.bread fieldset,.bread .row { display:flex; flex-wrap:wrap; align-items:end; gap:.8rem; }
.bread label { display:grid; gap:.25rem; }
.bread input,.bread select,.bread button { padding:.5rem; font:inherit; }
.bread button { cursor:pointer; }
.bread [role=alert] { color:#922626; }
</style>
