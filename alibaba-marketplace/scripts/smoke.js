// Smoke test script: register supplier/admin, create product, approve it, verify listing
const API = 'http://localhost:5000/api';

async function postJson(path, body){
  const res = await fetch(API + path, {method:'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)});
  return res;
}

async function postForm(path, form, token){
  const headers = token ? { 'Authorization': 'Bearer ' + token } : {};
  const res = await fetch(API + path, { method: 'POST', body: form, headers });
  return res;
}

async function patchJson(path, body, token){
  const res = await fetch(API + path, {method:'PATCH', headers: {'Content-Type':'application/json','Authorization':'Bearer ' + token}, body: JSON.stringify(body)});
  return res;
}

async function get(path){
  const res = await fetch(API + path);
  return res;
}

(async ()=>{
  try{
    console.log('Registering supplier...');
    let r = await postJson('/auth/register', { email: 'supplier@example.local', password: 'Password123!', role: 'supplier', companyName: 'ACME Supplies' });
    const supplierReg = await r.json();
    console.log('supplier register status', r.status, supplierReg);

    console.log('Registering admin...');
    r = await postJson('/auth/register', { email: 'admin@example.local', password: 'AdminPass123!', role: 'admin', companyName: 'Platform' });
    const adminReg = await r.json();
    console.log('admin register status', r.status, adminReg);

    console.log('Logging in supplier...');
    r = await postJson('/auth/login', { email: 'supplier@example.local', password: 'Password123!' });
    const supplierLogin = await r.json();
    console.log('supplier login', r.status, supplierLogin);
    const supplierToken = supplierLogin.token;

    console.log('Creating product as supplier (multipart form, no files)...');
    const form = new FormData();
    form.append('name','Test Widget');
    form.append('price','19.99');
    form.append('moq','100');
    form.append('description','An example widget');
    form.append('category','Widgets');
    r = await postForm('/products', form, supplierToken);
    const created = await r.json();
    console.log('product created', r.status, created);
    const productId = created._id || created.id || created._id;

    console.log('Logging in admin...');
    r = await postJson('/auth/login', { email: 'admin@example.local', password: 'AdminPass123!' });
    const adminLogin = await r.json();
    const adminToken = adminLogin.token;
    console.log('admin login', r.status, adminLogin);

    console.log('Admin approving product...');
    r = await patchJson('/admin/approve/' + productId, {}, adminToken);
    const approved = await r.json();
    console.log('approve result', r.status, approved);

    console.log('Fetching public products...');
    r = await get('/products');
    const list = await r.json();
    console.log('public products count', Array.isArray(list) ? list.length : 'err', list[0]);

    console.log('Smoke tests done.');
  }catch(err){
    console.error('Smoke error', err);
    process.exit(1);
  }
})();
