# CONTRAT DE MIGRATION — MarketFlow → Hallam Station

Ce document est la source de verite unique pour les chantiers paralleles.
Les fichiers sontproprietes exclusives : **deux agents ne modifient jamais le meme fichier**.

---

## 1. MODELE METIER CIBLE

Source fonctionnelle : `https://hallam-agency.com/admin/dashboard/` (miroir local :
`C:\Users\Tresor\Documents\halam agency\mirror\admin\dashboard\`).

Constats de l'admin de reference (autorite) :
- **Aucun modele vehicule.** Les mots "car"/"vehicle" n'apparaissent QUE comme noms de produits
  e-commerce dans `assignnewproduct.php` / `assignmergeproduct.php`. Aucun champ, aucune regle metier
  vehicule.
- **Produit** (`products.php`) : `Product Image | Product Name | Product Price | Product Category | Product Desc`.
  Categories du formulaire : `SHOES, APPAREL, ELECTRONICS, ACCESSORIES, JEWELRIES, WATCHES, FURNITURES`.
- **Pas de "lot" dans le produit.** La quantite est portee par l'AFFECTATION :
  `assignnewproduct.php` colonne **Drive Point**, champ `<input type="number" name="DrivePoint">`.
  => **le lot Hallam s'appelle `DrivePoint`**.
- **VIP** (`memberships.php`, table `VIP Table`) : 4 niveaux **Bronze / Silver / Gold / Diamond**.

  | VIP Level | Minimum deposit Required | % Commission Per Data | % Ref Commission Per Data | Set Of Data Per Day | Data Limit Per Set | Daily Withdrawal Limit | Withdrawal Fees |
  |---|---|---|---|---|---|---|---|
  | Bronze | 100 | 0.5% | 0.25% | 3 | 40 | 2 | 0 |
  | Silver | 500 | 1.5% | 0.50% | 2 | 40 | 3 | 0 |
  | Gold | 1800 | 2% | 2.00% | 2 | 45 | 2 | 0 |
  | Diamond | 5000 | 2.50% | 0.20% | 3 | 60 | 2 | 0 |

  Plafonds de retrait (`content-editor.php`) : `VIP 1: 2 000 USDC` · `VIP 2: 10 000` · `VIP 3: 50 000` · `VIP 4: 500 000`.
- **Terminologie metier exacte** : `Drive Point`, `drive product data`, `Normal product data commission`,
  `Merged product data commission`, `Set Of Data Per Day`, `Data Limit Per Set`,
  `Standard Tasks`, `Combination Tasks`, `Start Optimizing Tasks`, `Certificate of Ownership`,
  `Base Salary Structure`, `Grab Time`, `Content Editor`.
- **Produits de la plateforme** : les **725 produits deja presents** dans
  `frontend/src/data/product-catalog.ts` (fichier `Hallam Agency 725 Scraped Products Catalog`),
  images servies par `https://hallam-agency.com/static/products/<hash>.jpg`.
  Ce sont les produits de l'admin de reference. **Ne pas en inventer d'autres.**

## 2. PALETTE (appliquee, terminee sur le front React)

Source : `https://hallam.agency/creative-agency/` -> `showcase-assets/css/app.css`.
Les 19 seules couleurs autorisees :

```
blanc  #ffffff #f7f7f7 #f1f1f1 #e6e6e6
noir   #231e22 #272125
gris   #a7a5a7 #878385 #7b787a #666666
bleu   #0066ff #0058db #0047b3 #10346f
cyan   #06daf6
mint   #00f5be
rose   #ff4ba3
rouge  #ff4c56
violet #9130ff
or     #ffd700
```

Tokens JS (dans `frontend/src/index.css`, deja en place) :
`--accent-primary` (#0066ff) · `--accent-primary-light` (#06daf6) · `--accent-primary-dark` (#0058db) ·
`--accent-primary-deep` (#0047b3) · `--accent-navy` (#10346f) · `--accent-cyan` (#06daf6) ·
`--accent-mint` (#00f5be) · `--accent-pink` (#ff4ba3) · `--accent-red` (#ff4c56) ·
`--accent-violet` (#9130ff) · `--hallam-gold` (#ffd700) · `--hallam-gold-soft` (#c9a227) ·
`--bg-void/base/secondary/surface/card/card-hover/input/input-focus/primary` ·
`--text-primary/secondary/muted/disabled/inverse` · `--border-accent` · `--shadow-accent` ·
`--success` `--error` `--warning` `--info` (et variantes `-dim`/`-border`).

Classes renommees (deja appliquees) :
`gold-text-gradient`->`accent-text-gradient` · `text-gold`->`text-accent-primary` ·
`text-gold-light`->`text-accent-light` · `bg-gold`->`bg-accent-primary` ·
`border-gold`->`border-accent-primary` · `badge--gold`->`badge--accent` ·
`glass-card--gold`->`glass-card--accent` · `gold-gradient`->`accent-gradient`.

**Regle pour tout nouveau code : n'ecrire QUE des couleurs de cette liste, ou utiliser un token CSS
existant. Aucun hexadecimalMarketFlow (violets #8b3fc7 #a85de0 #c896f0 #c084fc #9333ea #7557ff,
fonds #09060e #0f0917 #160d22 #1b1029 #211331 #27183a #302047) ne doit subsister.**

## 3. CHANTIER A — FRONT REACT : module catalogue produits

Proprietaire unique des fichiers :
`frontend/src/data/*.ts` et `frontend/src/data/*.tsx` (tous), SAUF `product-catalog.ts`
(consulte, mais modifiable uniquement pour le typage).

### Objectif
Remplacer le module `vehicle-catalog.ts` (1128 lignes, modele voitures) par un module
**produits Hallam** expose sous des noms neutres, et supprimer le modele vehicule.

### Nouveaux fichiers
- `frontend/src/data/product-catalog.ts` : conserver les 725 produits, mais **corriger le typage**.
  Constat : l'interface declare `id: number; externalId: number; price: number; imageUrl: string; vipRequired: number`
  alors que les donnees sont `"id": "845"` (chaine), `"price": "804000"` (chaine), `"image_url"` (pas `imageUrl`),
  et il n'existe ni `externalId` ni `vipRequired`. **Corriger l'interface pour coller au reel**
  (id: string, price: string, imageUrl: string via `image_url`, vipRequired: number derive de la categorie)
  et faire en sorte que `getProductById` / `getRandomProduct` fonctionnent avec le reel.
  Ne change AUCUNE donnee produit (725 entrees, ids, noms, prix, images).
- `frontend/src/data/product-lot-program.ts` : remplace `vehicle-program.ts`.
  Contient les regles VIP **Bronze / Silver / Gold / Diamond** avec les seuils et taux de l'admin
  de reference (tableau §1). Seuil minimal de solde : 50 (comme l'existant) pour le niveau de base.
  Les niveaux existants sont 0..4 ; l'admin de reference en a 4 (Bronze..Diamond).
  **Conserver 5 niveaux indexes 0..4** (0 = niveau de base "Starter"/entree, 1=Bronze, 2=Silver, 3=Gold, 4=Diamond)
  pour ne casser ni `vip-badge--N` (CSS), ni `vipRequired`, ni les donnees en base.
  Couleurs de niveau : Bronze #c9a227 · Silver #a7a5a7 · Gold #ffd700 · Diamond #06daf6 · base #878385.
- `frontend/src/data/product-lot-catalog.ts` : remplace `vehicle-catalog.ts`.
  API publique **equivalente** (memes noms de fonction, pour limiter la casse) :
  `getVehicleCatalog` -> `getProductCatalog` · `getVehicleOrdersForVip` -> `getProductOrdersForVip` ·
  `getVehicleOrderSequence` -> `getProductOrderSequence` · `getVehicleSequenceVersion` -> `getProductSequenceVersion` ·
  `bumpVehicleSequenceVersion` -> `bumpProductSequenceVersion` · `getAdminVehicleRecords` -> `getAdminProductRecords` ·
  `saveAdminVehicleRecord` -> `saveAdminProductRecord` · `deleteAdminVehicleRecord` -> `deleteAdminProductRecord` ·
  `getHiddenVehicleIds` -> `getHiddenProductIds` · `hideVehicleRecord` -> `hideProductRecord` ·
  `getDashboardVehicleIds` -> `getDashboardProductIds` · `saveDashboardVehicleIds` -> `saveDashboardProductIds` ·
  `getTodayDueDate` (identique) · `getVehicleCatalogIssue` -> `getProductCatalogIssue`.
  `AdminVehicleRecord` -> `AdminProductRecord` : `{ id, name, price, category, description, image, vipRequired, sourceUrl, sourceLabel }`.
  Chaque produit genere une opportunite `TradeOpportunity` (meme forme que l'existant) ;
  `quantityNeeded/quantityFilled/quantityRemaining/totalLots` = **DrivePoints** ;
  `lotSize/minLots/maxLots` = 1 ; `pricePerLot` = prix du lot.
  Le stockage localStorage passe de `mf_admin_vehicle_catalog` a `mf_admin_product_catalog`,
  `mf_dashboard_vehicle_ids` -> `mf_dashboard_product_ids`, `mf_hidden_vehicle_ids` -> `mf_hidden_product_ids`,
  `mf_vehicle_sequence_versions` -> `mf_product_sequence_versions`.
  **Conserver** `hashString`, `deterministicShuffle`, `buildAffordableSequenceLotPrices`,
  `cloneVehicleForSequence` (-> `cloneProductForSequence`), `getUniqueModelPool` (-> `getUniqueProductPool`)
  a l'identique (meme algorithme, memes prix derives du solde).
  Regles de filtrage produits : exclure ce qui n'a pas de nom ou pas d'image.
  `vipRequired` d'un produit : derive de sa categorie (0 pour FURNITURES/APPAREL/SHOES/ACCESSORIES,
  1 pour ELECTRONICS/JEWELRIES, 2 pour WATCHES) — choix du chantier, documenter dans le rapport.

### Suppressions
- `frontend/src/data/vehicle-catalog.ts` (et `vehicle-catalog.test.ts`)
- `frontend/src/data/vehicle-program.ts` (et `vehicle-program.test.ts`)
- `frontend/src/data/verified-vehicle-expansion.generated.ts` (237 Ko, 799 lignes)

### Fichiers consommateurs a mettre a jour (appartiennent au chantier A)
`frontend/src/App.tsx` · `frontend/src/data/store.ts` ·
`frontend/src/features/trades/pages/TradesPage.tsx` ·
`frontend/src/features/dashboard/pages/DashboardPage.tsx` ·
`frontend/src/features/auth/pages/AuthPages.tsx` ·
`frontend/src/features/admin/pages/AdminManagementPages.tsx` ·
`frontend/src/features/admin/pages/AdminReferralsPage.tsx` ·
`frontend/src/features/admin/pages/AdminSettingsPages.tsx` ·
`frontend/src/features/content/pages/ContentPages.tsx` ·
`frontend/src/hooks/useTranslation.ts` (i18n : reecrire les libelles vehicule/promoter/dealer)
`frontend/src/features/legal/services/legal-content.ts` ·
`frontend/src/features/careers/site-content.tsx` · `frontend/src/features/training/training-copy.ts` ·
`frontend/src/features/records/pages/RecordsPage.tsx`

### Regles de redaction i18n
Remplacer le vocabulaire vehicule par le vocabulaire de l'admin de reference :
- "vehicle" / "car" -> "product" / "data"
- "campaign" (au sens de promotion vehicule) -> "data task" / "product task"
- "promoter" -> "partner" (ou "member")
- "dealership" / "dealer" -> "merchant"
- "visibility" -> "data optimization" / "task"
- "campaign center" -> "Task Center"
- "vehicle campaign" -> "data task"
- "dealer rating" -> "merchant rating"
- "curated cars" -> "selected products"
Ne JAMAIS toucher aux cles i18n (les noms de gauche) : seul le texte de droite change.
Ne JAMAIS toucher aux identifiants techniques (`mf_`, evenements `marketflow:`, code `MARKETFLOW`).

## 4. CHANTIER B — BACKEND NestJS

Proprietaire unique : `backend/src/**` (tous les fichiers).

### Objectif
Supprimer le modele vehicule du backend, aligner le programme VIP sur Bronze/Silver/Gold/Diamond,
et renommer le vocabulaire.

### Fichiers
- `backend/src/database/seeds/vehicles.seed.ts` (2,2 Mo, 80 044 lignes) -> **SUPPRIMER**.
  Le remplacer par `backend/src/database/seeds/products.seed.ts` generant les produits Hallam
  depuis les memes categories (`SHOES, APPAREL, ELECTRONICS, ACCESSORIES, JEWELRIES, WATCHES, FURNITURES`),
  sans copie de masse du scrap : seed court et parametrable.
- `backend/src/common/vehicle-program.ts` (+ `.spec.ts`) -> renommer en
  `backend/src/common/product-program.ts` : regles VIP Bronze/Silver/Gold/Diamond (§1),
  seuils 100/500/1800/5000, commissions 0,5% / 1,5% / 2% / 2,5%, ref 0,25% / 0,5% / 2% / 0,2%,
  Set Of Data Per Day 3/2/2/3, Data Limit Per Set 40/40/45/60, Daily Withdrawal Limit 2/3/2/2.
  Garder 5 niveaux 0..4 : 0 = base "Starter" (seuil 50), 1=Bronze, 2=Silver, 3=Gold, 4=Diamond.
  Renommer les exports : `VEHICLE_VIP_RULES` -> `PRODUCT_VIP_RULES`,
  `VehicleVipRule` -> `ProductVipRule`, `calculateVehicleOrderProfit` -> `calculateProductOrderProfit`,
  `getVehicleVipRule` -> `getProductVipRule`, `getVehicleVipRuleFromProgram` -> `getProductVipRuleFromProgram`.
  Le reste de l'API publique du module (`normalizeVipProgram`, `getMinimumBalanceForVip`,
  `normalizeProfitPolicy`, `DEFAULT_PROFIT_POLICY`, types `ProfitMode`/`ProfitPolicy`/`VipProfitSetting`) reste.
- `backend/src/common/campaign-calculation.ts` (+ `.spec.ts`) : adapter aux nouveaux imports, renommer
  le vocabulaire "campaign" vehicule en "data task" dans les libelles et commentaires.
- `backend/src/admin/admin.service.ts`, `backend/src/trades/trades.service.ts`,
  `backend/src/daily-score/daily-score.service.ts`, `backend/src/users/users.service.ts`,
  `backend/src/entities/assigned-vehicle-order.entity.ts` : renommer l'entite
  `assigned-vehicle-order` -> `assigned-product-order` (table `assigned_product_orders`),
  adapter les imports et libelles.
- `backend/src/email/email.service.ts`, `backend/src/notifications/notifications.service.ts`,
  `backend/src/forms/forms.service.ts`, `backend/src/forms/careers.defaults.ts` : reecrire les libelles
  et subjects qui mentionnent vehicule/promoter/dealer.
- `backend/src/entities/*.entity.ts` : renommer les colonnes/entites vehicule en produit
  (`assigned_vehicle_order` -> `assigned_product_order`, etc.). **Ne pas toucher** aux tables
  `profiles`, `products`, `vip_tiers`, `transactions`, `user_withdrawal_accounts`, `support_tickets`,
  `notifications` : elles correspondent au schema Supabase deja deploye.

### Contraintes
- **Aucun secret, aucune cle, aucun mot de passe** dans le code ou le rapport.
- Ne pas modifier la configuration CORS ni les URLs d'API sauf necessaire.
- Les tests (`*.spec.ts`) doivent etre adaptes et passer.

## 5. VERIFICATION OBLIGATOIRE (chaque chantier)

1. `npm --prefix frontend run typecheck` -> code de sortie 0 (chantier A)
   `npm --prefix backend run build` ou `tsc --noEmit` -> 0 (chantier B)
2. `npm --prefix frontend run test` -> les tests passent (chantier A)
3. `npm --prefix frontend run build` -> succes (chantier A)
4. Scan : **zero** hexadecimal hors palette Hallam (§2) dans les fichiers du chantier
   (les hex 8 chiffres dont la base 6 chiffres est dans la palette sont tolérés).
5. Scan : **zero** occurrence de `vehicle`, `car`, `promoter`, `dealership` (insensible a la casse)
   dans les libelles utilisateur du chantier — sauf s'il s'agit d'un **nom de produit e-commerce**
   (ex: "car radio replacement") ou d'un **identifiant technique** deja present avant le chantier
   (cles localStorage `mf_*`, evenements `marketflow:`, code `MARKETFLOW`, noms de tables SQL
   deja en base). Lister explicitement chaque occurrence conservee et sa raison.

## 6. RAPPORT (chaque chantier, en francais, max 40 lignes)

- fichiers crees / supprimes / modifies
- correspondance des renommages (ancien -> nouveau)
- sorties exactes des commandes de verification avec code de sortie
- occurrences conservees volontairement, avec la raison
- ecarts ou risques restants
