"""Reecrit l'editeur de catalogue de AdminManagementPages.tsx (forme produits)."""
import io
import re
import sys

PATH = r"C:\Users\Tresor\Documents\hallam\frontend\src\features\admin\pages\AdminManagementPages.tsx"

BLOCKS = [
    # ── enregistrement produit derive d'une opportunite ────────────────────
    ("""function carRecordFromTrade(car: TradeOpportunity | null): AdminProductRecord {
  const title = car?.demand?.title || '';
  const cleaned = title.replace(/^\\d+\\.\\s*/, '').replace(/\\s+Lot\\s+\\d+$/i, '').trim();
  const parts = cleaned.split(/\\s+/);
  const year = Number(parts[0]) || new Date().getFullYear();
  const make = parts[1] || '';
  const model = parts.slice(2, 4).join(' ') || '';
  const trim = parts.slice(4).join(' ');
  const rawId = car?.id?.replace(/^admin-/, '').replace(/-lot-\\d+.*$/, '') || '';
  const rawDealership = String(car?.demand?.companyRefs?.businessReg || '').trim();
  const dealership = rawDealership && !/official|verified|source/i.test(rawDealership)
    ? rawDealership
    : 'Non défini';
  return {
    id: rawId,
    year,
    make,
    model,
    trim,
    category: car?.demand?.category || 'Luxury Car',
    country: car?.demand?.country || '',
    basePrice: Number(car?.supplyOffers?.[0]?.pricePerLot || car?.demand?.pricePerLot || 0),
    vipRequired: Number(car?.demand?.vipRequired || 0),
    image: car?.demand?.image || '/images/login-showroom.jpg',
    sourceUrl: car?.demand?.sourceUrl || car?.demand?.companyRefs?.website || '',
    sourceLabel: car?.supplyOffers?.[0]?.supplierName || car?.demand?.companyRefs?.businessReg || 'Verified source',
    dealership,
  };
}""",
     """function productRecordFromTrade(product: TradeOpportunity | null): AdminProductRecord {
  const title = product?.demand?.title || '';
  const cleaned = title.replace(/^\\d+\\.\\s*/, '').replace(/\\s+DrivePoint\\s+\\d+$/i, '').trim();
  const rawId = product?.id?.replace(/^admin-/, '').replace(/-dp-\\d+.*$/, '') || '';
  const rawMerchant = String(product?.demand?.companyRefs?.businessReg || '').trim();
  const merchant = rawMerchant && !/official|verified|source/i.test(rawMerchant)
    ? rawMerchant
    : 'Non défini';
  return {
    id: rawId,
    name: cleaned,
    price: Number(product?.supplyOffers?.[0]?.pricePerLot || product?.demand?.pricePerLot || 0),
    category: product?.demand?.category || '',
    description: product?.demand?.description || '',
    vipRequired: Number(product?.demand?.vipRequired || 0),
    image: product?.demand?.image || '/images/login-showroom.jpg',
    sourceUrl: product?.demand?.sourceUrl || product?.demand?.companyRefs?.website || '',
    sourceLabel: product?.supplyOffers?.[0]?.supplierName || product?.demand?.companyRefs?.businessReg || 'Verified source',
    merchant,
  };
}"""),

    # ── etat initial du formulaire ────────────────────────────────────────
    ("""function CarCatalogEditModal({ car, onSave, onClose }: { car: TradeOpportunity | null; onSave: (record: AdminProductRecord) => void; onClose: () => void }) {
  const initial = carRecordFromTrade(car);
  const [form, setForm] = useState<AdminProductRecord>({
    ...initial,
    id: initial.id || '',
    make: initial.make || '',
    model: initial.model || '',
    trim: initial.trim || '',
    country: initial.country || '',
    category: initial.category || 'Luxury Car',
    basePrice: initial.basePrice || 50_000,
    vipRequired: initial.vipRequired || 0,
    image: initial.image || '/images/login-showroom.jpg',
    sourceUrl: initial.sourceUrl || '',
    sourceLabel: initial.sourceLabel || 'Verified source',
    dealership: initial.dealership || 'Non défini',
  });""",
     """function ProductCatalogEditModal({ product, onSave, onClose }: { product: TradeOpportunity | null; onSave: (record: AdminProductRecord) => void; onClose: () => void }) {
  const initial = productRecordFromTrade(product);
  const [form, setForm] = useState<AdminProductRecord>({
    ...initial,
    id: initial.id || '',
    name: initial.name || '',
    category: initial.category || '',
    price: initial.price || 0,
    description: initial.description || '',
    vipRequired: initial.vipRequired || 0,
    image: initial.image || '/images/login-showroom.jpg',
    sourceUrl: initial.sourceUrl || '',
    sourceLabel: initial.sourceLabel || 'Verified source',
  });"""),

    # ── validation ────────────────────────────────────────────────────────
    ("""    if (!form.make.trim() || !form.model.trim()) {
      setError('Make and model are required.');
      return;
    }
    if (!Number(form.basePrice) || Number(form.basePrice) <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    const normalizedRecord = {
      ...form,
      id: form.id || `${form.year}-${form.make}-${form.model}-${Date.now()}`,
      year: Number(form.year) || new Date().getFullYear(),
      basePrice: Number(form.basePrice),
      vipRequired: Math.max(0, Math.min(4, Number(form.vipRequired) || 0)),
    };""",
     """    if (!form.name.trim()) {
      setError('A product name is required.');
      return;
    }
    if (!Number(form.price) || Number(form.price) <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    const normalizedRecord = {
      ...form,
      id: form.id || `${slugifyProductName(form.name)}-${Date.now()}`,
      name: form.name.trim(),
      price: Number(form.price),
      category: String(form.category || '').trim().toUpperCase(),
      description: String(form.description || '').trim(),
      vipRequired: Math.max(0, Math.min(4, Number(form.vipRequired) || 0)),
    };"""),

    # ── en-tetes et champs du formulaire ───────────────────────────────────
    ("""            <h3 className="text-base font-black">{car ? 'Edit Car' : 'Add Car'}</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Saved cars are used by dashboard, assignment tools, and user order distribution.</p>""",
     """            <h3 className="text-base font-black">{product ? 'Edit Product' : 'Add Product'}</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Saved products are used by the dashboard, assignment tools, and user task distribution.</p>"""),

    ("""          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Make *</label><input value={form.make} onChange={e => update({ make: e.target.value })} placeholder="Mercedes-Benz" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Model *</label><input value={form.model} onChange={e => update({ model: e.target.value })} placeholder="G-Class" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Trim</label><input value={form.trim} onChange={e => update({ trim: e.target.value })} placeholder="G 63" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Year *</label><input type="number" value={form.year} onChange={e => update({ year: Number(e.target.value) })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Country *</label><input value={form.country} onChange={e => update({ country: e.target.value })} placeholder="Germany" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Category</label><input value={form.category} onChange={e => update({ category: e.target.value })} placeholder="Luxury SUV" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Dealership</label><input value={form.dealership || ''} onChange={e => update({ dealership: e.target.value || 'Non défini' })} placeholder="Non défini" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Price USD *</label><input type="number" value={form.basePrice} onChange={e => update({ basePrice: Number(e.target.value) })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>""",
     """          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Product name *</label><input value={form.name} onChange={e => update({ name: e.target.value })} placeholder="A. Lange &amp; Sohne Grand Complication" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Category</label><select value={form.category} onChange={e => update({ category: e.target.value })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs"><option value="">Uncategorised</option>{PRODUCT_CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}</select></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Price USD *</label><input type="number" value={form.price} onChange={e => update({ price: Number(e.target.value) })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Description</label><textarea value={form.description} onChange={e => update({ description: e.target.value })} rows={2} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>"""),

    ("""            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">Car image *</label>""",
     """            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">Product image *</label>"""),

    ("""                <img src={form.image || '/images/login-showroom.jpg'} alt="Car preview" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/login-showroom.jpg'; }} />""",
     """                <img src={form.image || '/images/login-showroom.jpg'} alt="Product preview" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/login-showroom.jpg'; }} />"""),

    ("""                <p className="text-[10px] text-[var(--text-muted)]">Upload the car photo here. The system stores it with this catalog entry; no image path is required.</p>""",
     """                <p className="text-[10px] text-[var(--text-muted)]">Upload the product photo here. The system stores it with this catalog entry; no image path is required.</p>"""),

    ("""          <button onClick={submit} className="flex-1 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-xs font-black text-black hover:opacity-90">Save Car</button>""",
     """          <button onClick={submit} className="flex-1 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-xs font-black text-black hover:opacity-90">Save Product</button>"""),
]

# ── libelles et identifiants ────────────────────────────────────────────────
PAIRS = [
    ("category: 'Car',", "category: '',"),
    ("category: candidate.category || 'Car',", "category: candidate.category || '',"),
    ("'Unable to load assigned vehicle campaigns'", "'Unable to load assigned product data tasks'"),
    ("'Car title is required.'", "'A product name is required.'"),
    ("'Car order price must be greater than zero.'", "'The data task price must be greater than zero.'"),
    ("'Car order assignment failed.'", "'Product data task assignment failed.'"),
    ("'Cancel this assigned vehicle campaign?'", "'Cancel this assigned product data task?'"),
    ("{ id: 'vehicle', label: 'ðŸš˜ Orders' },", "{ id: 'vehicle', label: 'Data Task Orders' },"),
    ("placeholder=\"Search vehicles from Campaign Catalog...\"", "placeholder=\"Search products from the Task Catalog...\""),
    ("No catalog car matches this filter.", "No catalog product matches this filter."),
    ("<label className=\"text-[10px] text-[var(--text-muted)] mb-1 block\">Car title *</label>",
     "<label className=\"text-[10px] text-[var(--text-muted)] mb-1 block\">Product name *</label>"),
    ("<label className=\"text-[10px] text-[var(--text-muted)] mb-1 block\">Car ID</label>",
     "<label className=\"text-[10px] text-[var(--text-muted)] mb-1 block\">Product ID</label>"),
    ("No assigned vehicle campaigns yet.", "No assigned product data tasks yet."),
    ("'Remove this car from the active promoter catalog? Existing completed records remain unchanged.'",
     "'Remove this product from the active partner catalog? Existing completed records remain unchanged.'"),
    ("Manage the live car catalog used by user order sequences and dashboard inventory.",
     "Manage the live product catalog used by user task sequences and dashboard inventory."),
    ("<Plus size={13} className=\"mr-1 inline\" /> Add Car", "<Plus size={13} className=\"mr-1 inline\" /> Add Product"),
    ("placeholder=\"Search catalog by car, category, country, or source...\"",
     "placeholder=\"Search catalog by product, category, country, or source...\""),
    ("Current model: ordered car sequences", "Current model: ordered product sequences"),
    ("<h3 className=\"text-sm font-bold\">Live Car Catalog</h3>", "<h3 className=\"text-sm font-bold\">Live Product Catalog</h3>"),
    ("Visible dealer inventory pool used by My Promoter Reviews and assignment tools.",
     "Visible merchant inventory pool used by My Data Tasks and assignment tools."),
]

TOKENS = [
    (r"\bCarCatalogEditModal\b", "ProductCatalogEditModal"),
    (r"\bcarRecordFromTrade\b", "productRecordFromTrade"),
    (r"\bhandleDeleteCar\b", "handleDeleteProduct"),
    (r"\bhandleSaveCar\b", "handleSaveProduct"),
    (r"\btoggleDashboardCar\b", "toggleDashboardProduct"),
    (r"\bsetEditingCar\b", "setEditingProduct"),
    (r"\beditingCar\b", "editingProduct"),
    (r"\bcatalogCars\b", "catalogProducts"),
    (r"\bfilteredCars\b", "filteredProducts"),
    (r"\bvehicleCatalog\b", "productCatalog"),
    (r"\bhiddenVehicleIds\b", "hiddenProductIds"),
    (r"\bdashboardVehicleIds\b", "dashboardProductIds"),
    (r"\bsetDashboardVehicleIds\b", "setDashboardProductIds"),
    (r"\bpersistVehicleSettings\b", "persistProductSettings"),
    (r"\bselectVehicleCandidate\b", "selectProductCandidate"),
    (r"\bassignVehicleOrder\b", "assignProductOrder"),
    (r"\bcancelAssignedVehicleOrder\b", "cancelAssignedProductOrder"),
    (r"\bgetUserAssignedVehicleOrders\b", "getUserAssignedProductOrders"),
    (r"\bhandleAssignVehicleOrder\b", "handleAssignProductOrder"),
    (r"\bpreviewUserVehicleOrders\b", "previewUserProductOrders"),
    (r"activeTab !== 'vehicle'", "activeTab !== 'product'"),
    (r"activeTab === 'vehicle'", "activeTab === 'product'"),
    (r"'info' \| 'finance' \| 'team' \| 'vehicle' \| 'notify'", "'info' | 'finance' | 'team' | 'product' | 'notify'"),
    (r"\{ id: 'vehicle', label:", "{ id: 'product', label:"),
    (r"\bcar\b", "product"),
]


def main() -> int:
    with io.open(PATH, "rb") as fh:
        raw = fh.read()
    newline = "\r\n" if b"\r\n" in raw else "\n"
    text = raw.decode("utf-8")

    for old, new in BLOCKS:
        if old not in text:
            print("ERREUR: bloc introuvable -> " + old.split("\n")[0][:100])
            return 1
        text = text.replace(old, new, 1)

    misses = []
    for old, new in PAIRS:
        if old not in text:
            misses.append(old[:90])
            continue
        text = text.replace(old, new)

    for pattern, replacement in TOKENS:
        text = re.sub(pattern, replacement, text)

    # Corrections de coherence apres le renommage generique.
    text = text.replace("products.demand", "product.demand")
    text = text.replace("products.id", "product.id")
    text = text.replace("slugifyProductName", "slugifyProductName")

    with io.open(PATH, "w", encoding="utf-8", newline="") as fh:
        fh.write(text.replace("\n", newline) if newline == "\r\n" else text)

    if misses:
        print("%d libelle(s) introuvable(s) :" % len(misses))
        for miss in misses:
            print("   " + miss)
    print("OK AdminManagementPages.tsx : %d bloc(s), %d libelle(s), %d jeton(s)" % (len(BLOCKS), len(PAIRS), len(TOKENS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
