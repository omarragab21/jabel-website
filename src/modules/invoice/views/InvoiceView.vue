<template>
  <div class="invoice-page">
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>{{ t('invoice.loading') }}</p>
    </div>

    <div class="invoice-box" v-else-if="order">

      <!-- Header -->
      <div class="invoice-header">
        <div class="header-info">
          <div class="invoice-badge-tax">{{ t('invoice.tax_badge') }}</div>
          <h2 class="invoice-title">{{ companyName }}</h2>
          <div class="tax-info-grid">
            <p v-if="companyAddress" class="tax-detail-item"><strong>{{ t('invoice.address') }}:</strong> {{ companyAddress }}</p>
            <p v-if="companyPhone" class="tax-detail-item"><strong>{{ t('invoice.mobile') }}:</strong> <span class="tax-mono" dir="ltr">{{ companyPhone }}</span></p>
            <p v-if="companyEmail" class="tax-detail-item"><strong>{{ t('invoice.email') }}:</strong> <span class="tax-mono">{{ companyEmail }}</span></p>
          </div>
        </div>

        <div class="logo-and-qr">
          <img class="brand-logo-img" src="/brand/jabel-logo.png" :alt="companyName" />
        </div>
      </div>

      <!-- Invoice Meta Row -->
      <div class="invoice-meta-banner">
        <div class="meta-item">
          <span class="meta-label">{{ t('invoice.invoice_number') }}:</span>
          <span class="meta-val font-mono">#{{ order.orderNumber || order.order_number || order.id }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ t('invoice.issue_date') }}:</span>
          <span class="meta-val">{{ order.date || new Date().toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-GB') }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ t('invoice.payment_method') }}:</span>
          <span class="meta-val">{{ formatPaymentMethod(order.payment_method) }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ t('invoice.order_status') }}:</span>
          <span class="meta-val status-confirmed">{{ formatOrderStatus(order.status) }}</span>
        </div>
      </div>

      <!-- Customer -->
      <div class="invoice-customer">
        <h4 class="section-title">{{ t('invoice.customer_recipient') }}</h4>
        <div class="customer-info-grid">
          <p class="customer-info"><strong>{{ t('invoice.name') }}:</strong> {{ customer.name }}</p>
          <p class="customer-info"><strong>{{ t('invoice.mobile') }}:</strong> {{ customer.phone }}</p>
          <p class="customer-info"><strong>{{ t('invoice.email') }}:</strong> {{ customer.email }}</p>
          <p class="customer-info"><strong>{{ t('invoice.delivery_address') }}:</strong> {{ deliveryAddress }}</p>
        </div>
      </div>

      <!-- Table -->
      <table class="invoice-table">
        <thead>
          <tr>
            <th>#</th>
            <th>{{ t('invoice.product') }}</th>
            <th>{{ t('invoice.quantity') }}</th>
            <th>{{ t('invoice.unit_price') }}</th>
            <th>{{ vatLabel('vat_col') }}</th>
            <th>{{ t('invoice.total_incl_vat') }}</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(item, idx) in (order.items || order.products || [])" :key="item.id || idx">
            <td class="col-index">{{ idx + 1 }}</td>
            <td>
              <div class="prod-title-inv">{{ localized(item.product || item, 'name') }}</div>
              <span v-for="(line, lineIndex) in itemChoiceLines(item)" :key="lineIndex" class="prod-options-inv">{{ line }}</span>
            </td>
            <td class="text-center font-bold">{{ item.quantity }}</td>
            <td class="text-center"><PriceText :value="item.price || item.unit_price" :currency="currency" /></td>
            <td class="text-center"><PriceText :value="lines[idx]?.tax || 0" :currency="currency" /></td>
            <td class="text-end font-bold"><PriceText :value="lines[idx]?.totalInclVat || 0" :currency="currency" /></td>
          </tr>
        </tbody>
      </table>

      <!-- Totals -->
      <div class="invoice-totals">
        <div class="total-row">
          <span>{{ t('invoice.subtotal_excl_vat') }}:</span>
          <strong><PriceText :value="order.subtotal || 0" :currency="currency" /></strong>
        </div>
        <div class="total-row">
          <span>{{ vatLabel('vat_15') }}:</span>
          <strong><PriceText :value="order.tax || 0" :currency="currency" /></strong>
        </div>
        <div class="total-row" v-if="order.shipping > 0">
          <span>{{ t('invoice.shipping_cost') }}:</span>
          <strong><PriceText :value="order.shipping || 0" :currency="currency" /></strong>
        </div>
        <div class="total-row discount" v-if="order.discount > 0">
          <span>{{ t('invoice.discount') }}:</span>
          <strong><PriceText :value="order.discount || 0" :currency="currency" negative /></strong>
        </div>
        <div class="total-row grand-total">
          <span>{{ t('invoice.grand_total_due') }}:</span>
          <strong><PriceText :value="order.total || order.total_amount || 0" :currency="currency" /></strong>
        </div>
      </div>

      <!-- Footer -->
      <div class="invoice-footer">
        <p class="footer-thank">{{ t('invoice.footer_thanks') }}</p>
      </div>

    </div>

    <div v-else-if="!order" class="error-state">
      <p>{{ t('invoice.not_found') }}</p>
      <button class="back-btn" @click="goBack">{{ t('common.back') }}</button>
    </div>

    <!-- Actions -->
    <div class="invoice-actions" v-if="order && !loading">
      <button class="print-btn" @click="printInvoice">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        {{ t('invoice.print_invoice') }}
      </button>

      <button class="back-btn" @click="goBack">
        {{ t('common.back') }}
      </button>
    </div>
  </div>
</template>

<script>
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useLocalized } from '../../../composables/useLocalized'
import { useSettings } from '../../../composables/useSettings'
import { authState } from '../../../store/auth'
import { pickCompanyAddress, cleanAddress } from '../utils/invoiceParty'
import { escapeHtml } from '../../../utils/sanitize'
import { formatPriceHtml } from '../../../utils/price'
import { invoiceLines, invoiceTaxRate } from '../../../domain/orders/siteOrder'
import PriceText from '../../../components/PriceText.vue'
import { useInvoiceStore } from '../store/invoiceStore'
import { orderItemChoices, parseOrderOptions } from '../../../domain/order/orderOptions'

export default {
  name: 'InvoiceView',
  components: { PriceText },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const { t, locale } = useI18n()
    const { localized } = useLocalized()
    const { currency, getSetting } = useSettings()
    const invoiceStore = useInvoiceStore()
    const { order, loading, siteLogo, siteName } = storeToRefs(invoiceStore)

    const lines = computed(() => invoiceLines(order.value || {}))

    // Seller details come from the dashboard settings only; anything not set there is simply not printed.
    const companyName = computed(() => String(getSetting(locale.value === 'ar' ? 'site_name_ar' : 'site_name_en') || getSetting('site_name') || siteName.value || 'Jabel'))
    const companyPhone = computed(() => String(getSetting('support_phone') || getSetting('phone_number') || getSetting('site_contact_phone') || ''))
    const companyEmail = computed(() => String(getSetting('support_email') || getSetting('email') || ''))
    const companyAddress = computed(() => pickCompanyAddress(getSetting, locale.value))

    // Buyer details: the order first, then the signed-in customer (the orders API does not echo them back).
    const customer = computed(() => {
      const o = order.value || {}
      const u = authState.user || {}
      return {
        name: o.customerName || o.customer?.name || u.name || u.full_name || '-',
        phone: o.customerPhone || o.customer?.phone || u.phone_number || u.phone || '-',
        email: o.customerEmail || o.customer?.email || u.email || '-',
      }
    })
    const deliveryAddress = computed(() => cleanAddress(order.value?.customerAddress || order.value?.shipping_address) || '-')
    // The translated labels read "(15%)"; show the rate the order was really charged.
    const vatLabel = (key) => t(`invoice.${key}`).replace('15%', `${invoiceTaxRate(order.value || {})}%`)

    // "Color: Royal Black، Size: 60 cm" per chosen combination (×quantity when several).
    const itemChoiceLines = (item) => {
      const choices = orderItemChoices(item, parseOrderOptions(order.value?.notes))
      const separator = locale.value === 'ar' ? '، ' : ', '
      return choices.map((choice) => {
        const text = choice.options.map((option) => `${option.group}: ${option.name}`).join(separator)
        return choices.length > 1 ? `${text} (×${choice.quantity})` : text
      })
    }

    const orderStatusKeys = {
      pending: 'status_pending',
      confirmed: 'status_confirmed',
      paid_confirmed: 'status_paid_confirmed',
      processing: 'status_processing',
      shipped: 'status_shipped',
      in_transit: 'status_in_transit',
      shipping: 'status_shipping',
      delivering: 'status_shipping',
      in_delivery: 'status_shipping',
      delivered: 'status_delivered',
      completed: 'status_delivered',
      cancelled: 'status_cancelled',
      failed: 'status_failed',
      returned: 'status_returned',
      refunded: 'status_refunded',
    }

    const formatOrderStatus = (status) => {
      const key = orderStatusKeys[String(status || 'pending').toLowerCase()]
      return key ? t(`invoice.${key}`) : String(status || t('invoice.status_pending'))
    }
    const formatPaymentMethod = (method) => method === 'cash_on_delivery' ? t('invoice.payment_cod') : (method || t('invoice.not_specified'))

    const printInvoice = () => {
      const isRtl = locale.value === 'ar'
      const dir = isRtl ? 'rtl' : 'ltr'
      const textAlign = isRtl ? 'right' : 'left'
      const totalsMargin = isRtl ? 'margin-right: auto;' : 'margin-left: auto;'
      const safeOrderNumber = escapeHtml(order.value.orderNumber || order.value.order_number || order.value.id)
      const safeInvoiceDate = escapeHtml(order.value.date || new Date().toLocaleDateString(isRtl ? 'ar-JO' : 'en-GB'))
      const safePaymentMethod = escapeHtml(formatPaymentMethod(order.value.payment_method))
      const safeOrderStatus = escapeHtml(formatOrderStatus(order.value.status))
      const safeCustomerName = escapeHtml(customer.value.name)
      const safeCustomerPhone = escapeHtml(customer.value.phone)
      const safeCustomerEmail = escapeHtml(customer.value.email)
      const safeCustomerAddress = escapeHtml(deliveryAddress.value)
      const safeCurrency = escapeHtml(currency.value ?? currency)
      const subtotalWithoutVat = formatPriceHtml(order.value.subtotal || 0, safeCurrency);
      const vatAmount = formatPriceHtml(order.value.tax || 0, safeCurrency);
      const grandTotal = formatPriceHtml(order.value.total || order.value.total_amount || 0, safeCurrency);

      const printLines = invoiceLines(order.value)
      const printWindow = window.open('', '_blank')
      if (!printWindow) return
      printWindow.opener = null
      printWindow.document.write(`
        <!DOCTYPE html>
        <html dir="${dir}" lang="${isRtl ? 'ar' : 'en'}">
        <head>
          <title>${t('invoice.tax_badge')} - ${safeOrderNumber}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'IBM Plex Sans Arabic', Arial, sans-serif; direction: ${dir}; text-align: ${textAlign}; padding: 30px; background: #ffffff; color: #111827; }
            .badge-tax { display: inline-block; padding: 4px 10px; background: var(--color-brand-primary, #000000); color: var(--color-brand-contrast, #ffffff); font-size: 11px; font-weight: 700; border-radius: 4px; margin-bottom: 8px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid var(--color-brand-primary, #1d6b00); padding-bottom: 20px; margin-bottom: 24px; }
            .title { font-size: 24px; font-weight: 900; margin-bottom: 4px; }
            .subtitle { font-size: 13px; color: #6b7280; margin-bottom: 12px; }
            .tax-details p { font-size: 13px; color: #374151; margin-bottom: 4px; }
            .logo-area { text-align: end; }
            .logo-title { font-size: 26px; font-weight: 900; letter-spacing: 2px; }
            .meta-banner { display: flex; justify-content: space-between; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px; font-size: 13px; }
            .customer-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
            .customer-title { font-size: 14px; font-weight: 800; margin-bottom: 10px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
            .customer-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
            th { background: var(--color-brand-primary, #000000); color: #ffffff; padding: 10px 12px; font-size: 13px; text-align: ${textAlign}; }
            td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
            .totals { width: 340px; ${totalsMargin} margin-bottom: 30px; }
            .total-row { display: flex; justify-content: space-between; padding: 8px 12px; background: #f9fafb; font-size: 13px; margin-bottom: 4px; border-radius: 4px; }
            .total-row.grand { background: var(--color-brand-primary, #000000); color: var(--color-brand-contrast, #ffffff); font-size: 15px; font-weight: 800; }
            .footer { text-align: center; border-top: 1px solid #e5e7eb; padding-top: 20px; font-size: 12px; color: #6b7280; }
            @media print { body { padding: 15px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <span class="badge-tax">${t('invoice.tax_badge')}</span>
              <h1 class="title">${escapeHtml(companyName.value)}</h1>
              <div class="tax-details">
                ${companyAddress.value ? `<p><strong>${t('invoice.address')}:</strong> ${escapeHtml(companyAddress.value)}</p>` : ''}
                ${companyPhone.value ? `<p><strong>${t('invoice.mobile')}:</strong> <span dir="ltr">${escapeHtml(companyPhone.value)}</span></p>` : ''}
                ${companyEmail.value ? `<p><strong>${t('invoice.email')}:</strong> ${escapeHtml(companyEmail.value)}</p>` : ''}
              </div>
            </div>
            <div class="logo-area">
              <img src="${window.location.origin}/brand/jabel-logo.png" alt="${escapeHtml(companyName.value)}" style="height: 64px; max-width: 180px; object-fit: contain;" />
            </div>
          </div>

          <div class="meta-banner">
            <div><strong>${t('invoice.invoice_number')}:</strong> #${safeOrderNumber}</div>
            <div><strong>${t('invoice.issue_date')}:</strong> ${safeInvoiceDate}</div>
            <div><strong>${t('invoice.payment_method')}:</strong> ${safePaymentMethod}</div>
            <div><strong>${t('invoice.order_status')}:</strong> ${safeOrderStatus}</div>
          </div>

          <div class="customer-box">
            <div class="customer-title">${t('invoice.customer_details')}</div>
            <div class="customer-grid">
              <div><strong>${t('invoice.name')}:</strong> ${safeCustomerName}</div>
              <div><strong>${t('invoice.mobile')}:</strong> ${safeCustomerPhone}</div>
              <div><strong>${t('invoice.email_short')}:</strong> ${safeCustomerEmail}</div>
              <div><strong>${t('invoice.delivery_address')}:</strong> ${safeCustomerAddress}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>${t('invoice.product')}</th>
                <th>${t('invoice.quantity')}</th>
                <th>${t('invoice.unit_price')}</th>
                <th>${vatLabel('vat_col')}</th>
                <th>${t('invoice.total_incl_vat_short')}</th>
              </tr>
            </thead>
            <tbody>
              ${(order.value.items || order.value.products || []).map((item, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${escapeHtml(localized(item.product || item, 'name'))}${itemChoiceLines(item).map((line) => `<div style="font-size: 11px; color: #4b5563;">${escapeHtml(line)}</div>`).join('')}</td>
                  <td style="text-align: center;">${escapeHtml(item.quantity)}</td>
                  <td style="text-align: center;">${formatPriceHtml(item.price || item.unit_price, safeCurrency)}</td>
                  <td style="text-align: center;">${formatPriceHtml(printLines[idx]?.tax || 0, safeCurrency)}</td>
                  <td style="text-align: end; font-weight: bold;">${formatPriceHtml(printLines[idx]?.totalInclVat || 0, safeCurrency)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals">
            <div class="total-row"><span>${t('invoice.subtotal_excl_vat')}:</span><strong>${subtotalWithoutVat}</strong></div>
            <div class="total-row"><span>${vatLabel('vat_15')}:</span><strong>${vatAmount}</strong></div>
            ${order.value.discount > 0 ? `<div class="total-row"><span>${t('invoice.discount')}:</span><strong>${formatPriceHtml(order.value.discount || 0, safeCurrency)}</strong></div>` : ''}
            ${order.value.shipping > 0 ? `<div class="total-row"><span>${t('invoice.shipping_short')}:</span><strong>${formatPriceHtml(order.value.shipping || 0, safeCurrency)}</strong></div>` : ''}
            <div class="total-row grand"><span>${t('invoice.grand_total_due')}:</span><strong>${grandTotal}</strong></div>
          </div>

          <div class="footer">
            <p>${t('invoice.print_footer')}</p>
          </div>
        </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }

    const goBack = () => {
      router.back()
    }

    onMounted(() => {
      invoiceStore.load(route.params.id)
    })

    return {
      companyName, companyPhone, companyEmail, companyAddress, customer, deliveryAddress,
      lines,
      vatLabel,
      order,
      loading,
      siteLogo,
      siteName,
      currency,
      printInvoice,
      goBack,
      t,
      locale,
      localized,
      itemChoiceLines,
      formatOrderStatus,
      formatPaymentMethod
    }
  }
}
</script>

<style scoped>
.invoice-page {
  background: #f8fafc;
  padding: 40px 20px;
  min-height: 100vh;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
}

.invoice-box {
  background: #ffffff;
  padding: 40px;
  max-width: 900px;
  margin: 0 auto 30px;
  border-radius: 14px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.06);
  border: 1px solid #e5e7eb;
}

.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 24px;
  border-bottom: 2px solid var(--color-brand-primary, #1d6b00);
  margin-bottom: 24px;
}

.invoice-badge-tax {
  display: inline-block;
  padding: 4px 12px;
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  font-size: 12px;
  font-weight: 700;
  border-radius: 4px;
  margin-bottom: 10px;
}

.invoice-title {
  font-size: 24px;
  font-weight: 900;
  color: #111827;
  margin: 0 0 4px 0;
}

.invoice-company-desc {
  font-size: 13px;
  color: #6b7280;
  margin: 0 0 12px 0;
}

.tax-info-grid {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.tax-detail-item {
  font-size: 13.5px;
  color: #374151;
  margin: 0;
}

.tax-mono {
  font-family: monospace;
  font-weight: 700;
  color: #111827;
}

.logo-and-qr {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
}

.brand-logo-img {
  height: 72px;
  max-width: 200px;
  object-fit: contain;
}

.invoice-meta-banner {
  display: flex;
  justify-content: space-between;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 16px 20px;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 14px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-label {
  font-size: 12px;
  color: #6b7280;
}

.meta-val {
  font-size: 14px;
  font-weight: 700;
  color: #111827;
}

.status-confirmed {
  color: #059669;
}

.invoice-customer {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 18px 20px;
  margin-bottom: 28px;
}

.section-title {
  font-size: 15px;
  font-weight: 800;
  color: #111827;
  margin: 0 0 12px 0;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.customer-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.customer-info {
  font-size: 13.5px;
  color: #374151;
  margin: 0;
}

.invoice-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 28px;
}

.invoice-table th {
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  padding: 12px 14px;
  font-size: 13.5px;
  font-weight: 700;
  text-align: start;
}

.invoice-table td {
  padding: 14px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13.5px;
  color: #1f2937;
}

.invoice-table tbody tr:nth-child(even) {
  background: #f9fafb;
}

.col-index {
  font-weight: 700;
  color: #9ca3af;
  width: 40px;
}

.prod-title-inv {
  font-weight: 700;
  color: #111827;
}

.prod-options-inv {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: #4b5563;
}

.invoice-totals {
  width: 360px;
  margin-inline-start: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 30px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 14px;
  background: #f9fafb;
  border-radius: 6px;
  font-size: 13.5px;
}

.total-row.discount {
  color: #059669;
}

.total-row.grand-total {
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  font-size: 16px;
  font-weight: 800;
}

.invoice-footer {
  border-top: 1px solid #e5e7eb;
  padding-top: 20px;
  text-align: center;
}

.footer-thank {
  font-size: 15px;
  font-weight: 700;
  color: #111827;
  margin-bottom: 4px;
}

.footer-legal {
  font-size: 12px;
  color: #6b7280;
  margin: 0;
}

.invoice-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
}

.print-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 28px;
  background: var(--color-brand-primary, #000000);
  color: var(--color-brand-contrast, #ffffff);
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.print-btn:disabled,
.print-btn:disabled:hover,
.print-btn:disabled:active {
  background: var(--color-disabled-bg);
  border-color: var(--color-disabled-bg);
  color: var(--color-disabled-text);
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.print-btn:hover {
  background: var(--color-button-hover);
  transform: translateY(-1px);
}

.print-btn:active { background: var(--color-button-active); }

.back-btn {
  padding: 12px 24px;
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.back-btn:hover {
  background: #e5e7eb;
}

.loading-state, .error-state {
  text-align: center;
  padding: 60px 20px;
  background: #ffffff;
  border-radius: 12px;
  max-width: 500px;
  margin: 40px auto;
  border: 1px solid #e5e7eb;
}

.spinner {
  width: 44px;
  height: 44px;
  border: 4px solid #f3f4f6;
  border-top: 4px solid var(--color-brand-primary, #1d6b00);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 640px) {
  .invoice-box { padding: 20px 16px; }
  .invoice-header { flex-direction: column; align-items: stretch; gap: 16px; }
  .logo-and-qr { align-items: flex-start; }
  .customer-info-grid { grid-template-columns: 1fr; }
  .invoice-totals { width: 100%; }
  .invoice-table { display: block; overflow-x: auto; }
}
</style>
