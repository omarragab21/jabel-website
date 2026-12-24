<template>
  <div class="invoice-page">
    <nav v-if="order && !loading" class="invoice-breadcrumb" :aria-label="t('invoice.breadcrumb_label')">
      <router-link to="/">{{ t('invoice.crumb_home') }}</router-link>
      <span class="crumb-sep" aria-hidden="true">›</span>
      <router-link to="/profile">{{ t('invoice.crumb_account') }}</router-link>
      <span class="crumb-sep" aria-hidden="true">›</span>
      <router-link to="/profile?tab=orders">{{ t('invoice.crumb_orders') }}</router-link>
      <span class="crumb-sep" aria-hidden="true">›</span>
      <router-link to="/profile?tab=orders">{{ t('invoice.crumb_order_details') }} <bdi dir="ltr" class="ltr-ref">#{{ orderRef }}</bdi></router-link>
      <span class="crumb-sep" aria-hidden="true">›</span>
      <span class="crumb-current">{{ t('invoice.crumb_invoice') }}</span>
    </nav>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>{{ t('invoice.loading') }}</p>
    </div>

    <div class="invoice-main" v-else-if="order">
      <div id="invoice-card" ref="invoiceCard" class="invoice-card">

        <!-- Header: title + numbers, brand -->
        <div class="invoice-head">
          <div class="head-title-block">
            <h1 class="head-title">{{ t('invoice.tax_badge') }}</h1>
            <p class="head-line">{{ t('invoice.invoice_number') }}: <bdi dir="ltr" class="ltr-ref">#{{ orderRef }}</bdi></p>
            <p class="head-line">{{ t('invoice.issue_date') }}: {{ invoiceDate }}</p>
            <p class="head-line">{{ t('invoice.order_status') }}: <span class="head-status">{{ formatOrderStatus(order.status) }}</span></p>
          </div>

          <div class="head-brand">
            <img class="brand-logo-img" :src="logoSrc" :alt="companyName" />
            <p class="brand-name">{{ companyName }}</p>
            <p v-if="companyTaxId" class="brand-line">{{ t('invoice.tax_number') }}: <bdi dir="ltr">{{ companyTaxId }}</bdi></p>
            <p v-if="companyAddress" class="brand-line">{{ companyAddress }}</p>
            <p v-if="companyPhone" class="brand-line"><bdi dir="ltr">{{ companyPhone }}</bdi></p>
            <p v-if="companyEmail" class="brand-line">{{ companyEmail }}</p>
          </div>
        </div>

        <hr class="invoice-rule" />

        <!-- Customer / delivery -->
        <div class="invoice-parties">
          <div class="party-col">
            <h2 class="party-title">{{ t('invoice.customer_info_title') }}</h2>
            <p class="party-line">{{ t('invoice.name') }}: {{ customer.name }}</p>
            <p class="party-line">{{ t('invoice.mobile') }}: <bdi dir="ltr">{{ customer.phone }}</bdi></p>
            <p class="party-line">{{ t('invoice.email') }}: {{ customer.email }}</p>
          </div>
          <div class="party-col">
            <h2 class="party-title">{{ t('invoice.delivery_address') }}</h2>
            <p class="party-line">{{ customer.name }}</p>
            <p class="party-line">{{ deliveryAddress }}</p>
          </div>
        </div>

        <!-- Items -->
        <div class="invoice-items">
          <div class="items-head">
            <span class="col-product">{{ t('invoice.product') }}</span>
            <span class="col-unit">{{ t('invoice.unit_price') }}</span>
            <span class="col-qty">{{ t('invoice.quantity') }}</span>
            <span class="col-total">{{ t('invoice.total') }}</span>
          </div>
          <div v-for="(row, idx) in rows" :key="row.key || idx" class="items-row">
            <div class="col-product">
              <span class="row-title">{{ row.name }}</span>
              <span v-for="(line, lineIndex) in row.choices" :key="lineIndex" class="row-variant">{{ line }}</span>
            </div>
            <span class="col-unit row-muted"><PriceText :value="row.unit" :currency="currency" /></span>
            <span class="col-qty">{{ row.quantity }}</span>
            <span class="col-total row-strong"><PriceText :value="row.total" :currency="currency" /></span>
          </div>
        </div>

        <!-- Totals -->
        <div class="invoice-totals">
          <div class="totals-row">
            <span class="totals-label">{{ t('invoice.subtotal_excl_vat') }}</span>
            <span class="totals-value"><PriceText :value="order.subtotal || 0" :currency="currency" /></span>
          </div>
          <div class="totals-row">
            <span class="totals-label">{{ vatLabel('vat_15') }}</span>
            <span class="totals-value"><PriceText :value="order.tax || 0" :currency="currency" /></span>
          </div>
          <div v-if="order.discount > 0" class="totals-row">
            <span class="totals-label">{{ t('invoice.discount') }}</span>
            <span class="totals-value totals-discount"><PriceText :value="order.discount || 0" :currency="currency" negative /></span>
          </div>
          <div class="totals-row">
            <span class="totals-label">{{ t('invoice.shipping_cost') }}</span>
            <span v-if="order.shipping > 0" class="totals-value"><PriceText :value="order.shipping" :currency="currency" /></span>
            <span v-else class="totals-value totals-free">{{ t('invoice.free') }}</span>
          </div>
          <hr class="invoice-rule" />
          <div class="totals-row totals-grand">
            <span class="grand-label">{{ t('invoice.grand_total_due') }}</span>
            <span class="grand-value"><PriceText :value="order.total || order.total_amount || 0" :currency="currency" /></span>
          </div>
        </div>

        <hr class="invoice-rule" />

        <div class="invoice-foot">
          <span class="foot-payment">{{ t('invoice.payment_method') }}: {{ formatPaymentMethod(order.payment_method) }}</span>
          <span class="foot-thanks">{{ t('invoice.footer_thanks') }}</span>
        </div>
      </div>

      <div class="invoice-actions">
        <button class="btn-print" type="button" @click="printInvoice">
          {{ t('invoice.print_invoice') }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        </button>
        <button class="btn-download" type="button" data-testid="invoice-download" :disabled="downloading" :aria-busy="downloading" @click="downloadInvoice">
          {{ downloading ? t('invoice.downloading') : t('invoice.download_invoice') }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><path d="M5 21h14"/></svg>
        </button>
      </div>
      <p v-if="downloadError" class="invoice-download-error" role="alert">{{ t('invoice.download_failed') }}</p>
    </div>

    <div v-else class="error-state">
      <p>{{ t('invoice.not_found') }}</p>
      <button class="btn-print" type="button" @click="goBack">{{ t('common.back') }}</button>
    </div>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useLocalized } from '../../../composables/useLocalized'
import { useSettings } from '../../../composables/useSettings'
import { contactEmails, contactPhones } from '../../../domain/site/contactDetails'
import { authState } from '../../../store/auth'
import api from '../../../config/axios'
import { pickCompanyAddress, cleanAddress, pickInvoiceLogo } from '../utils/invoiceParty'
import { escapeHtml } from '../../../utils/sanitize'
import { formatPriceHtml } from '../../../utils/price'
import { invoiceTaxRate } from '../../../domain/orders/siteOrder'
import PriceText from '../../../components/PriceText.vue'
import { useInvoiceStore } from '../store/invoiceStore'
import { orderItemChoices, parseOrderOptions } from '../../../domain/order/orderOptions'
import { downloadElementAsPdf, invoiceFileName } from '../../../utils/invoicePdf'

export default {
  name: 'InvoiceView',
  components: { PriceText },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const { t, locale } = useI18n()
    const { localized } = useLocalized()
    const { currency, getSetting, settings: siteSettings } = useSettings()
    const invoiceStore = useInvoiceStore()
    const { order, loading, siteLogo, siteName } = storeToRefs(invoiceStore)

    // Seller details come from the dashboard settings only; anything not set there is simply not printed.
    const companyName = computed(() => String(getSetting(locale.value === 'ar' ? 'site_name_ar' : 'site_name_en') || getSetting('site_name') || siteName.value || 'Jabel'))
    const companyPhone = computed(() => contactPhones(siteSettings.value).join(' - '))
    const companyEmail = computed(() => contactEmails(siteSettings.value)[0] || '')
    const companyAddress = computed(() => pickCompanyAddress(getSetting, locale.value))
    const companyTaxId = computed(() => String(getSetting('tax_number') || getSetting('vat_number') || getSetting('tax_id') || ''))
    const logoSrc = computed(() => pickInvoiceLogo(getSetting, '/brand/jabel-logo.png', api.defaults.baseURL))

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
    const orderRef = computed(() => order.value?.orderNumber || order.value?.order_number || order.value?.id || '')
    const invoiceDate = computed(() => order.value?.date || new Date().toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-GB'))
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

    // One row per order line: name, the chosen variant(s), unit price, quantity and the line total.
    const rows = computed(() => (order.value?.items || order.value?.products || []).map((item, idx) => {
      const quantity = Number(item.quantity) || 0
      const unit = Number(item.price ?? item.unit_price) || 0
      return {
        key: item.id || idx,
        name: localized(item.product || item, 'name'),
        choices: itemChoiceLines(item),
        unit,
        quantity,
        total: Number(item.total) || unit * quantity,
      }
    }))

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
      const rootStyle = getComputedStyle(document.documentElement)
      const brand = rootStyle.getPropertyValue('--color-brand-primary').trim() || '#267B00'
      const brandContrast = rootStyle.getPropertyValue('--color-brand-contrast').trim() || '#ffffff'
      const safeCurrency = escapeHtml(currency.value ?? currency)
      const money = (value) => formatPriceHtml(value || 0, safeCurrency)
      const o = order.value
      const ref = escapeHtml(orderRef.value)
      const logo = escapeHtml(new URL(logoSrc.value, window.location.origin).href)

      const rowsHtml = rows.value.map((row) => `
        <div class="row">
          <div class="c-product"><div class="r-title">${escapeHtml(row.name)}</div>${row.choices.map((line) => `<div class="r-variant">${escapeHtml(line)}</div>`).join('')}</div>
          <div class="c-unit muted">${money(row.unit)}</div>
          <div class="c-qty">${escapeHtml(row.quantity)}</div>
          <div class="c-total strong">${money(row.total)}</div>
        </div>`).join('')

      const printWindow = window.open('', '_blank')
      if (!printWindow) return
      printWindow.opener = null
      printWindow.document.write(`<!DOCTYPE html>
<html dir="${dir}" lang="${isRtl ? 'ar' : 'en'}">
<head>
<meta charset="utf-8" />
<title>${t('invoice.tax_badge')} - ${ref}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'IBM Plex Sans Arabic', Arial, sans-serif; direction: ${dir}; color: #000; background: #fff; padding: 32px; }
  .card { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
  .title { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
  .line { font-size: 12px; color: #64748B; line-height: 1.6; }
  .brand { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; text-align: end; }
  .brand img { height: 64px; max-width: 180px; object-fit: contain; }
  .brand-name { font-size: 13px; font-weight: 700; color: ${brand}; }
  hr { border: 0; border-top: 1px solid #E2E8F0; }
  .parties { display: flex; gap: 40px; }
  .party { flex: 1; display: flex; flex-direction: column; gap: 6px; }
  .party h2 { font-size: 16px; font-weight: 500; }
  .party p { font-size: 14px; color: #64748B; }
  .items-head, .row { display: flex; align-items: center; gap: 20px; }
  .items-head { padding: 10px 0; border-bottom: 2px solid #E2E8F0; font-size: 14px; font-weight: 700; color: #64748B; }
  .row { padding: 12px 0; border-bottom: 1px solid #E2E8F0; font-size: 14px; }
  .c-product { flex: 1; }
  .c-unit, .c-total { width: 150px; }
  .c-unit { text-align: center; }
  .c-total { text-align: ${isRtl ? 'left' : 'right'}; }
  .c-qty { width: 80px; text-align: center; }
  .r-title { font-size: 16px; font-weight: 500; }
  .r-variant { font-size: 12px; color: #64748B; margin-top: 2px; }
  .muted { color: #64748B; }
  .strong { font-weight: 700; }
  .totals { width: 360px; margin-inline-start: auto; display: flex; flex-direction: column; gap: 8px; }
  .t-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; }
  .t-row .l { color: #64748B; }
  .t-row .v { font-weight: 700; }
  .discount { color: #E53333; }
  .free { color: #10B981; }
  .grand { font-size: 24px; font-weight: 700; }
  .grand .l { color: #000; font-size: 16px; }
  .foot { display: flex; justify-content: space-between; font-size: 12px; }
  .foot .thanks { color: #94A3B8; }
  .brand-bar { height: 4px; background: ${brand}; color: ${brandContrast}; border-radius: 2px; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div>
        <div class="title">${t('invoice.tax_badge')}</div>
        <div class="line">${t('invoice.invoice_number')}: <bdi dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">#${ref}</bdi></div>
        <div class="line">${t('invoice.issue_date')}: ${escapeHtml(invoiceDate.value)}</div>
        <div class="line">${t('invoice.order_status')}: ${escapeHtml(formatOrderStatus(o.status))}</div>
      </div>
      <div class="brand">
        <img src="${logo}" alt="${escapeHtml(companyName.value)}" />
        <div class="brand-name">${escapeHtml(companyName.value)}</div>
        ${companyTaxId.value ? `<div class="line">${t('invoice.tax_number')}: ${escapeHtml(companyTaxId.value)}</div>` : ''}
        ${companyAddress.value ? `<div class="line">${escapeHtml(companyAddress.value)}</div>` : ''}
        ${companyPhone.value ? `<div class="line" dir="ltr">${escapeHtml(companyPhone.value)}</div>` : ''}
        ${companyEmail.value ? `<div class="line">${escapeHtml(companyEmail.value)}</div>` : ''}
      </div>
    </div>
    <hr />
    <div class="parties">
      <div class="party">
        <h2>${t('invoice.customer_info_title')}</h2>
        <p>${t('invoice.name')}: ${escapeHtml(customer.value.name)}</p>
        <p>${t('invoice.mobile')}: <span dir="ltr">${escapeHtml(customer.value.phone)}</span></p>
        <p>${t('invoice.email')}: ${escapeHtml(customer.value.email)}</p>
      </div>
      <div class="party">
        <h2>${t('invoice.delivery_address')}</h2>
        <p>${escapeHtml(customer.value.name)}</p>
        <p>${escapeHtml(deliveryAddress.value)}</p>
      </div>
    </div>
    <div>
      <div class="items-head">
        <div class="c-product">${t('invoice.product')}</div>
        <div class="c-unit">${t('invoice.unit_price')}</div>
        <div class="c-qty">${t('invoice.quantity')}</div>
        <div class="c-total">${t('invoice.total')}</div>
      </div>
      ${rowsHtml}
    </div>
    <div class="totals">
      <div class="t-row"><span class="l">${t('invoice.subtotal_excl_vat')}</span><span class="v">${money(o.subtotal)}</span></div>
      <div class="t-row"><span class="l">${vatLabel('vat_15')}</span><span class="v">${money(o.tax)}</span></div>
      ${o.discount > 0 ? `<div class="t-row"><span class="l">${t('invoice.discount')}</span><span class="v discount">-${money(o.discount)}</span></div>` : ''}
      <div class="t-row"><span class="l">${t('invoice.shipping_cost')}</span>${o.shipping > 0 ? `<span class="v">${money(o.shipping)}</span>` : `<span class="v free">${t('invoice.free')}</span>`}</div>
      <hr />
      <div class="t-row grand"><span class="l">${t('invoice.grand_total_due')}</span><span class="v">${money(o.total || o.total_amount)}</span></div>
    </div>
    <hr />
    <div class="foot">
      <span>${t('invoice.payment_method')}: ${escapeHtml(formatPaymentMethod(o.payment_method))}</span>
      <span class="thanks">${t('invoice.print_footer')}</span>
    </div>
  </div>
</body>
</html>`)
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
    }

    // "Download" saves a real PDF file of the invoice card; "Print" keeps the browser print window.
    const invoiceCard = ref(null)
    const downloading = ref(false)
    const downloadError = ref(false)
    const downloadInvoice = async () => {
      if (downloading.value) return
      downloading.value = true
      downloadError.value = false
      try {
        await downloadElementAsPdf(invoiceCard.value, invoiceFileName(orderRef.value))
      } catch (error) {
        console.error('Invoice PDF failed', error)
        downloadError.value = true
      } finally {
        downloading.value = false
      }
    }

    const goBack = () => {
      router.back()
    }

    onMounted(() => {
      invoiceStore.load(route.params.id)
    })

    return {
      companyName, companyPhone, companyEmail, companyAddress, logoSrc, customer, deliveryAddress,
      rows,
      orderRef,
      invoiceDate,
      companyTaxId,
      vatLabel,
      order,
      loading,
      siteLogo,
      siteName,
      currency,
      printInvoice,
      invoiceCard,
      downloading,
      downloadError,
      downloadInvoice,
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
  background: #F8FAFC;
  min-height: 100vh;
  padding: 16px 20px 80px;
  font-family: 'IBM Plex Sans Arabic', sans-serif;
  color: #000;
}

/* On desktop the fixed header (announcement bar + two rows) is taller than the page offset; below 1025px the layout adds its own. */
@media (min-width: 1025px) {
  .invoice-page { padding-top: 190px; }
}

.invoice-breadcrumb {
  max-width: 960px;
  margin: 0 auto 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  line-height: 21px;
}
.invoice-breadcrumb a { color: #64748B; text-decoration: none; }
.invoice-breadcrumb a:hover { color: var(--color-brand-primary, #267B00); }
.crumb-sep { color: #64748B; }
[dir='ltr'] .crumb-sep, .lang-en .crumb-sep { transform: none; }
:is([dir='rtl'], .lang-ar) .crumb-sep { transform: scaleX(-1); display: inline-block; }
.crumb-current { color: #000; }

.invoice-main { max-width: 960px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }

.invoice-card {
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
  padding: 48px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.invoice-rule { border: 0; border-top: 1px solid #E2E8F0; margin: 0; width: 100%; }

.invoice-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
.head-title-block { display: flex; flex-direction: column; gap: 6px; }
.head-title { font-size: 24px; line-height: 36px; font-weight: 700; margin: 0; }
.ltr-ref { display: inline-block; direction: ltr; unicode-bidi: isolate; white-space: nowrap; }
.head-line { margin: 0; font-size: 12px; line-height: 18px; color: #64748B; }
.head-status { color: var(--color-brand-primary, #267B00); font-weight: 700; }

.head-brand { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; text-align: end; }
.brand-logo-img { height: 72px; max-width: 200px; object-fit: contain; }
.brand-name { margin: 0; font-size: 14px; font-weight: 700; color: var(--color-brand-primary, #267B00); }
.brand-line { margin: 0; font-size: 12px; line-height: 18px; color: #64748B; }

.invoice-parties { display: flex; gap: 40px; }
.party-col { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.party-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
.party-line { margin: 0; font-size: 14px; line-height: 21px; color: #64748B; }

.invoice-items { display: flex; flex-direction: column; }
.items-head, .items-row { display: flex; align-items: center; gap: 20px; }
.items-head { padding: 10px 0; border-bottom: 2px solid #E2E8F0; font-size: 14px; line-height: 21px; font-weight: 700; color: #64748B; }
.items-row { padding: 12px 0; border-bottom: 1px solid #E2E8F0; font-size: 14px; line-height: 21px; }
.col-product { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.items-head .col-product { display: block; }
.col-unit, .col-total { width: 150px; flex: none; }
.col-unit { text-align: center; }
.col-total { text-align: start; }
.col-qty { width: 80px; flex: none; text-align: center; }
.row-title { font-size: 16px; line-height: 24px; font-weight: 500; }
.row-variant { font-size: 12px; line-height: 18px; color: #64748B; }
.row-muted { color: #64748B; }
.row-strong { font-weight: 700; }

.invoice-totals { width: 360px; margin-inline-start: auto; display: flex; flex-direction: column; gap: 8px; }
.totals-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; line-height: 21px; }
.totals-label { color: #64748B; }
.totals-value { font-weight: 700; }
.totals-discount { color: #E53333; }
.totals-free { color: #10B981; }
.totals-grand { align-items: center; }
.grand-label { font-size: 16px; line-height: 24px; font-weight: 700; }
.grand-value { font-size: 24px; line-height: 36px; font-weight: 700; }

.invoice-foot { display: flex; justify-content: space-between; align-items: center; gap: 16px; font-size: 12px; line-height: 18px; }
.foot-thanks { color: #94A3B8; }

/* Same spot as the design: the print and download buttons sit together at the left edge of the card. */
.invoice-actions { display: flex; align-items: center; justify-content: flex-start; gap: 16px; direction: ltr; }
.btn-print, .btn-download {
  display: inline-flex; align-items: center; gap: 8px; height: 48px; padding: 12px 24px;
  border-radius: 6px; font-size: 16px; line-height: 24px; font-weight: 700; cursor: pointer;
  font-family: inherit; transition: background 0.2s ease, transform 0.2s ease;
}
.btn-print { background: #fff; color: #000; border: 1.5px solid #000; }
.btn-print:hover { background: #F8FAFC; }
.btn-download { background: var(--color-brand-primary, #267B00); color: var(--color-brand-contrast, #fff); border: 1.5px solid var(--color-brand-primary, #267B00); }
.btn-download:hover { background: var(--color-button-hover, var(--color-brand-primary, #267B00)); transform: translateY(-1px); }
.btn-download:disabled { opacity: 0.7; cursor: progress; transform: none; }
.invoice-download-error { margin: 8px 0 0; color: #B91C1C; font-size: 14px; }
.btn-download:active { background: var(--color-button-active, var(--color-brand-primary, #267B00)); }

.loading-state, .error-state {
  text-align: center; padding: 60px 20px; background: #fff; border-radius: 12px;
  max-width: 500px; margin: 40px auto; border: 1px solid #E2E8F0;
}
.spinner {
  width: 44px; height: 44px; border: 4px solid #f3f4f6;
  border-top: 4px solid var(--color-brand-primary, #267B00);
  border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px;
}
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .invoice-card { padding: 20px 16px; gap: 24px; }
  .invoice-head { flex-direction: column-reverse; align-items: stretch; }
  .head-brand { align-items: flex-start; text-align: start; }
  .invoice-parties { flex-direction: column; gap: 20px; }
  .items-head { display: none; }
  .items-row { flex-wrap: wrap; gap: 8px 12px; }
  .col-product { flex: 1 1 100%; }
  .col-unit, .col-qty, .col-total { width: auto; text-align: start; }
  .col-qty::before { content: '× '; }
  .items-row .col-total { margin-inline-start: auto; }
  .invoice-totals { width: 100%; }
  .invoice-foot { flex-direction: column; align-items: flex-start; }
  .invoice-actions { flex-direction: column; align-items: stretch; }
  .btn-print, .btn-download { justify-content: center; }
}
</style>
