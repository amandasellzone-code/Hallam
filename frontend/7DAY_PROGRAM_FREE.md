# MARKETFLOW - Programme 100% GRATUIT
## Zero paiement jusqu'au deploiement final

---

## STACK GRATUITE COMPLETE

| Service | Plateforme Gratuite | Limite gratuite | Pourquoi |
|---------|-------------------|-----------------|----------|
| **Frontend** | Vercel | Illimite | Deja en place |
| **Backend** | Render.com | 720h/mois | API Node.js |
| **Base de donnees** | Supabase | 500MB | PostgreSQL |
| **Stockage fichiers** | Supabase Storage | 1GB | Uploads KYC/photos |
| **Email** | Resend | 100/jour | Notifications |
| **Domaine** | Render sous-domaine | Gratuit | Tests |
| **Blockchain** | TronGrid Free | 10 QPS | Transactions TRON |
| **Wallet** | TronLink | Gratuit | USDT TRC20 |

**TOTAL MENSUEL : $0**

---

## JOUR 1 - CREER LES COMPTES GRATUITS (Aucune carte requise)

### 1.1 - Supabase (Base de donnees PostgreSQL + Stockage)

**Site :** https://supabase.com

| Etape | Action |
|-------|--------|
| 1 | Allez sur supabase.com |
| 2 | Cliquez "Start your project" (Sign up with GitHub - gratuit) |
| 3 | Creez une nouvelle organisation : `marketflow` |
| 4 | Cliquez "New Project" |
| 5 | Nom du projet : `marketflow-db` |
| 6 | Database Password : creez un mot de passe fort (sauvegardez-le!) |
| 7 | Region : `US East (N. Virginia)` |
| 8 | Cliquez "Create new project" |
| 9 | Attendez 2-3 minutes que le projet soit pret |
| 10 | Dans le menu gauche, cliquez sur **Project Settings** > **API** |
| 11 | Copiez : `Project URL` et `anon public` API key |
| 12 | Dans le menu gauche, cliquez sur **Database** > **Connection string** |
| 13 | Selectionnez **URI** et copiez la chaine de connexion |

**Information a m'envoyer :**
- Project URL : `https://xxxxxxxx.supabase.co`
- anon public API key : `eyJ...`
- Database connection string : `postgresql://postgres:...`

---

### 1.2 - Render.com (Backend API - Gratuit)

**Site :** https://render.com

| Etape | Action |
|-------|--------|
| 1 | Allez sur render.com |
| 2 | Cliquez "Get Started for Free" (Sign up with GitHub) |
| 3 | Verifiez votre email |
| 4 | Vous etes sur le dashboard |

**AUCUNE CARTE DE CREDIT REQUISE.**

---

### 1.3 - Resend (Email - Gratuit)

**Site :** https://resend.com

| Etape | Action |
|-------|--------|
| 1 | Allez sur resend.com |
| 2 | Cliquez "Get Started" (Sign up with GitHub) |
| 3 | Allez dans **API Keys** |
| 4 | Cliquez "Create API Key" |
| 5 | Nom : `marketflow-production` |
| 6 | Permission : `Sending access` |
| 7 | Copiez la cle API |

**Gratuit : 100 emails par jour.**

---

### 1.4 - GitHub (Pour connecter tout)

**Site :** https://github.com

Si vous n'avez pas de compte GitHub, creez-en un gratuitement maintenant. C'est obligatoire pour Supabase et Render.

---

### 1.5 - TronGrid (API Blockchain - Gratuit)

**Site :** https://www.trongrid.io

| Etape | Action |
|-------|--------|
| 1 | Allez sur trongrid.io |
| 2 | Cliquez "Sign In" > connectez avec TronLink wallet |
| 3 | Si vous n'avez pas de TronLink : installez l'extension Chrome "TronLink" d'abord |
| 4 | Creez un wallet (gratuit) |
| 5 | Dans TronGrid Dashboard, cliquez "Create API Key" |
| 6 | Copiez la cle |

---

## JOUR 2 - INSTALLER LES OUTILS GRATUITS

### 2.1 - Applications a telecharger (TOUTES GRATUITES)

| Application | Lien | Pourquoi |
|-------------|------|----------|
| **TronLink Wallet** | Chrome Web Store | Wallet USDT TRC20 |
| **Postman** | https://www.postman.com | Tester les API |
| **VS Code** | https://code.visualstudio.com | Editer le code |
| **Git** | https://git-scm.com | Version control |
| **Node.js 20** | https://nodejs.org | Runtime JavaScript |

### 2.2 - TronLink Wallet (GRATUIT)

**Chrome Extension :** Cherchez "TronLink" dans le Chrome Web Store

| Etape | Action |
|-------|--------|
| 1 | Installez TronLink dans Chrome |
| 2 | Creez un nouveau wallet |
| 3 | Sauvegardez les 12 mots de recuperation sur papier (IMPORTANT!) |
| 4 | Copiez l'adresse (commence par T...) |

**NE M'ENVOYEZ PAS les 12 mots ni la cle privee.** Gardez-les secrets.
Envoyez-moi seulement l'adresse publique.

---

## JOUR 3 - JE CODE LE BACKEND (Tu n'as rien a faire)

Je vais creer le backend sur Render avec Supabase comme base de donnees.

**Tu dois juste m'avoir envoye les infos des Jours 1-2.**

Je vais creer ces fichiers :

```
backend/
  prisma/schema.prisma    <- Schema base de donnees
  src/server.ts           <- Serveur Express
  src/controllers/        <- Logique metier
    authController.ts
    transactionController.ts
    offerController.ts
    adminController.ts
  src/middleware/         <- Securite
    authMiddleware.ts
    adminMiddleware.ts
  src/services/
    cryptoService.ts      <- TronWeb USDT TRC20
  .env                    <- Variables d'environnement
  package.json
```

---

## JOUR 4 - TESTER LES API (Simple)

### 4.1 - Tester l'inscription

Ouvrez votre navigateur et allez a :
```
https://marketflow-api.onrender.com/api/auth/register
```

(ou le nom de domaine que Render vous donne)

### 4.2 - Verifier dans Supabase

| Etape | Action |
|-------|--------|
| 1 | Allez sur supabase.com |
| 2 | Cliquez sur **Table Editor** |
| 3 | Vous voyez les tables : `users`, `transactions`, `offers`... |
| 4 | Verifiez que les donnees s'enregistrent |

---

## JOUR 5 - CONNECTER LE FRONTEND AU BACKEND

Je vais modifier le frontend pour qu'il appelle l'API Render au lieu des donnees factices.

**Changement unique :**
```
Fichier : frontend/.env

Avant : (donnees factices)
Apres : VITE_API_URL=https://marketflow-api.onrender.com/api
```

---

## JOUR 6 - TESTER LES TRANSACTIONS USDT

### 6.1 - Tester un depot (GRATUIT, pas d'argent reel)

**Option 1 : Shasta Testnet (RECOMMANDE - 100% gratuit)**

Tron a un reseau de test (Shasta) ou vous pouvez obtenir des TRX et USDT gratuits.

| Etape | Action |
|-------|--------|
| 1 | Dans TronLink, changez le reseau en **Shasta Testnet** |
| 2 | Allez sur https://www.trongrid.io/shasta |
| 3 | Demandez des TRX gratuits (faucet) |
| 4 | Demandez des USDT de test gratuits |
| 5 | Envoyez les USDT vers l'adresse de la plateforme |
| 6 | Soumettez le TXID sur Marketflow |

**Option 2 : Avec de vrais USDT (10$ minimum)**

Si vous voulez tester avec de l'argent reel :
| Etape | Action |
|-------|--------|
| 1 | Achetez 10-20 USDT sur Binance ou un exchange |
| 2 | Envoyez vers votre wallet TronLink |
| 3 | Envoyez de TronLink vers l'adresse plateforme |
| 4 | Notez le TXID |

---

## JOUR 7 - DEPLOIEMENT FINAL

### Option A : Tout reste gratuit (pour les tests)
- Frontend : Vercel (gratuit) - DEJA EN PLACE
- Backend : Render (gratuit)
- Base de donnees : Supabase (gratuit)
- **Cout : $0/mois**

### Option B : Passer en production (quand vous etes pret a payer)
| Service | Upgrade | Cout |
|---------|---------|------|
| Render | Starter Plan | $7/mois (backend toujours actif) |
| Supabase | Pro Plan | $25/mois (8GB, toujours actif) |
| Nom de domaine | Namecheap | $12/an |
| **Total** | | **~$35/mois** |

---

## CHECKLIST - ENVOYEZ-MOI CES INFOS

### Infos Supabase (Jour 1)
- [ ] Project URL : `_______________`
- [ ] anon public API key : `_______________`
- [ ] Database password : `_______________`

### Infos Render (Jour 1)
- [ ] Compte cree (email GitHub) : `_______________`

### Infos Resend (Jour 1)
- [ ] API Key : `_______________`

### Infos TronGrid (Jour 1)
- [ ] API Key : `_______________`

### Infos Wallet (Jour 2)
- [ ] Adresse TRON (publique) : `_______________`
- [ ] Reseau : Testnet Shasta / Mainnet

---

## RESUME DES COUTS

| Phase | Cout |
|-------|------|
| **Development + Tests** | **$0** |
| **Production (quand pret)** | **~$35/mois** |

---

## FORMAT D'ENVOI (copiez et completez)

```
=== SUPABASE ===
Project URL: https://xxxxxxxx.supabase.co
API Key (anon): eyJ...
DB Password: xxxxxx

=== RENDER ===
Email GitHub: votre@email.com

=== RESEND ===
API Key: re_xxxxxxxx

=== TRONGRID ===
API Key: xxxx-xxxx-xxxx

=== WALLET ===
Adresse: Txxxxxxxxxxxxxxxx
Reseau: Shasta Testnet
```

**Des que vous m'envoyez ces infos, je commence le backend immediatement !**
