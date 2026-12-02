const API_URL = "/api/products/";
const $ = (id) => document.getElementById(id);
let products = [];

const money = (value) => new Intl.NumberFormat("es-PE", {
  style: "currency", currency: "PEN"
}).format(Number(value || 0));

const categoryNames = {
  electronics: "Electrónica", office: "Oficina", home: "Hogar", other: "Otros"
};

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    let detail = `Error ${response.status}`;
    try {
      const data = await response.json();
      detail = Object.values(data).flat().join(" ");
    } catch (_) {}
    throw new Error(detail);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function loadProducts() {
  $("productsBody").innerHTML = '<tr><td colspan="6" class="empty">Actualizando catálogo...</td></tr>';
  try {
    const data = await request(API_URL);
    products = Array.isArray(data) ? data : (data.results || []);
    renderProducts();
    $("tableFooter").textContent = "Datos obtenidos desde /api/products/";
  } catch (error) {
    $("productsBody").innerHTML = `<tr><td colspan="6" class="empty">${escapeHtml(error.message)}. Verifica que el servidor esté activo.</td></tr>`;
    $("tableFooter").textContent = "No fue posible consultar la API";
  }
}

function renderProducts() {
  const query = $("searchInput").value.trim().toLowerCase();
  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(query) ||
    (categoryNames[p.category] || p.category).toLowerCase().includes(query)
  );
  $("totalProducts").textContent = products.length;
  $("totalStock").textContent = products.reduce((sum, p) => sum + Number(p.stock), 0).toLocaleString("es-PE");
  $("inventoryValue").textContent = money(products.reduce((sum, p) => sum + Number(p.price) * Number(p.stock), 0));
  $("resultCount").textContent = `${filtered.length} resultado(s)`;
  if (!filtered.length) {
    $("productsBody").innerHTML = '<tr><td colspan="6" class="empty">No hay productos que coincidan con la búsqueda.</td></tr>';
    return;
  }
  $("productsBody").innerHTML = filtered.map(p => {
    const stockClass = p.stock === 0 ? "stock-out" : p.stock < 5 ? "stock-low" : "stock-ok";
    const stockText = p.stock === 0 ? "Agotado" : p.stock < 5 ? "Stock bajo" : "Disponible";
    return `<tr>
      <td><div class="product-cell"><span class="product-thumb">◇</span><span>${escapeHtml(p.name)}</span></div></td>
      <td><span class="category-tag">${escapeHtml(categoryNames[p.category] || p.category)}</span></td>
      <td>${money(p.price)}</td><td>${p.stock}</td>
      <td><span class="stock-tag ${stockClass}">${stockText}</span></td>
      <td><div class="row-actions"><button class="icon-btn" title="Editar" data-edit="${p.id}">✎</button><button class="icon-btn" title="Eliminar" data-delete="${p.id}">×</button></div></td>
    </tr>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[ch]));
}

function openModal(product = null) {
  $("productForm").reset();
  $("formError").textContent = "";
  $("productId").value = product?.id || "";
  $("modalTitle").textContent = product ? "Editar producto" : "Nuevo producto";
  $("saveBtn").textContent = product ? "Guardar cambios" : "Guardar producto";
  if (product) {
    $("productName").value = product.name;
    $("productPrice").value = product.price;
    $("productStock").value = product.stock;
    $("productCategory").value = product.category;
  }
  $("modalBackdrop").classList.add("show");
}
function closeModal() { $("modalBackdrop").classList.remove("show"); }
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2400);
}

$("newProductBtn").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("refreshBtn").addEventListener("click", loadProducts);
$("searchInput").addEventListener("input", renderProducts);

$("productsBody").addEventListener("click", async (event) => {
  const editId = event.target.closest("[data-edit]")?.dataset.edit;
  const deleteId = event.target.closest("[data-delete]")?.dataset.delete;
  if (editId) openModal(products.find(p => String(p.id) === editId));
  if (deleteId && confirm("¿Deseas eliminar este producto?")) {
    try {
      await request(`${API_URL}${deleteId}/`, { method: "DELETE" });
      toast("Producto eliminado");
      loadProducts();
    } catch (error) { toast(error.message); }
  }
});

$("productForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = $("productId").value;
  const payload = {
    name: $("productName").value.trim(),
    price: $("productPrice").value,
    stock: Number($("productStock").value),
    category: $("productCategory").value
  };
  try {
    await request(id ? `${API_URL}${id}/` : API_URL, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    closeModal();
    toast(id ? "Producto actualizado" : "Producto registrado");
    loadProducts();
  } catch (error) {
    $("formError").textContent = error.message;
  }
});

loadProducts();
