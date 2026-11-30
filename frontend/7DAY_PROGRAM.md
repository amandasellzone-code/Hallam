# MARKETFLOW - Programme de Travail 7 Jours
## Guide Etape par Etape pour Finaliser la Plateforme

---

## JOUR 1 : INFRASTRUCTURE (VPS + Domaine + Email)

### Ce que vous devez faire aujourd'hui :

#### 1.1 - Creer un compte VPS (Serveur)

**Site :** https://www.digitalocean.com

| Etape | Action |
|-------|--------|
| 1 | Allez sur digitalocean.com et cliquez "Sign Up" |
| 2 | Verifiez votre email |
| 3 | Ajoutez un moyen de paiement (carte ou PayPal) |
| 4 | Cliquez "Create" > "Droplets" |
| 5 | Choisissez : **Ubuntu 22.04 (LTS)** |
| 6 | Choisissez le plan : **Basic / $24/mois** (2 CPU, 4GB RAM, 80GB SSD) |
| 7 | Choisissez la region : **New York** ou **Frankfurt** |
| 8 | Cochez "Password" pour l'authentification |
| 9 | Creez un mot de passe fort pour le serveur |
| 10 | Nommez le serveur : `marketflow-api` |
| 11 | Cliquez "Create Droplet" |

**Information a m'envoyer :**
- L'adresse IP du serveur (ex: 165.227.123.45)
- Le mot de passe root du serveur

#### 1.2 - Acheter un nom de domaine

**Site :** https://www.namecheap.com

| Etape | Action |
|-------|--------|
| 1 | Allez sur namecheap.com |
| 2 | Cherchez un domaine : `votrenom.com` ou `marketflow-trading.com` |
| 3 | Ajoutez au panier et payez |
| 4 | Allez dans "Domain List" > "Manage" |
| 5 | Dans "Nameservers", selectionnez "Custom DNS" |
| 6 | Ajoutez : `ns1.digitalocean.com`, `ns2.digitalocean.com`, `ns3.digitalocean.com` |

**Information a m'envoyer :**
- Le nom de domaine achete (ex: marketflow.com)

#### 1.3 - Creer un email professionnel

**Option gratuite :** Gmail avec votre domaine via https://workspace.google.com (14 jours gratuit)

**Ou** utilisez simplement : `support@votredomaine.com` avec Zoho Mail (gratuit)
- Site : https://www.zoho.com/mail/

**Information a m'envoyer :**
- L'adresse email de support (ex: support@marketflow.com)
- Le mot de passe de cet email

---

## JOUR 2 : BLOCKCHAIN (TRON / USDT TRC20)

### Ce que vous devez faire aujourd'hui :

#### 2.1 - Installer TronLink (Wallet)

**Application a telecharger :**

| Plateforme | Lien |
|------------|------|
| Chrome Extension | https://chrome.google.com/webstore/detail/tronlink/ibnejdfjmmkpcnlpebklmnkoeoihofec |
| iOS App Store | Cherchez "TronLink Pro" |
| Android Play Store | Cherchez "TronLink Pro" |

| Etape | Action |
|-------|--------|
| 1 | Installez l'extension Chrome "TronLink" |
| 2 | Creez un nouveau wallet |
| 3 | **IMPORTANT** : Sauvegardez les 12 mots de recuperation sur papier |
| 4 | Creez un deuxieme wallet pour les tests |

**Information a m'envoyer :**
- L'adresse USDT TRC20 du wallet principal (commence par T...)
- **NE M'ENVOYEZ JAMAIS LES 12 MOTS NI LA CLE PRIVEE** (gardez-les securises)

#### 2.2 - Creer un compte TronGrid (API Blockchain)

**Site :** https://www.trongrid.io

| Etape | Action |
|-------|--------|
| 1 | Allez sur trongrid.io |
| 2 | Connectez-vous avec votre wallet TronLink |
| 3 | Allez dans "Dashboard" > "API Keys" |
| 4 | Cliquez "Create API Key" |
| 5 | Nommez-la : `marketflow-production` |
| 6 | Copiez la cle API |

**Information a m'envoyer :**
- La cle API TronGrid (format : xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)

#### 2.3 - Acheter du TRX pour les frais de transaction

| Etape | Action |
|-------|--------|
| 1 | Achetez 500 TRX minimum sur Binance ou votre exchange prefere |
| 2 | Envoyez les TRX vers l'adresse wallet de votre serveur (plateforme) |
| 3 | Gardez 100 TRX minimum dans le wallet plateforme pour payer les frais de retrait |

**Pourquoi :** Chaque envoi d'USDT TRC20 coute de l'energie/bande passante TRON (~3-5 TRX par transaction)

---

## JOUR 3 : BASE DE DONNEES (PostgreSQL + Prisma)

### Ce que JE vais faire aujourd'hui (vous me fournissez juste les infos) :

**Aucune action requise de votre part.** Je configure la base de donnees.

**Mais vous devez m'avoir envoye ces informations avant :**
- [ ] Adresse IP du VPS (Jour 1)
- [ ] Mot de passe root du VPS (Jour 1)
- [ ] Nom de domaine (Jour 1)

### Ce que je vais installer sur le serveur :

```bash
# Connexion au serveur
ssh root@VOTRE_IP

# Mise a jour
apt update && apt upgrade -y

# Installation de PostgreSQL
apt install postgresql postgresql-contrib -y
systemctl start postgresql
systemctl enable postgresql

# Creation de la base de donnees
sudo -u postgres psql -c "CREATE DATABASE marketflow;"
sudo -u postgres psql -c "CREATE USER marketflow WITH ENCRYPTED PASSWORD 'votre_mot_de_passe_fort';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE marketflow TO marketflow;"
```

**Information que je vais vous renvoyer :**
- URL de connexion a la base de donnees
- Fichier `schema.prisma` complet

---

## JOUR 4 : BACKEND - AUTHENTIFICATION + API

### Ce que JE vais faire aujourd'hui :

Je construis le backend Node.js avec :
- Authentification (register/login)
- Middleware JWT
- Systeme de validation mot de passe securise
- Verification email

**Vous devez m'avoir envoye AVANT :**
- [ ] Toutes les infos des Jours 1-2-3

### Ce que je vais creer :

**Fichier :** `backend/src/server.ts`
**Fichier :** `backend/src/controllers/authController.ts`
**Fichier :** `backend/src/middleware/authMiddleware.ts`
**Fichier :** `backend/src/middleware/adminMiddleware.ts`
**Fichier :** `backend/prisma/schema.prisma`
**Fichier :** `backend/.env`
**Fichier :** `backend/package.json`

### Commandes que JE vais executer sur votre serveur :

```bash
cd /var/www/
mkdir marketflow-backend && cd marketflow-backend
npm init -y
npm install express cors dotenv bcrypt jsonwebtoken @prisma/client tronweb multer zod
npm install -D typescript @types/express @types/cors @types/bcrypt @types/jsonwebtoken @types/multer @types/node ts-node prisma nodemon
npx prisma migrate dev --name init
```

### Ce que vous devez tester aujourd'hui :

| Etape | Action |
|-------|--------|
| 1 | Ouvrez Postman ou votre navigateur |
| 2 | Essayez : `http://VOTRE_IP:4000/api/auth/register` |
| 3 | Envoyez un JSON avec name, email, password |
| 4 | Verifiez que vous recevez un token JWT |
| 5 | Essayez : `http://VOTRE_IP:4000/api/auth/login` |

---

## JOUR 5 : BACKEND - USDT TRC20 + TRANSACTIONS

### Ce que JE vais faire aujourd'hui :

Je construis les composants blockchain et transactions :

**Fichier :** `backend/src/services/cryptoService.ts` (TronWeb USDT)
**Fichier :** `backend/src/controllers/transactionController.ts` (Deposits/Withdrawals)
**Fichier :** `backend/src/controllers/walletController.ts` (Wallet management)
**Fichier :** `backend/src/routes/transactionRoutes.ts`

### Ce que vous devez faire aujourd'hui :

#### 5.1 - Generer le wallet plateforme

```bash
# Sur le serveur, je vais executer ce script pour creer le wallet
node -e "
const TronWeb = require('tronweb');
const tw = new TronWeb({ fullHost: 'https://api.trongrid.io' });
const acc = tw.createAccount();
console.log('ADDRESS:', acc.address.base58);
console.log('PRIVATE KEY:', acc.privateKey);
"
```

**IMPORTANT :**
- L'adresse (commence par T...) = adresse publique de reception des depots
- La cle privee = ne la partagez avec PERSONNE, sauf moi pour configurer le serveur

#### 5.2 - Tester un depot USDT

| Etape | Action |
|-------|--------|
| 1 | Envoyez 10 USDT TRC20 depuis votre TronLink vers l'adresse plateforme |
| 2 | Notez le Transaction Hash (TXID) sur TronScan |
| 3 | Soumettez le TXID via l'API de test |
| 4 | Je verifie que le systeme detecte la transaction |

---

## JOUR 6 : FRONTEND - INTEGRATION API

### Ce que JE vais faire aujourd'hui :

Je connecte le frontend React au backend :

**Fichier :** `frontend/src/lib/api.ts` (Client API)

### Modifications que je vais apporter :

1. **Login** : Connexion au backend avec JWT
2. **Register** : Validation + creation compte + KYC upload
3. **Wallet** : Vrai depot/retait USDT TRC20
4. **Offers** : Charger depuis la base de donnees
5. **Admin** : Vrai panneau d'administration

### Ce que vous devez faire :

**Mettre a jour le fichier `frontend/.env` :**
```env
VITE_API_URL=https://api.votredomaine.com/api
```

### Ce que je vais deployer :

```bash
# Build le frontend
cd /var/www/marketflow-frontend
npm run build

# Copier les fichiers dans le dossier web du serveur
cp -r dist/* /var/www/html/
```

---

## JOUR 7 : TESTS + DEPLOIEMENT FINAL

### Ce que nous allons tester ensemble :

| # | Test | Resultat attendu |
|---|------|-----------------|
| 1 | Inscription avec email + mot de passe securise | Compte cree, email de confirmation |
| 2 | KYC Upload (3 documents) | Statut "Under Review" |
| 3 | Depot USDT TRC20 | Soumission TXID, statut "Pending" |
| 4 | Admin approuve le depot | Balance mise a jour |
| 5 | Execution d'une offre (lot system) | Verification VIP + KYC, deduction balance |
| 6 | Retrait USDT TRC20 | Soumission, admin approuve, USDT envoye |
| 7 | Verification blockchain | Confirmer sur TronScan |

### Configuration SSL (HTTPS)

```bash
# Installation de Certbot (Let's Encrypt gratuit)
apt install certbot python3-certbot-nginx -y

# Generation du certificat SSL
certbot --nginx -d votredomaine.com -d api.votredomaine.com
```

### Monitoring avec PM2

```bash
# Surveillance du backend
pm2 start dist/server.js --name "marketflow-api"
pm2 startup
pm2 save
```

---

## INFORMATIONS A M'ENVOYER (Checklist Complete)

Veuillez completer cette checklist et m'envoyer toutes les informations :

### Infos Infrastructure (Jour 1)
- [ ] Adresse IP du VPS : `_______________`
- [ ] Mot de passe root : `_______________`
- [ ] Nom de domaine : `_______________`
- [ ] Email support : `_______________`
- [ ] Mot de passe email : `_______________`

### Infos Blockchain (Jour 2)
- [ ] Adresse USDT TRC20 wallet plateforme : `_______________`
- [ ] Cle privee wallet plateforme (SECURISE) : `_______________`
- [ ] Cle API TronGrid : `_______________`
- [ ] Nombre de TRX disponibles : `_______________`

### Infos Business (Vos preferences)
- [ ] Nom de votre societe (pour le KYC/mentions legales) : `_______________`
- [ ] Pays d'enregistrement : `_______________`
- [ ] Commission plateforme par defaut (%) : `_______________`
- [ ] Frais de retrait (%) : `_______________`
- [ ] Montant minimum de retrait ($) : `_______________`

---

## APPLICATIONS A TELECHARGER SUR VOTRE TELEPHONE/ORDINATEUR

| Application | Lien | Pourquoi |
|-------------|------|----------|
| TronLink Wallet | Chrome Web Store ou App Store | Wallet USDT TRC20 pour tests |
| Postman | https://www.postman.com | Tester les API |
| Termius (SSH) | https://termius.com | Connexion au serveur VPS |
| Google Authenticator | App Store / Play Store | 2FA pour admin |

---

## SITES WEB OU VOUS DEVEZ CREER UN COMPTE

| Site | URL | Pourquoi |
|------|-----|----------|
| DigitalOcean | https://www.digitalocean.com | Serveur VPS |
| Namecheap | https://www.namecheap.com | Nom de domaine |
| TronGrid | https://www.trongrid.io | API Blockchain TRON |
| Zoho Mail | https://www.zoho.com/mail/ | Email professionnel gratuit |

---

## FICHIERS DE CODE A COPIER/COLLER

### 1. Variables d'environnement (backend/.env)

```env
# === BASE DE DONNEES ===
DATABASE_URL="postgresql://marketflow:votre_mot_de_passe@localhost:5432/marketflow?schema=public"

# === AUTHENTIFICATION ===
JWT_SECRET="marketflow-secret-key-changez-cela-256-bits-min"
JWT_EXPIRES_IN="7d"

# === SERVEUR ===
PORT=4000
NODE_ENV="production"
FRONTEND_URL="https://votredomaine.com"

# === TRON / USDT TRC20 ===
TRON_FULL_NODE="https://api.trongrid.io"
TRON_SOLIDITY_NODE="https://api.trongrid.io"
TRON_EVENT_SERVER="https://api.trongrid.io"
TRONGRID_API_KEY="votre-cle-trongrid"

# === WALLET PLATEFORME ===
PLATFORM_WALLET_ADDRESS="TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
PLATFORM_PRIVATE_KEY="votre-cle-privee-secrete"

# === CONTRAT USDT ===
USDT_CONTRACT_ADDRESS="TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"

# === ADMIN ===
ADMIN_REGISTRATION_CODE="CODE_SECRET_ADMIN_12345"
```

### 2. Script de demarrage (start.sh)

```bash
#!/bin/bash
cd /var/www/marketflow-backend
npx prisma migrate deploy
npx prisma generate
npm run build
pm2 restart marketflow-api || pm2 start dist/server.js --name "marketflow-api"
echo "Marketflow backend started!"
```

### 3. Configuration Nginx (nginx.conf)

```nginx
server {
    listen 80;
    server_name api.votredomaine.com;
    
    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name votredomaine.com;
    root /var/www/html;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## COMMENT COMMUNIQUER AVEC MOI

### Format d'envoi des informations

**Par message, envoyez-moi vos infos dans ce format :**

```
=== INFRASTRUCTURE ===
IP VPS: 165.227.xxx.xxx
Password root: xxxxxxxx
Domaine: marketflow.com
Email support: support@marketflow.com

=== BLOCKCHAIN ===
Wallet address: Txxxxxxxxxxxxxxxxxxxx
TronGrid API: xxxx-xxxx-xxxx-xxxx
TRX balance: 500

=== BUSINESS ===
Company: Marketflow Trading Ltd
Country: United States
Platform fee: 15%
Withdrawal fee: 2%
Min withdrawal: $50
```

### Etapes de communication

1. **Jour 1** : Vous faites les inscriptions, vous m'envoyez les infos infrastructure
2. **Jour 2** : Vous configurez TronLink + TronGrid, vous m'envoyez les infos blockchain
3. **Jour 3** : Je configure la base de donnees
4. **Jour 4** : Je developpe l'authentification
5. **Jour 5** : Je developpe les transactions USDT
6. **Jour 6** : Je connecte le frontend au backend
7. **Jour 7** : Tests finaux + deploiement

---

## RESUME DES COUTS

| Service | Cout mensuel |
|---------|-------------|
| VPS DigitalOcean (4GB/2CPU) | $24 |
| Nom de domaine | ~$1/mois ($12/an) |
| TronGrid API (Free tier) | $0 (10 QPS) |
| Email (Zoho Free) | $0 |
| SSL (Let's Encrypt) | $0 |
| **TOTAL** | **~$25/mois** |

| Couts uniques | Montant |
|---------------|---------|
| TRX pour frais (500 TRX) | ~$50-80 |
| USDT de test | ~$10-50 |

---

**Des que vous avez les infos des Jours 1 et 2, envoyez-les moi et je commence immediatement a coder le backend !**
