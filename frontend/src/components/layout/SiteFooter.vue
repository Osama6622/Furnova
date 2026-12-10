<script setup>
import { useCategoriesStore } from '@/stores/categoriesStore';
const categoriesStore = useCategoriesStore();
</script>

<template>
  <footer class="bg-dark text-white pt-5 pb-4 mt-5">
    <div class="container">
      <div class="row g-4">
        <div class="col-lg-4">
          <div class="font-serif fs-2 fw-bold mb-2" style="letter-spacing: 0.04em">Furnova</div>
          <p class="small opacity-75" style="max-width: 320px">
            Modern, minimalist furniture and home decor crafted from honest materials — designed to be lived in for decades.
          </p>
          <div class="d-flex gap-3 fs-5">
            <a href="https://instagram.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Instagram"><i class="bi bi-instagram"></i></a>
            <a href="https://pinterest.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Pinterest"><i class="bi bi-pinterest"></i></a>
            <a href="https://facebook.com" target="_blank" rel="noopener" class="text-white opacity-75" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
          </div>
        </div>
        <div class="col-6 col-lg-2">
          <h6 class="eyebrow text-white-50">Shop</h6>
          <ul class="list-unstyled small d-grid gap-2">
            <li v-for="c in categoriesStore.categories.slice(0, 6)" :key="c.id">
              <router-link class="text-white opacity-75 text-decoration-none" :to="{ name: 'products', query: { category: c.slug } }">{{ c.name }}</router-link>
            </li>
          </ul>
        </div>
        <div class="col-6 col-lg-2">
          <h6 class="eyebrow text-white-50">Account</h6>
          <ul class="list-unstyled small d-grid gap-2">
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account">My Account</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account/orders">Order Tracking</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/account/wishlist">Wishlist</router-link></li>
            <li><router-link class="text-white opacity-75 text-decoration-none" to="/cart">Cart</router-link></li>
          </ul>
        </div>
        <div class="col-lg-4">
          <h6 class="eyebrow text-white-50">Customer care</h6>
          <ul class="list-unstyled small opacity-75 d-grid gap-2">
            <li><i class="bi bi-truck me-2"></i>Free standard delivery over $1,000</li>
            <li><i class="bi bi-arrow-repeat me-2"></i>30-day easy returns</li>
            <li><i class="bi bi-shield-check me-2"></i>Up to 10-year warranty</li>
            <li><i class="bi bi-envelope me-2"></i>hello@furnova.example</li>
          </ul>
        </div>
      </div>
      <hr class="opacity-25 my-4" />
      <div class="d-flex flex-wrap justify-content-between small opacity-50">
        <span>© {{ new Date().getFullYear() }} Furnova. Demo project — payments are simulated.</span>
        <span>Privacy · Terms · Shipping</span>
      </div>
    </div>
  </footer>
</template>
