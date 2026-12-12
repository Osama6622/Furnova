<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import api from '@/services/api';
import { useToastStore } from '@/stores/toastStore';
import { useCurrencyStore } from '@/stores/currencyStore';
import LoadingSpinner from '@/components/common/LoadingSpinner.vue';
import { formatDate, formatMoney } from '@/utils/formatters';

const { t } = useI18n();
const toast = useToastStore();
const currencyStore = useCurrencyStore();
const rows = ref([]);
const loading = ref(true);
const savingCode = ref('');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/currencies', { params: { all: 'true' } });
    rows.value = data.data.currencies.map((c) => ({ ...c, draftRate: c.rate }));
  } catch (err) {
    toast.error(err.friendlyMessage);
  } finally {
    loading.value = false;
  }
}

async function save(row, changes) {
  savingCode.value = row.code;
  try {
    const { data } = await api.put(`/currencies/${row.code}`, changes);
    Object.assign(row, data.data.currency, { draftRate: data.data.currency.rate });
    toast.success(data.message);
    await currencyStore.fetchCurrencies(); // refresh storefront prices immediately
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
    row.draftRate = row.rate;
  } finally {
    savingCode.value = '';
  }
}

onMounted(load);
</script>

<template>
  <div>
    <h1 class="mb-1">{{ t('admin.currencies') }}</h1>
    <p class="text-muted-warm small mb-4" style="max-width: 760px">{{ t('admin.currenciesHint') }}</p>
    <LoadingSpinner v-if="loading" :label="t('common.loading')" />
    <div v-else class="furnova-card p-2 table-responsive">
      <table class="table mb-0">
        <thead>
          <tr>
            <th>{{ t('admin.currencyCol') }}</th>
            <th>{{ t('admin.symbolCol') }}</th>
            <th style="min-width: 210px">{{ t('admin.rateCol') }}</th>
            <th>{{ t('admin.preview') }}</th>
            <th>{{ t('account.statusCol') }}</th>
            <th>{{ t('admin.updatedCol') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.code">
            <td>
              <div class="fw-medium">{{ localized(row, 'name') }} <span class="text-muted-warm">({{ row.code }})</span></div>
              <span v-if="row.isBase" class="badge badge-soft">{{ t('admin.baseCurrency') }}</span>
            </td>
            <td>{{ row.symbol }}</td>
            <td>
              <form class="input-group input-group-sm" @submit.prevent="save(row, { rate: Number(row.draftRate) })">
                <input
                  v-model="row.draftRate"
                  type="number"
                  step="0.000001"
                  min="0.000001"
                  class="form-control"
                  :disabled="row.isBase"
                  :aria-label="`${row.code} rate`"
                  required
                />
                <button
                  v-if="!row.isBase"
                  class="btn btn-furnova"
                  :disabled="savingCode === row.code || Number(row.draftRate) === Number(row.rate)"
                >
                  {{ t('account.save') }}
                </button>
              </form>
            </td>
            <td>{{ formatMoney(100 * Number(row.draftRate || 0), row.code) }}</td>
            <td>
              <div class="form-check form-switch">
                <input
                  :id="`active-${row.code}`"
                  class="form-check-input"
                  type="checkbox"
                  :checked="row.isActive"
                  :disabled="row.isBase || savingCode === row.code"
                  @change="save(row, { isActive: $event.target.checked })"
                />
                <label :for="`active-${row.code}`" class="form-check-label small">
                  {{ row.isActive ? t('admin.active') : t('admin.inactive') }}
                </label>
              </div>
            </td>
            <td class="small text-muted-warm">{{ formatDate(row.updatedAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
