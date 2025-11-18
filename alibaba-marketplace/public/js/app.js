const API_URL = window.location.origin + '/api';

const token = localStorage.getItem('token');
const authLinks = document.getElementById('auth-links');

if (authLinks) {
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      authLinks.innerHTML = `<span class="muted">${payload.email || payload.id}</span> <button id="logoutBtn" class="btn" style="background:#ef4444">Logout</button>`;
      document.getElementById('logoutBtn').addEventListener('click', logout);
    } catch (e) {
      authLinks.innerHTML = `<a href="/login.html">Login</a> | <a href="/register.html">Register</a>`;
    }
  } else {
    authLinks.innerHTML = `<a href="/login.html" class="pill">Login</a> <a href="/register.html" class="pill">Register</a> <a href="/chat.html" class="pill">Messages</a>`;
  }
}

const grid = document.getElementById('product-grid');
const searchInput = document.getElementById('search');
const searchBtn = document.getElementById('searchBtn');
const topCats = document.getElementById('top-cats');
const paginationEl = document.getElementById('pagination');

let state = { page: 1, limit: 12, search: '', category: '' };

async function fetchProducts() {
  const params = new URLSearchParams({ page: state.page, limit: state.limit });
  if (state.search) params.set('search', state.search);
  if (state.category) params.set('category', state.category);
  const res = await fetch(`${API_URL}/products?` + params.toString());
  return res.json();
}

function renderProducts(products) {
  grid.innerHTML = products.map(p => {
    const img = (p.images && p.images[0]) ? p.images[0] : '/uploads/placeholder-300.png';
    return `
      <div class="card">
        <img src="${img}" alt="${escapeHtml(p.name)}">
        <h3 style="margin:8px 0">${escapeHtml(p.name)}</h3>
        <div class="meta">
          <div>
            <div class="price">${p.price} €</div>
            <div class="muted">MOQ: ${p.moq}</div>
          </div>
          <div class="supplier">${p.supplierId?.companyName || 'N/A'}</div>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(str){ return (str||'').replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c]); }

async function loadProducts() {
  try {
    const products = await fetchProducts();
    renderProducts(products);
    // populate sample categories from products
    populateCategories(products);
  } catch (err) {
    console.error(err);
    grid.innerHTML = '<div class="muted">Impossible de charger les produits.</div>';
  }
}

function populateCategories(products){
  if (!topCats) return;
  const cats = Array.from(new Set(products.map(p=>p.category).filter(Boolean))).slice(0,8);
  topCats.innerHTML = '<div class="pill" onclick="setCategory(\'\')">Tous</div>' + cats.map(c=>`<div class="pill" onclick="setCategory('${c.replace(/'/g,'\'')}">${c}</div>`).join('');
}

window.setCategory = (c)=>{ state.category = c; document.getElementById('current-cat').innerText = c || 'Tous'; loadProducts(); }

searchBtn?.addEventListener('click', ()=>{ state.search = searchInput.value.trim(); state.page = 1; loadProducts(); });
searchInput?.addEventListener('keydown', (e)=>{ if(e.key==='Enter') searchBtn.click(); });

function logout(){ localStorage.removeItem('token'); location.reload(); }

loadProducts();