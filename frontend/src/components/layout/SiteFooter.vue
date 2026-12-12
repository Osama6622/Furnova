<script setup>
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useCategoriesStore } from '@/stores/categoriesStore';
import { formatPrice } from '@/utils/formatters';

const { t } = useI18n();
const categoriesStore = useCategoriesStore();
</script>

<template>
  <footer class="bg-dark text-white pt-5 pb-4 mt-5">
    <div class="container">
      <div class="row g-4">
        <div class="col-lg-4">
          <div class="font-serif fs-2 fw-bold mb-2" style="letter-spacing: 0.04em">{{ t('brand.name') }}</div>
          <p class="small opacity-75" style="max-width: 320px">{{ t('brand.tagline') }}</p>
          <div class="d-flex gap-3 fs-5">
            <a href="https://instagram.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Instagram"><i class="bi bi-instagram"></i></a>
            <a href="https://pinterest.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Pinterest"><i class="bi bi-pinterest"></i></a>
            <a href="https://facebook.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
          </div>
        </div>
        <div class="col-6 col-lg-2">
          <h6 class="eyebrow text-white-50">{{ t('footer.shop') }}</h6>
          <ul class="list-unstyled small d-grid gap-2">
            <li v-for="c in categoriesStore.categories.slice(0, 6)" :key="c.id">
              <router-link class="text-white opacity-75 text-decoration-none" :to="{ name: 'products', query: { category: c.slug } }">
                {{ localized(c, 'name') }}
              </router-link>
            </li>
          </ul>
        </div>
        <div class="col-6 col-lg-2">
          <h6 class="eyebrow text-white-50">{{ t('footer.account') }}</h6>
          <ul class="list-unstyled small d-grid gap-2">
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account">{{ t('nav.myAccount') }}</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account/orders">{{ t('footer.orderTracking') }}</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account/wishlist">{{ t('nav.wishlist') }}</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/cart">{{ t('nav.cart') }}</router-link></li>
          </ul>
        </div>
        <div class="col-lg-4">
          <h6 class="eyebrow text-white-50">{{ t('footer.customerCare') }}</h6>
          <ul class="list-unstyled small opacity-75 d-grid gap-2">
            <li><i class="bi bi-truck me-2"></i>{{ t('footer.freeDelivery', { amount: formatPrice(1000) }) }}</li>
            <li><i class="bi bi-arrow-repeat me-2"></i>{{ t('footer.returns') }}</li>
            <li><i class="bi bi-shield-check me-2"></i>{{ t('footer.warranty') }}</li>
            <li><i class="bi bi-envelope me-2"></i>hello@furnova.example</li>
          </ul>
        </div>
      </div>
      <hr class="opacity-25 my-4" />
      <div class="d-flex flex-wrap justify-content-between small opacity-50">
        <span>{{ t('footer.copyright', { year: new Date().getFullYear() }) }}</span>
        <span>{{ t('footer.legal') }}</span>
      </div>
    </div>
  </footer>
</template>
