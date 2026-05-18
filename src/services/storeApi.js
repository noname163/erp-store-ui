import { apiRequest } from './apiClient'

const STORE_PATH = '/api/store'

function pageQuery({ page = 0, size = 10, sort = [], ...filters } = {}) {
  return {
    ...filters,
    page,
    size,
    sort,
  }
}

export const customerApi = {
  list({ keyword = '', status = '', page = 0, size = 10, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/customers`, {
      query: pageQuery({
        keyword,
        status,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/customers/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/customers`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/customers/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/customers/${id}`, {
      method: 'DELETE',
    })
  },

  listAddresses(customerId) {
    return apiRequest(`${STORE_PATH}/customers/${customerId}/addresses`)
  },

  addAddress(customerId, payload) {
    return apiRequest(`${STORE_PATH}/customers/${customerId}/addresses`, {
      method: 'POST',
      body: payload,
    })
  },

  updateAddress(customerId, addressId, payload) {
    return apiRequest(`${STORE_PATH}/customers/${customerId}/addresses/${addressId}`, {
      method: 'PUT',
      body: payload,
    })
  },

  deleteAddress(customerId, addressId) {
    return apiRequest(`${STORE_PATH}/customers/${customerId}/addresses/${addressId}`, {
      method: 'DELETE',
    })
  },

  setDefaultAddress(customerId, addressId) {
    return apiRequest(`${STORE_PATH}/customers/${customerId}/addresses/${addressId}/default-delivery`, {
      method: 'PUT',
    })
  },
}

export const orderApi = {
  list({ page = 0, size = 10, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/orders`, {
      query: pageQuery({ page, size, sort }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/orders/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/orders`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/orders/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/orders/${id}`, {
      method: 'DELETE',
    })
  },
}

export const productApi = {
  list({ keyword = '', status = '', page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/products`, {
      query: pageQuery({
        keyword,
        status,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/products/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/products`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/products/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/products/${id}`, {
      method: 'DELETE',
    })
  },

  listPrices(productId) {
    return apiRequest(`${STORE_PATH}/products/${productId}/prices`)
  },

  createPrice(productId, payload) {
    return apiRequest(`${STORE_PATH}/products/${productId}/prices`, {
      method: 'POST',
      body: payload,
    })
  },

  updatePrice(productId, priceId, payload) {
    return apiRequest(`${STORE_PATH}/products/${productId}/prices/${priceId}`, {
      method: 'PUT',
      body: payload,
    })
  },

  deletePrice(productId, priceId) {
    return apiRequest(`${STORE_PATH}/products/${productId}/prices/${priceId}`, {
      method: 'DELETE',
    })
  },
}

export const categoryApi = {
  list({ keyword = '', status = '', page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/categories`, {
      query: pageQuery({
        keyword,
        status,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/categories/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/categories`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/categories/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/categories/${id}`, {
      method: 'DELETE',
    })
  },
}

export const deliveryApi = {
  list({ page = 0, size = 10, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/deliveries`, {
      query: pageQuery({ page, size, sort }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/deliveries/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/deliveries`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/deliveries/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/deliveries/${id}`, {
      method: 'DELETE',
    })
  },
}

export const vehicleApi = {
  list({ keyword = '', status = '', page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/vehicles`, {
      query: pageQuery({
        keyword,
        status,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/vehicles/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/vehicles`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/vehicles/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/vehicles/${id}`, {
      method: 'DELETE',
    })
  },
}

export const deliveryAreaApi = {
  list({ keyword = '', activeFlag = undefined, page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/delivery-areas`, {
      query: pageQuery({
        keyword,
        activeFlag,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/delivery-areas`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${id}`, {
      method: 'DELETE',
    })
  },

  listMappings(areaId) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${areaId}/mappings`)
  },

  createMapping(areaId, payload) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${areaId}/mappings`, {
      method: 'POST',
      body: payload,
    })
  },

  updateMapping(areaId, mappingId, payload) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${areaId}/mappings/${mappingId}`, {
      method: 'PUT',
      body: payload,
    })
  },

  deleteMapping(areaId, mappingId) {
    return apiRequest(`${STORE_PATH}/delivery-areas/${areaId}/mappings/${mappingId}`, {
      method: 'DELETE',
    })
  },
}

export const materialApi = {
  list({ keyword = '', status = '', page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/materials`, {
      query: pageQuery({
        keyword,
        status,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/materials/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/materials`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/materials/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/materials/${id}`, {
      method: 'DELETE',
    })
  },
}

export const materialPurchaseApi = {
  list(materialId) {
    return apiRequest(`${STORE_PATH}/materials/${materialId}/purchases`)
  },

  create(materialId, payload) {
    return apiRequest(`${STORE_PATH}/materials/${materialId}/purchases`, {
      method: 'POST',
      body: payload,
    })
  },

  update(materialId, purchaseId, payload) {
    return apiRequest(`${STORE_PATH}/materials/${materialId}/purchases/${purchaseId}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(materialId, purchaseId) {
    return apiRequest(`${STORE_PATH}/materials/${materialId}/purchases/${purchaseId}`, {
      method: 'DELETE',
    })
  },
}

export const customerProductPriceApi = {
  list({ customerId = '', productId = '', pricingType = '', activeOnly = true, page = 0, size = 100, sort = [] } = {}) {
    return apiRequest(`${STORE_PATH}/customer-product-prices`, {
      query: pageQuery({
        customerId,
        productId,
        pricingType,
        activeOnly,
        page,
        size,
        sort,
      }),
    })
  },

  get(id) {
    return apiRequest(`${STORE_PATH}/customer-product-prices/${id}`)
  },

  create(payload) {
    return apiRequest(`${STORE_PATH}/customer-product-prices`, {
      method: 'POST',
      body: payload,
    })
  },

  update(id, payload) {
    return apiRequest(`${STORE_PATH}/customer-product-prices/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  delete(id) {
    return apiRequest(`${STORE_PATH}/customer-product-prices/${id}`, {
      method: 'DELETE',
    })
  },
}
