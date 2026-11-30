# Hallam Agency & Platform - Architecture & Guide de Déploiement

Ce projet reproduit fidèlement le site vitrine **Hallam Creative Agency** avec intégration des boutons de connexion/inscription, intègre l'ensemble des données extraites de l'ancienne plateforme `hallam-agency.com`, et fournit la nouvelle plateforme (Backend NestJS + Frontend React) inspirée de l'architecture MarketFlow (gestion des utilisateurs, wallet/transactions, KYC, commandes de produits Hallam, VIP, support, sécurité et notifications).

---

## 📁 Structure du Projet (`c:\Users\Tresor\Documents\hallam`)

```
hallam/
├── showcase/                      # Reproduction exacte du site vitrine Hallam
│   ├── index.html                 # Page vitrine avec boutons "Log In" et "Sign Up"
│   └── assets/                    # CSS complets (app.css, blocks), JS et styles
│
├── backend/                       # Backend NestJS (Architecture MarketFlow adaptée Hallam)
│   ├── src/
│   │   ├── admin/                 # Administration complète (gestion users, modal edit, ban, solde, VIP)
│   │   ├── auth/                  # Authentification JWT, register avec parrainage, 2FA
│   │   ├── users/                 # Profils, solde, frozen balance, score de crédit
│   │   ├── wallet/                # Dépôts (reçus), retraits (TRC20/ERC20), approbation/rejet
│   │   ├── kyc/                   # Documents d'identité, vérification et statuts
│   │   ├── trades/                # Système d'ordres / tâches quotidiennes sur les produits Hallam
│   │   ├── notifications/         # Moteur de notifications in-app et temps réel
│   │   ├── support/               # Contacts support (WhatsApp, Telegram, tickets)
│   │   └── config/                # Configuration base de données Supabase / PostgreSQL
│   ├── render.yaml                # Configuration de déploiement automatique sur Render
│   └── package.json
│
├── frontend/                      # Application Web / Dashboard (React + Vite + Tailwind + Radix UI)
│   ├── src/
│   │   ├── features/
│   │   │   ├── admin/             # Panneau Admin (Table utilisateurs, modal édition riche, approbations)
│   │   │   ├── dashboard/         # Dashboard utilisateur
│   │   │   ├── trades/            # Module d'attribution et exécution des commandes (725 produits Hallam)
│   │   │   ├── wallet/            # Gestion portefeuille (dépôt USDT, retrait, historique)
│   │   │   ├── kyc/               # Formulaire de soumission KYC
│   │   │   └── support/           # Support client (WhatsApp / Telegram)
│   │   └── data/
│   │       ├── product-catalog.ts # Catalogue des 725 produits Hallam importés
│   │       └── store.ts           # Magasin d'état centralisé
│   ├── vercel.json                # Configuration de déploiement sur Vercel
│   └── package.json
│
├── scraped_data/                  # Données brutes extraites de hallam-agency.com
│   ├── products.json              # 725 produits avec photos, prix et descriptions
│   ├── users.json                 # 124 utilisateurs avec soldes, frozen balance et VIP
│   ├── vip_levels.json            # 4 niveaux VIP (Bronze, Silver, Gold, Diamond)
│   ├── deposits.json              # 39 historiques de dépôts et reçus
│   ├── withdrawals.json           # 19 historiques de retraits et adresses
│   ├── user_withdrawal_details.json # 90 portefeuilles crypto USDT liés aux utilisateurs
│   └── platform_settings.json     # Heures de grab (10h-23h UTC-5), contacts WhatsApp/Telegram
│
├── hallam-supabase-schema.sql     # Schéma PostgreSQL / Supabase complet (Tables, RLS, Triggers)
├── hallam-seed-data.sql           # Script SQL d'importation de toutes les données (220 Ko)
└── render.yaml                    # Manifeste Render pour déploiement cloud
```

---

## 1. Site Vitrine Reproduit (`/showcase`)

- **URL source reproduite** : `https://hallam.agency/creative-agency/`
- **Fichier principal** : `showcase/index.html`
- **Ajouts intégrés** :
  - Boutons d'action **Log In** (`/login`) et **Sign Up** (`/register`) dans la barre de navigation supérieure (`top-bar__auth-buttons`).
  - Intégration également dans le menu mobile (`mobile-auth-buttons`).
  - Styles personnalisés conservant la charte graphique Hallam (dégradé cyan électrique, typographie soignée).

---

## 2. Données Extraites de `hallam-agency.com`

Toutes les données ont été extraites avec succès et structurées :
- **725 Produits** : Mobilier IKEA, horlogerie de luxe (A. Lange & Söhne, etc.), électroménager, avec leurs images d'origine `https://hallam-agency.com/static/products/...`.
- **124 Utilisateurs** : Identifiants, emails, soldes réels (jusqu'à 166 000 USD), soldes gelés, niveau VIP et statuts.
- **4 Niveaux VIP** :
  - **Bronze** : Dépôt min $100 | Commission 0.5% | Ref 0.25% | 3 séries/jour (40 tâches/série) | 2 retraits/jour
  - **Silver** : Dépôt min $500 | Commission 1.5% | Ref 0.50% | 2 séries/jour (40 tâches/série) | 3 retraits/jour
  - **Gold** : Dépôt min $1,800 | Commission 2.0% | Ref 2.00%
  - **Diamond** : Dépôt min $5,000 | Commission 2.5% | Ref 0.20%
- **Paramètres de la plateforme** :
  - **Grab Time** : Heures d'ouverture de 10:00 à 23:00 (Fuseau UTC-5)
  - **Support WhatsApp** : `https://wa.me/+16462515854`
  - **Support Telegram** : `https://t.me/Ethel03111`
  - **Admin** : `admin@hallam-agency.com`

---

## 3. Déploiement sur Supabase (Base de données)

1. Connectez-vous à votre projet **Supabase**.
2. Allez dans **SQL Editor**.
3. Exécutez le script [hallam-supabase-schema.sql](file:///c:/Users/Tresor/Documents/hallam/hallam-supabase-schema.sql) pour créer toutes les tables, extensions, politiques de sécurité (RLS) et clés étrangères.
4. Exécutez le script [hallam-seed-data.sql](file:///c:/Users/Tresor/Documents/hallam/hallam-seed-data.sql) pour insérer automatiquement :
   - Les 4 niveaux VIP
   - Le compte administrateur initial
   - Les 124 utilisateurs
   - Les 725 produits Hallam
   - Les 90 portefeuilles crypto de retrait

---

## 4. Déploiement du Backend sur Render

1. Connectez votre dépôt Git à **Render**.
2. Créez un **Web Service** ou utilisez le fichier `render.yaml`.
3. Définissez les variables d'environnement suivantes :
   - `DATABASE_URL` : Votre chaîne de connexion PostgreSQL Supabase (Transaction Pooler ou Direct).
   - `DIRECT_URL` : Votre URL de session directe Supabase.
   - `SUPABASE_URL` : URL de votre projet Supabase (`https://xyz.supabase.co`).
   - `SUPABASE_ANON_KEY` : Clé publique anonyme.
   - `SUPABASE_SERVICE_ROLE_KEY` : Clé de service Supabase.
   - `JWT_SECRET` : Clé secrète pour signer les tokens de session.
   - `ADMIN_EMAIL` : `admin@hallam-agency.com`.
   - `ADMIN_PASSWORD` : Mot de passe sécurisé pour l'accès administrateur.
   - `FRONTEND_URL` : URL de votre frontend sur Vercel.

---

## 5. Déploiement du Frontend sur Vercel

1. Importez le dossier `frontend` dans votre tableau de bord **Vercel**.
2. Configurez les variables d'environnement dans Vercel :
   - `VITE_API_URL` : L'URL de votre backend déployé sur Render (ex: `https://hallam-platform-api.onrender.com`).
   - `VITE_SUPABASE_URL` : Votre URL Supabase.
   - `VITE_SUPABASE_ANON_KEY` : Votre clé Anon Supabase.
3. Le fichier `vercel.json` gère automatiquement les réécritures d'URL (SPA routing) et les en-têtes de sécurité.
