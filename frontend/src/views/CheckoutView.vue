<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import api from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useOrdersStore } from '@/stores/ordersStore';
import { useToastStore } from '@/stores/toastStore';
import { useCurrencyStore } from '@/stores/currencyStore';
import EmptyState from '@/components/common/EmptyState.vue';
import { formatPrice } from '@/utils/formatters';

const { t, tm } = useI18n();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const ordersStore = useOrdersStore();
const toast = useToastStore();
const currency = useCurrencyStore();

const steps = computed(() => tm('checkout.steps'));
const step = ref(0);
const placing = ref(false);
const stepError = ref('');
const addresses = ref([]);
const paymobEnabled = ref(false);

const form = reactive({
  shippingName: `${auth.user?.firstName || ''} ${auth.user?.lastName || ''}`.trim(),
  shippingEmail: auth.user?.email || '',
  shippingPhone: auth.user?.phone || '',
  shippingStreet: '',
  shippingCity: '',
  shippingState: '',
  shippingPostalCode: '',
  shippingCountry: 'United States',
  shippingMethod: 'STANDARD',
  paymentMethod: 'MOCK_CARD',
  notes: '',
  card: { cardholderName: '', cardNumber: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' },
});

const methods = computed(() => [
  { id: 'STANDARD', label: t('checkout.methods.STANDARD.label'), eta: t('checkout.methods.STANDARD.eta'), price: 49, free: 1000 },
  { id: 'EXPRESS', label: t('checkout.methods.EXPRESS.label'), eta: t('checkout.methods.EXPRESS.eta'), price: 99, free: null },
  { id: 'WHITE_GLOVE', label: t('checkout.methods.WHITE_GLOVE.label'), eta: t('checkout.methods.WHITE_GLOVE.eta'), price: 149, free: 2000 },
]);

const shipping = computed(() => {
  const m = methods.value.find((x) => x.id === form.shippingMethod);
  if (cart.subtotal <= 0) return 0;
  return m.free !== null && cart.subtotal >= m.free ? 0 : m.price;
});
const taxable = computed(() => Math.max(0, cart.subtotal - cart.couponDiscount));
const tax = computed(() => Math.round(taxable.value * 0.08 * 100) / 100);
const total = computed(() => Math.round((taxable.value + shipping.value + tax.value) * 100) / 100);

function useAddress(a) {
  form.shippingName = a.fullName;
  form.shippingPhone = a.phone;
  form.shippingStreet = a.apartment ? `${a.street}, ${a.apartment}` : a.street;
  form.shippingCity = a.city;
  form.shippingState = a.state;
  form.shippingPostalCode = a.postalCode;
  form.shippingCountry = a.country;
}

function validateStep() {
  stepError.value = '';
  if (step.value === 0) {
    if (!form.shippingName.trim() || !/^\S+@\S+\.\S+$/.test(form.shippingEmail) || form.shippingPhone.trim().length < 5) {
      stepError.value = t('checkout.errors.customer');
      return false;
    }
  }
  if (step.value === 1) {
    if (!form.shippingStreet.trim() || !form.shippingCity.trim() || !form.shippingState.trim() || form.shippingPostalCode.trim().length < 3) {
      stepError.value = t('checkout.errors.address');
      return false;
    }
  }
  if (step.value === 3 && form.paymentMethod === 'MOCK_CARD') {
    const digits = form.card.cardNumber.replace(/\s/g, '');
    if (!/^\d{12,19}$/.test(digits) || !/^\d{3,4}$/.test(form.card.cvc) || form.card.expiry.length < 4 || form.card.cardholderName.trim().length < 2) {
      stepError.value = t('checkout.errors.card');
      return false;
    }
  }
  return true;
}

function next() { if (validateStep()) step.value++; }
function back() { stepError.value = ''; step.value--; }

async function placeOrder() {
  placing.value = true;
  try {
    const payload = {
      shippingName: form.shippingName,
      shippingEmail: form.shippingEmail,
      shippingPhone: form.shippingPhone,
      shippingStreet: form.shippingStreet,
      shippingCity: form.shippingCity,
      shippingState: form.shippingState,
      shippingPostalCode: form.shippingPostalCode,
      shippingCountry: form.shippingCountry,
      shippingMethod: form.shippingMethod,
      paymentMethod: form.paymentMethod,
      couponCode: cart.appliedCoupon?.code || null,
      notes: form.notes || null,
      cardDetails: form.paymentMethod === 'MOCK_CARD' ? form.card : null,
      currency: currency.code,
    };
    const order = await ordersStore.placeOrder(payload);
    cart.clearLocalState();

    if (form.paymentMethod === 'PAYMOB') {
      try {
        const { data } = await api.post('/payments/paymob/intention', { orderId: order.id });
        if (data?.data?.checkoutUrl) {
          toast.success(t('checkout.paymobRedirecting'));
          window.location.assign(data.data.checkoutUrl);
          return;
        }
      } catch (payErr) {
        toast.error(payErr.friendlyMessage || t('checkout.paymobStartError'));
      }
    }

    toast.success(t('checkout.orderPlaced'));
    router.replace({ name: 'order-confirmation', params: { id: order.id } });
  } catch (err) {
    toast.error(err.response?.data?.details?.[0]?.message || err.friendlyMessage);
    await cart.fetchCart();
  } finally {
    placing.value = false;
  }
}

onMounted(async () => {
  await cart.fetchCart();
  try {
    const { data } = await api.get('/payments/config');
    paymobEnabled.value = Boolean(data?.data?.paymob?.enabled);
    if (paymobEnabled.value) {
      form.paymentMethod = 'PAYMOB';
    }
  } catch { /* optional */ }
  try {
    const { data } = await api.get('/users/addresses');
    addresses.value = data.data.addresses;
    const def = addresses.value.find((a) => a.isDefault) || addresses.value[0];
    if (def) useAddress(def);
  } catch { /* optional */ }
});
</script>

<template>
  <div class="container py-4">
    <h1 class="mb-3">{{ t('checkout.title') }}</h1>
    <EmptyState v-if="cart.items.length === 0" icon="bi-bag" :title="t('cart.emptyTitle')" :action-label="t('cart.startShopping')" action-to="/products" />

    <template v-else>
      <ol class="list-unstyled d-flex flex-wrap gap-2 mb-4 small">
        <li v-for="(s, i) in steps" :key="s" class="badge rounded-pill px-3 py-2" :class="i === step ? 'bg-dark' : i < step ? 'bg-success' : 'bg-secondary-subtle text-dark'">
          {{ i + 1 }}. {{ s }}
        </li>
      </ol>

      <div class="row g-4">
        <div class="col-lg-8">
          <div class="furnova-card p-4">
            <div v-if="stepError" class="alert alert-danger py-2 small" role="alert">{{ stepError }}</div>

            <div v-if="step === 0">
              <h4 class="font-serif">{{ t('checkout.customerInfo') }}</h4>
              <div class="row g-3">
                <div class="col-12"><label class="form-label">{{ t('checkout.fullName') }}</label><input v-model="form.shippingName" class="form-control" /></div>
                <div class="col-md-6"><label class="form-label">{{ t('checkout.email') }}</label><input v-model="form.shippingEmail" type="email" class="form-control" /></div>
                <div class="col-md-6"><label class="form-label">{{ t('checkout.phone') }}</label><input v-model="form.shippingPhone" class="form-control" /></div>
              </div>
            </div>

            <div v-else-if="step === 1">
              <h4 class="font-serif">{{ t('checkout.shippingAddress') }}</h4>
              <div v-if="addresses.length" class="mb-3">
                <label class="form-label">{{ t('checkout.useSavedAddress') }}</label>
                <div class="d-flex flex-wrap gap-2">
                  <button v-for="a in addresses" :key="a.id" type="button" class="btn btn-sm btn-furnova-outline" @click="useAddress(a)">{{ a.label }} — {{ a.street }}</button>
                </div>
              </div>
              <div class="row g-3">
                <div class="col-12"><label class="form-label">{{ t('checkout.street') }}</label><input v-model="form.shippingStreet" class="form-control" /></div>
                <div class="col-md-6"><label class="form-label">{{ t('checkout.city') }}</label><input v-model="form.shippingCity" class="form-control" /></div>
                <div class="col-md-3"><label class="form-label">{{ t('checkout.state') }}</label><input v-model="form.shippingState" class="form-control" /></div>
                <div class="col-md-3"><label class="form-label">{{ t('checkout.postalCode') }}</label><input v-model="form.shippingPostalCode" class="form-control" /></div>
                <div class="col-12"><label class="form-label">{{ t('checkout.country') }}</label><input v-model="form.shippingCountry" class="form-control" /></div>
                <div class="col-12"><label class="form-label">{{ t('checkout.notes') }}</label><textarea v-model="form.notes" rows="2" class="form-control"></textarea></div>
              </div>
            </div>

            <div v-else-if="step === 2">
              <h4 class="font-serif">{{ t('checkout.shippingMethod') }}</h4>
              <label v-for="m in methods" :key="m.id" class="d-flex align-items-center gap-3 border rounded-3 p-3 mb-2" :class="{ 'border-dark': form.shippingMethod === m.id }" style="cursor: pointer">
                <input v-model="form.shippingMethod" type="radio" class="form-check-input mt-0" :value="m.id" />
                <div class="flex-grow-1"><div class="fw-medium">{{ m.label }}</div><small class="text-muted-warm">{{ m.eta }}</small></div>
                <strong>{{ m.free !== null && cart.subtotal >= m.free ? t('cart.free') : formatPrice(m.price) }}</strong>
              </label>
            </div>

            <div v-else-if="step === 3">
              <h4 class="font-serif">{{ t('checkout.paymentMethod') }}</h4>
              <label v-if="paymobEnabled" class="d-flex align-items-center gap-3 border rounded-3 p-3 mb-2" :class="{ 'border-dark': form.paymentMethod === 'PAYMOB' }" style="cursor: pointer">
                <input v-model="form.paymentMethod" type="radio" class="form-check-input mt-0" value="PAYMOB" />
                <div><div class="fw-medium"><i class="bi bi-shield-check me-2 text-success"></i>{{ t('checkout.paymob') }}</div><small class="text-muted-warm">{{ t('checkout.paymobNote') }}</small></div>
              </label>
              <label class="d-flex align-items-center gap-3 border rounded-3 p-3 mb-2" :class="{ 'border-dark': form.paymentMethod === 'MOCK_CARD' }" style="cursor: pointer">
                <input v-model="form.paymentMethod" type="radio" class="form-check-input mt-0" value="MOCK_CARD" />
                <div><div class="fw-medium"><i class="bi bi-credit-card me-2"></i>{{ t('checkout.payOnline') }}</div><small class="text-muted-warm">{{ t('checkout.payOnlineNote') }}</small></div>
              </label>
              <label class="d-flex align-items-center gap-3 border rounded-3 p-3 mb-3" :class="{ 'border-dark': form.paymentMethod === 'COD' }" style="cursor: pointer">
                <input v-model="form.paymentMethod" type="radio" class="form-check-input mt-0" value="COD" />
                <div><div class="fw-medium"><i class="bi bi-cash-coin me-2"></i>{{ t('checkout.cod') }}</div><small class="text-muted-warm">{{ t('checkout.codNote') }}</small></div>
              </label>
              <div v-if="form.paymentMethod === 'MOCK_CARD'" class="row g-3">
                <div class="col-12"><div class="alert alert-info py-2 small mb-0">{{ t('checkout.testModeNotice') }}</div></div>
                <div class="col-12"><label class="form-label">{{ t('checkout.cardholderName') }}</label><input v-model="form.card.cardholderName" class="form-control" autocomplete="cc-name" /></div>
                <div class="col-12"><label class="form-label">{{ t('checkout.cardNumber') }}</label><input v-model="form.card.cardNumber" class="form-control" inputmode="numeric" autocomplete="cc-number" /></div>
                <div class="col-6"><label class="form-label">{{ t('checkout.expiry') }}</label><input v-model="form.card.expiry" class="form-control" autocomplete="cc-exp" /></div>
                <div class="col-6"><label class="form-label">{{ t('checkout.cvc') }}</label><input v-model="form.card.cvc" class="form-control" autocomplete="cc-csc" /></div>
              </div>
            </div>

            <div v-else>
              <h4 class="font-serif">{{ t('checkout.reviewOrder') }}</h4>
              <div class="row g-3 small mb-3">
                <div class="col-md-6"><strong>{{ t('checkout.shipTo') }}</strong><br />{{ form.shippingName }}<br />{{ form.shippingStreet }}<br />{{ form.shippingCity }}, {{ form.shippingState }} {{ form.shippingPostalCode }}<br />{{ form.shippingCountry }}</div>
                <div class="col-md-6"><strong>{{ t('checkout.contact') }}</strong><br />{{ form.shippingEmail }}<br />{{ form.shippingPhone }}<br /><strong>{{ t('checkout.method') }}:</strong> {{ methods.find((m) => m.id === form.shippingMethod).label }}<br /><strong>{{ t('checkout.payment') }}:</strong> {{ form.paymentMethod === 'COD' ? t('checkout.cod') : form.paymentMethod === 'PAYMOB' ? 'Paymob' : t('checkout.payOnline') }}</div>
              </div>
              <div v-for="i in cart.items" :key="i.id" class="d-flex justify-content-between border-top py-2 small">
                <span>{{ i.quantity }} × {{ localized(i.product, 'name') }} <span class="text-muted-warm">{{ [i.selectedColor, i.selectedSize].filter(Boolean).join(' · ') }}</span></span>
                <span>{{ formatPrice(i.unitPrice * i.quantity) }}</span>
              </div>
            </div>

            <div class="d-flex justify-content-between mt-4">
              <button class="btn btn-furnova-outline" :disabled="step === 0 || placing" @click="back">{{ t('checkout.back') }}</button>
              <button v-if="step < 4" class="btn btn-furnova px-4" @click="next">{{ t('checkout.continue') }}</button>
              <button v-else class="btn btn-furnova px-4" :disabled="placing" @click="placeOrder">{{ placing ? t('checkout.placingOrder') : t('checkout.placeOrder', { total: formatPrice(total) }) }}</button>
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="furnova-card p-4">
            <h5 class="font-serif fs-4">{{ t('cart.summary') }}</h5>
            <div class="d-flex justify-content-between mb-2"><span>{{ t('cart.subtotal') }}</span><span>{{ formatPrice(cart.subtotal) }}</span></div>
            <div v-if="cart.couponDiscount" class="d-flex justify-content-between mb-2 text-success"><span>{{ t('cart.discount') }} ({{ cart.appliedCoupon.code }})</span><span>−{{ formatPrice(cart.couponDiscount) }}</span></div>
            <div class="d-flex justify-content-between mb-2"><span>{{ t('cart.shipping') }}</span><span>{{ shipping ? formatPrice(shipping) : t('cart.free') }}</span></div>
            <div class="d-flex justify-content-between mb-2"><span>{{ t('cart.tax') }}</span><span>{{ formatPrice(tax) }}</span></div>
            <hr />
            <div class="d-flex justify-content-between fs-5 fw-semibold"><span>{{ t('cart.total') }}</span><span>{{ formatPrice(total) }}</span></div>
            <p class="small mt-2 mb-1"><i class="bi bi-currency-exchange me-1"></i>{{ t('cart.paidIn', { currency: currency.current.code }) }}</p>
            <p class="small text-muted-warm mb-0">{{ t('checkout.serverVerifyNote') }}</p>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
