// Hallam Agency 725 Scraped Products Catalog
//
// Donnees reprises telles quelles de l'admin de reference
// (https://hallam-agency.com/admin/dashboard/products.php) : 725 produits.
// Le catalogue ne contient QUE des produits : aucun modele vehicule.
//
// La forme de stockage est brute (identifiants et prix en chaine, cle
// `image_url`). `HALLAM_PRODUCTS` expose la forme normalisee utilisee par
// l'application : `imageUrl` et `vipRequired` (derive de la categorie).

/** Forme brute, telle que capturee dans l'admin de reference. */
export interface HallamProductRecord {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  image_url: string;
}

/** Forme normalisee, exposee a l'application. */
export interface HallamProduct {
  id: string;
  name: string;
  price: string;
  category: string;
  description: string;
  imageUrl: string;
  /** Niveau VIP requis, derive de la categorie du produit. */
  vipRequired: number;
}

/**
 * Niveau VIP requis par categorie.
 * 0 : FURNITURES, APPAREL, SHOES, ACCESSORIES
 * 1 : ELECTRONICS, JEWELRIES
 * 2 : WATCHES
 * Une categorie vide reste accessible a tous les niveaux.
 */
export function getProductCategoryVipRequired(category: string): number {
  switch (String(category || '').trim().toUpperCase()) {
    case 'ELECTRONICS':
    case 'JEWELRIES':
      return 1;
    case 'WATCHES':
      return 2;
    default:
      return 0;
  }
}

const HALLAM_PRODUCT_RECORDS: HallamProductRecord[] = [  {
    "id": "845",
    "name": "FRIHETEN",
    "price": "804000",
    "category": "",
    "description": "FRIHETEN Corner Sofa-Bed with Storage \u2013 Skiftebo Dark Grey",
    "image_url": "https://hallam-agency.com/static/products/6b0c6d7c7289f.jpg"
  },
  {
    "id": "844",
    "name": "SKRUVBY,Sideboard, black-blue, 120x38x90 cm",
    "price": "404031",
    "category": "",
    "description": "The SKRUVBY Sideboard in black-blue is a stylish storage cabinet from IKEA. It combines a traditional furniture design with a modern colour combination, making it suitable for living rooms, dining rooms, hallways and bedrooms.",
    "image_url": "https://hallam-agency.com/static/products/6b0c6c6476de0.jpg"
  },
  {
    "id": "843",
    "name": "DANDERYD / SKOGSTA",
    "price": "204021",
    "category": "",
    "description": "Table and 2 chairs, oak veneer white/acacia, 74x134/80 cm",
    "image_url": "https://hallam-agency.com/static/products/6b0c6bc713b2d.jpg"
  },
  {
    "id": "842",
    "name": "IKEA F\u00d6RNUFTIG Air Purifier",
    "price": "37498",
    "category": "FURNITURES",
    "description": "Helps reduce airborne dust, pollen and other fine particles. Features a carry handle and a stand; it can also be wall-mounted.",
    "image_url": "https://hallam-agency.com/static/products/6acaaced20649.jpg"
  },
  {
    "id": "841",
    "name": "A. Lange & S\u00f6hne Grand Complication",
    "price": "450000",
    "category": "WATCHES",
    "description": "A. Lange & S\u00f6hne Grand Complication",
    "image_url": "https://hallam-agency.com/static/products/69cd8c3953afc.jpg"
  },
  {
    "id": "840",
    "name": "Jaeger LeCoultre Hybris Mechanica Grande Sonnerie",
    "price": "500000",
    "category": "WATCHES",
    "description": "Jaeger LeCoultre Hybris Mechanica Grande Sonnerie",
    "image_url": "https://hallam-agency.com/static/products/69cd8bec628c5.jpg"
  },
  {
    "id": "839",
    "name": "Rolex 1942 Antimagnetique Ref. 4113",
    "price": "470000",
    "category": "WATCHES",
    "description": "Rolex 1942 Antimagnetique Ref. 4113",
    "image_url": "https://hallam-agency.com/static/products/69cd8bb7efdaa.jpg"
  },
  {
    "id": "838",
    "name": "Vacheron Constantin Tour",
    "price": "495000",
    "category": "WATCHES",
    "description": "Vacheron Constantin Tour de I\u2019Ile",
    "image_url": "https://hallam-agency.com/static/products/69cd8b8744922.jpg"
  },
  {
    "id": "837",
    "name": "Jacob & Co Astronomia Flawless",
    "price": "420000",
    "category": "WATCHES",
    "description": "Jacob & Co Astronomia Flawless Imperial Dragon",
    "image_url": "https://hallam-agency.com/static/products/69cd8b509566b.jpg"
  },
  {
    "id": "836",
    "name": "Richard Mille RM 56-02",
    "price": "390000",
    "category": "WATCHES",
    "description": "Richard Mille RM 56-02 Sapphire",
    "image_url": "https://hallam-agency.com/static/products/69cd8b1984172.jpg"
  },
  {
    "id": "835",
    "name": "Tourbillon Croco",
    "price": "435000",
    "category": "WATCHES",
    "description": "Hublot Big Bang Tourbillon Croco",
    "image_url": "https://hallam-agency.com/static/products/69cd8ad061c58.jpg"
  },
  {
    "id": "834",
    "name": "Blue Tourbillion",
    "price": "520000",
    "category": "WATCHES",
    "description": "Ulysse Nardin Royal Blue Tourbillion",
    "image_url": "https://hallam-agency.com/static/products/69cd8a8a0218b.jpg"
  },
  {
    "id": "832",
    "name": "Audemars Piguet",
    "price": "210187",
    "category": "WATCHES",
    "description": "Audemars Piguet pre owned Royal Oak Tourbillon 44mm watch",
    "image_url": "https://hallam-agency.com/static/products/699dc01b853e4.webp"
  },
  {
    "id": "831",
    "name": "Patek Philippe",
    "price": "197000",
    "category": "WATCHES",
    "description": "Patek Philippe Pre-Owned 2025 unworn Aquanaut Luce 39.9mm",
    "image_url": "https://hallam-agency.com/static/products/699dbfae892ee.webp"
  },
  {
    "id": "830",
    "name": "Kross",
    "price": "149,021",
    "category": "WATCHES",
    "description": "Kross Studio The Batman Central Tourbillon 45mm",
    "image_url": "https://hallam-agency.com/static/products/699dbf0049992.webp"
  },
  {
    "id": "829",
    "name": "Dolce & Gabbana pony",
    "price": "20100",
    "category": "APPAREL",
    "description": "Dolce & Gabbana pony leo shirt-style jacket",
    "image_url": "https://hallam-agency.com/static/products/699847090d0d3.webp"
  },
  {
    "id": "828",
    "name": "Dolce & Gabbana 105mm",
    "price": "19600",
    "category": "SHOES",
    "description": "Dolce & Gabbana 105mm stone-embellished boots",
    "image_url": "https://hallam-agency.com/static/products/699846c008a2e.webp"
  },
  {
    "id": "827",
    "name": "Dolce & Gabbana embroidered",
    "price": "19100",
    "category": "SHOES",
    "description": "Dolce & Gabbana embroidered jacquard knee-high boots",
    "image_url": "https://hallam-agency.com/static/products/6998460c82f28.webp"
  },
  {
    "id": "826",
    "name": "Dolce & Gabbana",
    "price": "18800",
    "category": "ACCESSORIES",
    "description": "Dolce & Gabbana small Sicily 62 tote bag",
    "image_url": "https://hallam-agency.com/static/products/699845a60b746.webp"
  },
  {
    "id": "825",
    "name": "Herm\u00e8s Pre-Owned Birkin 25",
    "price": "18200",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned Birkin 25 Sapphire Togo PHW tote bag",
    "image_url": "https://hallam-agency.com/static/products/6998450de21f6.webp"
  },
  {
    "id": "824",
    "name": "Herm\u00e8s 2025",
    "price": "17750",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 2025 Constance Elan shoulder bag",
    "image_url": "https://hallam-agency.com/static/products/699844c51abf6.webp"
  },
  {
    "id": "823",
    "name": "Herm\u00e8s 2",
    "price": "17230",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 1992 Constance mini bag",
    "image_url": "https://hallam-agency.com/static/products/6998447abcb34.webp"
  },
  {
    "id": "822",
    "name": "CHANEL Pre-Owned 2021",
    "price": "16900",
    "category": "APPAREL",
    "description": "CHANEL Pre-Owned 2021 N\u00ba5 Perfume clutch bag",
    "image_url": "https://hallam-agency.com/static/products/6998442e03ce1.webp"
  },
  {
    "id": "821",
    "name": "Herm\u00e8s P",
    "price": "16550",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 2008 Haut \u00e0 Courroies tote bag",
    "image_url": "https://hallam-agency.com/static/products/699843d05db82.webp"
  },
  {
    "id": "820",
    "name": "CHANEL 2",
    "price": "16200",
    "category": "ACCESSORIES",
    "description": "CHANEL Pre-Owned 2006 striped shoulder bag",
    "image_url": "https://hallam-agency.com/static/products/6998438e6f130.webp"
  },
  {
    "id": "819",
    "name": "CHANEL",
    "price": "15780",
    "category": "ACCESSORIES",
    "description": "CHANEL Pre-Owned Jewelry Box chain mini bag",
    "image_url": "https://hallam-agency.com/static/products/6998434c10ad2.webp"
  },
  {
    "id": "818",
    "name": "Herm\u00e8s Pre-Owned Kelly",
    "price": "15350",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned Kelly Box leather handbag",
    "image_url": "https://hallam-agency.com/static/products/699842e694d4d.webp"
  },
  {
    "id": "817",
    "name": "Herm\u00e8s Pre-Owned 1998",
    "price": "15100",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 1998 40 Birkin leather tote bag",
    "image_url": "https://hallam-agency.com/static/products/69984222a7427.webp"
  },
  {
    "id": "816",
    "name": "Dolce & Gabbana J",
    "price": "14750",
    "category": "ACCESSORIES",
    "description": "Dolce & Gabbana Juke-box Dolce Box top-handle bag",
    "image_url": "https://hallam-agency.com/static/products/699841d250ccc.webp"
  },
  {
    "id": "815",
    "name": "Herm\u00e8s Pre-Owned 2008 Togo Birkin",
    "price": "14200",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 2008 Togo Birkin Retourne 35 handbag",
    "image_url": "https://hallam-agency.com/static/products/699841791c60a.webp"
  },
  {
    "id": "814",
    "name": "Herm\u00e8s Pre-Owned",
    "price": "13800",
    "category": "ACCESSORIES",
    "description": "Herm\u00e8s Pre-Owned 2025 Togo Kelly Hac A Dos PM backpack",
    "image_url": "https://hallam-agency.com/static/products/6998412b61a6e.webp"
  },
  {
    "id": "813",
    "name": "IWC Schaffhausen",
    "price": "13450",
    "category": "WATCHES",
    "description": "IWC Schaffhausen Portugieser Chronograph",
    "image_url": "https://hallam-agency.com/static/products/69983f8c77b8b.webp"
  },
  {
    "id": "812",
    "name": "IWC SCH",
    "price": "13100",
    "category": "WATCHES",
    "description": "pilots-watch-chronograph-spitfire-IW387902-2",
    "image_url": "https://hallam-agency.com/static/products/69983f25627ff.webp"
  },
  {
    "id": "811",
    "name": "IWC 2",
    "price": "12900",
    "category": "WATCHES",
    "description": "Portugieser-Automatic-40-IW358304-2",
    "image_url": "https://hallam-agency.com/static/products/69983ee763140.webp"
  },
  {
    "id": "810",
    "name": "IWC",
    "price": "12500",
    "category": "WATCHES",
    "description": "Portugieser-Automatic-40-IW358303-2",
    "image_url": "https://hallam-agency.com/static/products/69983e59b64d5.webp"
  },
  {
    "id": "809",
    "name": "Cartier Tank Fran\u00e7aise",
    "price": "12100",
    "category": "WATCHES",
    "description": "Cartier Tank Fran\u00e7aise watch W2TA0003",
    "image_url": "https://hallam-agency.com/static/products/69983e187b9c9.webp"
  },
  {
    "id": "808",
    "name": "Cartier Santos-Dumont",
    "price": "11750",
    "category": "WATCHES",
    "description": "Cartier Santos-Dumont watch W2SA0011",
    "image_url": "https://hallam-agency.com/static/products/69983d9f5c30e.webp"
  },
  {
    "id": "807",
    "name": "M79833MN-0001",
    "price": "11200",
    "category": "WATCHES",
    "description": "M79833MN-0001",
    "image_url": "https://hallam-agency.com/static/products/69983cf6d0ef8.webp"
  },
  {
    "id": "806",
    "name": "TUDOR_Black_Bay_Chrono_",
    "price": "10900",
    "category": "WATCHES",
    "description": "TUDOR_Black_Bay_Chrono_SG_M79363N_0003_Layingdown",
    "image_url": "https://hallam-agency.com/static/products/69983ca3a1652.webp"
  },
  {
    "id": "805",
    "name": "M79683-0001",
    "price": "10450",
    "category": "WATCHES",
    "description": "Tudor M79683-0001",
    "image_url": "https://hallam-agency.com/static/products/69983c5f80b2b.webp"
  },
  {
    "id": "804",
    "name": "Cartier_WSRN0035_",
    "price": "9800",
    "category": "WATCHES",
    "description": "Cartier_WSRN0035_Gallery131",
    "image_url": "https://hallam-agency.com/static/products/69983be16c95b.webp"
  },
  {
    "id": "803",
    "name": "omega-seamaster-",
    "price": "9450",
    "category": "WATCHES",
    "description": "omega-seamaster-diver-300m-co-axial-master-chronometer-42-mm-21032422010001-portrait-1-123c0a",
    "image_url": "https://hallam-agency.com/static/products/69983ba553d43.webp"
  },
  {
    "id": "802",
    "name": "TUDOR_Royal_M28603_0006_",
    "price": "9100",
    "category": "",
    "description": "TUDOR_Royal_M28603_0006_Layingdown",
    "image_url": "https://hallam-agency.com/static/products/69983b33c8ff0.webp"
  },
  {
    "id": "801",
    "name": "Tudor Royal",
    "price": "8900",
    "category": "",
    "description": "TUDOR_Royal_M28603_0002_Layingdown",
    "image_url": "https://hallam-agency.com/static/products/69983ae39ef48.webp"
  },
  {
    "id": "800",
    "name": "Tudor",
    "price": "8750",
    "category": "JEWELRIES",
    "description": "tudor_m75680-0005_in_store_laying_down",
    "image_url": "https://hallam-agency.com/static/products/69983aa6e4142.webp"
  },
  {
    "id": "799",
    "name": "tudor_m79680-0005",
    "price": "8600",
    "category": "JEWELRIES",
    "description": "tudor_m79680-0005_in_store_laying_down",
    "image_url": "https://hallam-agency.com/static/products/69983a1018dec.webp"
  },
  {
    "id": "798",
    "name": "Dolce&Gabbana",
    "price": "1,945",
    "category": "APPAREL",
    "description": "Dolce&Gabbana  Logo Bandana Silk Shirt",
    "image_url": "https://hallam-agency.com/static/products/67bc8e03dc75a.jpg"
  },
  {
    "id": "797",
    "name": "Marmot Women's",
    "price": "300.50",
    "category": "APPAREL",
    "description": "Marmot Women's Montreaux Full-Length Down Puffer Coat",
    "image_url": "https://hallam-agency.com/static/products/67bc8d166f184.jpg"
  },
  {
    "id": "796",
    "name": "Marmot Men's",
    "price": "325.00",
    "category": "APPAREL",
    "description": "Marmot Men's Fordham Jacket",
    "image_url": "https://hallam-agency.com/static/products/67bc8c60cf506.jpg"
  },
  {
    "id": "795",
    "name": "ECCO",
    "price": "250.00",
    "category": "SHOES",
    "description": "ECCO Women's S-Three Boa Gore-tex Waterproof Hybrid Golf Shoe",
    "image_url": "https://hallam-agency.com/static/products/67bc8bd283029.jpg"
  },
  {
    "id": "794",
    "name": "Olee Sleep Queen Mattress,",
    "price": "300.00",
    "category": "FURNITURES",
    "description": "10 Inch Plush Cloud Hybrid Mattress, Gel Infused Memory Foam, Pocket Spring for Support and Pressure Relief, CertiPUR-US Certified, Bed-in-a-Box, Soft, Queen Size",
    "image_url": "https://hallam-agency.com/static/products/67bc8b3c27271.jpg"
  },
  {
    "id": "793",
    "name": "Nitto",
    "price": "300.00",
    "category": "ACCESSORIES",
    "description": "Nitto Kohki ADR-100 Air Drill, 3/8\" Chuck Size",
    "image_url": "https://hallam-agency.com/static/products/67bc8abd8a58c.jpg"
  },
  {
    "id": "792",
    "name": "Pendleton.",
    "price": "320.64",
    "category": "APPAREL",
    "description": "Pendleton Women's Wool Jacquard Wrap Jacket",
    "image_url": "https://hallam-agency.com/static/products/67bc8a7ba3d72.jpg"
  },
  {
    "id": "791",
    "name": "Oakley MOD7 Snow Helmet",
    "price": "349.95",
    "category": "ACCESSORIES",
    "description": "Oakley MOD7 Snow Helmet Color:Blackout/Prizmsapphreird",
    "image_url": "https://hallam-agency.com/static/products/67bc8a0ba31c9.jpg"
  },
  {
    "id": "790",
    "name": "Louisville Slugger",
    "price": "249.99",
    "category": "ACCESSORIES",
    "description": "Louisville Slugger 2023 Atlas (-12) USA Baseball Bat",
    "image_url": "https://hallam-agency.com/static/products/67bc895d836f5.jpg"
  },
  {
    "id": "789",
    "name": "Costa Del Mar",
    "price": "305.00",
    "category": "APPAREL",
    "description": "Costa Del Mar Men's Fernandina Aviator Sunglasses",
    "image_url": "https://hallam-agency.com/static/products/67bc8923c0460.jpg"
  },
  {
    "id": "788",
    "name": "Persol Men's Po3315v",
    "price": "300.00",
    "category": "APPAREL",
    "description": "Persol Men's Po3315v Rectangular Prescription Eyewear Frames",
    "image_url": "https://hallam-agency.com/static/products/67bc885b9f30b.jpg"
  },
  {
    "id": "787",
    "name": "Allen Edmonds",
    "price": "319.95",
    "category": "SHOES",
    "description": "Allen Edmonds Men's Carlyle Oxford",
    "image_url": "https://hallam-agency.com/static/products/67bc879791499.jpg"
  },
  {
    "id": "786",
    "name": "Godox V860III-C Flash w/XProII-C Trigger for Canon",
    "price": "318.00",
    "category": "ELECTRONICS",
    "description": "Camera Flash Speedlite 7.2V/2600mAh Li-ion Battery, 2.4G Wireless HSS 1/8000 1.5s Recycle Time 10 Levels LED Modeling Light for Canon EOS Cameras",
    "image_url": "https://hallam-agency.com/static/products/67bc875963d7f.jpg"
  },
  {
    "id": "785",
    "name": "BCBGMAXAZRIA",
    "price": "352.87",
    "category": "APPAREL",
    "description": "BCBGMAXAZRIA Women's Flowy Lace Cocktail Dress",
    "image_url": "https://hallam-agency.com/static/products/67bc867f301b5.jpg"
  },
  {
    "id": "784",
    "name": "Trend Airshield Pro",
    "price": "395.12",
    "category": "ACCESSORIES",
    "description": "Respirator & Face Shield Bundle with Replacement Visor Overlays and Additional Twin Air Filters, AIR/PRO/D5",
    "image_url": "https://hallam-agency.com/static/products/67bc865257325.jpg"
  },
  {
    "id": "783",
    "name": "SAMSUNG Galaxy A54 5G A Series Cell Phone,",
    "price": "349.99",
    "category": "ELECTRONICS",
    "description": "Factory Unlocked Android Smartphone, 128GB w/ 6.4\u201d Fluid Display Screen, Hi Res Camera, Long Battery Life, Refined Design, US Version, 2023, Awesome Black -22% $349.99",
    "image_url": "https://hallam-agency.com/static/products/67bc858e3b9e6.jpg"
  },
  {
    "id": "782",
    "name": "Pro WS W680-ACE Intel",
    "price": "313.99",
    "category": "ACCESSORIES",
    "description": "W680 LGA 1700 ATX Workstation Motherboard,2xPCIe 5.0x16 Slot,DDR5,ECC Memory,2x2.5 Gb LAN,3X M.2 Slots,USB 3.2 Gen 2x2 Front Panel,SlimSAS,BMC Header,Thunderbolt 4Header,ACCE.",
    "image_url": "https://hallam-agency.com/static/products/67bc854668ddb.jpg"
  },
  {
    "id": "781",
    "name": "Garmin",
    "price": "377.81",
    "category": "WATCHES",
    "description": "Garmin Instinct 2X Solar, Rugged GPS Smartwatch, Built-in Flashlight, Solar Charging Capability, Multi-Band GNSS, Graphite",
    "image_url": "https://hallam-agency.com/static/products/67bc84db21c0a.jpg"
  },
  {
    "id": "780",
    "name": "Amazon Collection 14K Gold Round.",
    "price": "329.25",
    "category": "JEWELRIES",
    "description": "Amazon Collection 14K Gold Round-Cut Diamond Stud Earrings (1/4-2 cttw, J-K Color, I2-I3 Clarity)",
    "image_url": "https://hallam-agency.com/static/products/67bc8382439d7.jpg"
  },
  {
    "id": "779",
    "name": "Milwaukee Leather",
    "price": "361.52",
    "category": "APPAREL",
    "description": "Milwaukee Leather Women's Standard Mljkl5002 Black Pristine Leather Jacket",
    "image_url": "https://hallam-agency.com/static/products/67bc83114a076.jpg"
  },
  {
    "id": "778",
    "name": "Gregory Mountain",
    "price": "399.95",
    "category": "ACCESSORIES",
    "description": "Gregory Mountain Products Women Deva 80 Pro, Lava Grey, Small",
    "image_url": "https://hallam-agency.com/static/products/67bc82ca49fcf.jpg"
  },
  {
    "id": "777",
    "name": "MSI Gaming GeForce RTX 4060",
    "price": "299.99",
    "category": "ELECTRONICS",
    "description": "MSI Gaming GeForce RTX 4060 8GB GDRR6 128-Bit HDMI/DP Nvlink TORX Fan 4.0 Ada Lovelace Architecture Graphics Card (RTX 4060 Ventus 2X Black 8G OC)",
    "image_url": "https://hallam-agency.com/static/products/67bc82731e7aa.jpg"
  },
  {
    "id": "776",
    "name": "WAYNE",
    "price": "323.27",
    "category": "ACCESSORIES",
    "description": "WAYNE SWS75-3/4 HP Cast Iron Shallow Jet Well Pump - Up to 510 Gallons Per Hour - Heavy Duty Shallow Well Pump",
    "image_url": "https://hallam-agency.com/static/products/67bc8221e6b8a.jpg"
  },
  {
    "id": "775",
    "name": "Amazon Collection 14k Gold",
    "price": "393.70",
    "category": "JEWELRIES",
    "description": "Amazon Collection 14k Gold Bezel Set Solitaire Adjustable Pendant Necklace, 16\" + 2\" Extender",
    "image_url": "https://hallam-agency.com/static/products/67bc81af2ceaa.jpg"
  },
  {
    "id": "774",
    "name": "Qanba Q7",
    "price": "320.00",
    "category": "ELECTRONICS",
    "description": "Qanba Q7 Obsidian 2 Wired Joystick for PlayStation 5/4 and PC",
    "image_url": "https://hallam-agency.com/static/products/67bc8174a454b.jpg"
  },
  {
    "id": "773",
    "name": "ghd Duet Style",
    "price": "399.00",
    "category": "ELECTRONICS",
    "description": "2-in-1 Flat Iron Hair Straightener + Hair Dryer, Hot Air Styler to Transform Hair from Wet to Styled",
    "image_url": "https://hallam-agency.com/static/products/67bc7917830e3.jpg"
  },
  {
    "id": "772",
    "name": "Pendleton",
    "price": "348.02",
    "category": "APPAREL",
    "description": "Pendleton Women's Jacquard Bomber Wool Coat",
    "image_url": "https://hallam-agency.com/static/products/67bc78c681c92.jpg"
  },
  {
    "id": "771",
    "name": "DEWALT",
    "price": "369.00",
    "category": "ELECTRONICS",
    "description": "20V MAX XR Drywall Screw Gun and Impact Driver, Power Tool Combo Kit, 2 Batteries and Charger Included (DCK268P2)",
    "image_url": "https://hallam-agency.com/static/products/67bc78887bb7e.jpg"
  },
  {
    "id": "770",
    "name": "Educator FOB 300 Yard Dog Training",
    "price": "399.99",
    "category": "ACCESSORIES",
    "description": "Collar with Remote and Finger Button, Humane Stimulation, Pavlovian Tone, Waterproof, Odorproof Biothane Collar, Night Light, Rechargeable, 2 Dog (USA Only), Black",
    "image_url": "https://hallam-agency.com/static/products/67bc77eec5cb8.jpg"
  },
  {
    "id": "769",
    "name": "Bat 2023 Avenge Pro",
    "price": "319.99",
    "category": "ACCESSORIES",
    "description": "Balanced Dual Stamp USSSA, ASA (USA), NSA, ISA, WBSC Slowpitch Softball Bat",
    "image_url": "https://hallam-agency.com/static/products/67bc7677794c4.jpg"
  },
  {
    "id": "768",
    "name": "Pyramid Time Systems",
    "price": "329.97",
    "category": "ACCESSORIES",
    "description": "Pyramid 5000HD Heavy Duty Steel Auto Totaling Time Clock, includes 25 time cards, ribbon, 2 security keys and user guide, Made in the USA, Black",
    "image_url": "https://hallam-agency.com/static/products/67bc75bcd7f97.jpg"
  },
  {
    "id": "767",
    "name": "Persol",
    "price": "367.00",
    "category": "APPAREL",
    "description": "Po3315s Rectangular Sunglasses",
    "image_url": "https://hallam-agency.com/static/products/67bc72f0d62a4.jpg"
  },
  {
    "id": "766",
    "name": "Travelpro Platinum Elite",
    "price": "314.49",
    "category": "APPAREL",
    "description": "Hardside Expandable Spinner Wheel Luggage TSA Lock Hard Shell Polycarbonate Suitcase, Dark Sky Blue, Compact Carry On 20-Inch",
    "image_url": "https://hallam-agency.com/static/products/67bc72bef174a.jpg"
  },
  {
    "id": "765",
    "name": "MARMOT",
    "price": "325.00",
    "category": "APPAREL",
    "description": "MARMOT Men's Fordham Jacket",
    "image_url": "https://hallam-agency.com/static/products/67bc727288407.jpg"
  },
  {
    "id": "764",
    "name": "TEKTON 3/8 Inch Drive 6-",
    "price": "300.00",
    "category": "ACCESSORIES",
    "description": "Point Flare Nut Crowfoot Wrench Set, 21-Piece (5/16-3/4 in., 8-19 mm) with Keys | WCF91320 Visit the TEKTON Store",
    "image_url": "https://hallam-agency.com/static/products/67bc7232ac6ba.jpg"
  },
  {
    "id": "763",
    "name": "Telescope 130EQ Newtonian Reflector",
    "price": "326.99",
    "category": "ELECTRONICS",
    "description": "Telescopes for Adults, Professional Telescopes for Adults Astronomy, Comes with 1.5X Barlow Lens Smartphone Adapter & 13% T Moon Filter",
    "image_url": "https://hallam-agency.com/static/products/67bc71d362581.jpg"
  },
  {
    "id": "762",
    "name": "Orient \"Mako-3\"",
    "price": "302.47",
    "category": "WATCHES",
    "description": "Japanese Automatic/Hand-Winding 200m Diver Style Watch 4.7 4.7 out of 5 stars    29 ratings | in Men's Wrist Watches by Orient",
    "image_url": "https://hallam-agency.com/static/products/67bc7197b7702.jpg"
  },
  {
    "id": "761",
    "name": "Autel Home Smart Electric Vehicle (EV) Charger",
    "price": "569.00",
    "category": "ELECTRONICS",
    "description": "Autel Home Smart Electric Vehicle (EV) Charger up to 50Amp, 240V, Indoor/Outdoor Car Charging Station with Level 2, Wi-Fi and Bluetooth Enabled EVSE, 25-Foot Cable,Hardwired",
    "image_url": "https://hallam-agency.com/static/products/67bc70d27768d.jpg"
  },
  {
    "id": "760",
    "name": "2022 Newest HP Reverb G2 Virtual Reality Headset",
    "price": "554.00",
    "category": "ELECTRONICS",
    "description": "2022 Newest HP Reverb G2 Virtual Reality Headset V2 Version",
    "image_url": "https://hallam-agency.com/static/products/67bc702b3a101.jpg"
  },
  {
    "id": "759",
    "name": "DPVR E4 VR Headsets.",
    "price": "599.99",
    "category": "ELECTRONICS",
    "description": "PCVR Headset with Controller, 3664x1920 Res, 116\u00b0 FOV, 120Hz Refresh Rate, Inside-Out 6 DoF Tracking, 280g Light Weight, Virtual Reality Headset for PC, Support SteamVR Games",
    "image_url": "https://hallam-agency.com/static/products/67bc6fef6aa47.jpg"
  },
  {
    "id": "758",
    "name": "Honeycomb Aeronautical Alpha",
    "price": "559.98",
    "category": "ELECTRONICS",
    "description": "Flight Controls Yoke with Throttle Quadrant and USB 3.0 Hub Bundle (3 Items)",
    "image_url": "https://hallam-agency.com/static/products/67bc6f858c9e6.jpg"
  },
  {
    "id": "757",
    "name": "Gin & Grace 14K Yellow Gold Natural Peridot",
    "price": "555.00",
    "category": "JEWELRIES",
    "description": "Pendant with Diamonds for women | Ethically, authentically & organically sourced (Round-cut) shaped Peridot hand-crafted jewelry for her | Peridot Necklace for women",
    "image_url": "https://hallam-agency.com/static/products/67bc6f3cdfa10.jpg"
  },
  {
    "id": "756",
    "name": "Kendra Scott Diamond Letter",
    "price": "600.00",
    "category": "JEWELRIES",
    "description": "Kendra Scott Diamond Letter A-Z Pendant Necklace, Fine Jewelry For Women",
    "image_url": "https://hallam-agency.com/static/products/67bc6eff1f42a.jpg"
  },
  {
    "id": "755",
    "name": "Gin & Grace 14K Yellow Gold Natural Zambian Emerald Earrings",
    "price": "590.00",
    "category": "JEWELRIES",
    "description": "Ethically, authentically & organically sourced Round-cut Emerald hand-crafted jewelry for her | Emerald Earrings for women",
    "image_url": "https://hallam-agency.com/static/products/67bc6ec435cc5.jpg"
  },
  {
    "id": "754",
    "name": "Gin & Grace 10K Rose Gold Genuine Morganite",
    "price": "562.00",
    "category": "JEWELRIES",
    "description": "Ring with Diamonds for women | Ethically, authentically & organically sourced (Cushion-cut) shaped Morganite hand-crafted jewelry for her | Morganite Ring for women",
    "image_url": "https://hallam-agency.com/static/products/67bc6e4f9b8b5.jpg"
  },
  {
    "id": "753",
    "name": "ZSEDP Chinese Retro Vintage Style Wooden",
    "price": "574.24",
    "category": "JEWELRIES",
    "description": "Jewelry Box Organizer Storage with Handle",
    "image_url": "https://hallam-agency.com/static/products/67bc6e20a15a9.jpg"
  },
  {
    "id": "752",
    "name": "HALSTON",
    "price": "535.50",
    "category": "APPAREL",
    "description": "HALSTON Women's Hasia Gown in Sequin",
    "image_url": "https://hallam-agency.com/static/products/67bc6df0ebe02.jpg"
  },
  {
    "id": "751",
    "name": "Luxe N",
    "price": "595.00",
    "category": "APPAREL",
    "description": "Theory Women's Os Zip Bomber.",
    "image_url": "https://hallam-agency.com/static/products/67bc6d9b9a1e2.jpg"
  },
  {
    "id": "750",
    "name": "Loeffler Randall",
    "price": "595.00",
    "category": "SHOES",
    "description": "Loeffler Randall Women's Collins Tall Shaft Boot with Crepe Sole",
    "image_url": "https://hallam-agency.com/static/products/67bc6d3de7372.jpg"
  },
  {
    "id": "749",
    "name": "Ariat Women's",
    "price": "559.95",
    "category": "SHOES",
    "description": "Round up D Toe Wingtip Western Cowboy Boot",
    "image_url": "https://hallam-agency.com/static/products/67bc6ceec3b66.jpg"
  },
  {
    "id": "748",
    "name": "Stuart Weitzman",
    "price": "565.25",
    "category": "SHOES",
    "description": "Stuart Weitzman Women's 75mm Stuart Stretch -5%",
    "image_url": "https://hallam-agency.com/static/products/67bc6cc09d78f.jpg"
  },
  {
    "id": "747",
    "name": "Buffet Warming Tray Hot Plate",
    "price": "871.05",
    "category": "ELECTRONICS",
    "description": "Adjustable Temperature Control, Party Chafing Dish, Electric Food Warmer for Kitchen, Dining Room (Black 16x11inch)",
    "image_url": "https://hallam-agency.com/static/products/67bc6c0dd78d5.jpg"
  },
  {
    "id": "746",
    "name": "fits BMW F15 X5 M-Sport 2014-2018 Carbon Fiber Front Chin.",
    "price": "816.29",
    "category": "ACCESSORIES",
    "description": "fits BMW F15 X5 M-Sport 2014-2018 Carbon Fiber Front Chin Spoiler Lip Splitters 3PCS/SET (Matt Black)",
    "image_url": "https://hallam-agency.com/static/products/67bc69af9cc54.jpg"
  },
  {
    "id": "745",
    "name": "Shykey Commercial Small Manual Coconut Opener.",
    "price": "815.92",
    "category": "ACCESSORIES",
    "description": "Coconut Green Hole Opener, Adjustable Coconut Opener Tool, Vertical Coconut Opener,A",
    "image_url": "https://hallam-agency.com/static/products/67bc690b7a1bb.jpg"
  },
  {
    "id": "744",
    "name": "Christmas Tree",
    "price": "826.48",
    "category": "FURNITURES",
    "description": "Holiday Decoration Artificial Christmas Tree Pine Needle Tree Premium Hinged Realistic Christm Christmas Tree (Green 4ft(1.2m)) Fashionable",
    "image_url": "https://hallam-agency.com/static/products/67bc68b5d1027.jpg"
  },
  {
    "id": "743",
    "name": "Stainless Steel Chafing Dishes",
    "price": "826.30",
    "category": "ACCESSORIES",
    "description": "with Lid for Parties, 9L Commercial Food Warmer for Buffet, Buffet Server with 3 Kind of Warming Tray for Holidays, Catering, Home Dinners",
    "image_url": "https://hallam-agency.com/static/products/67bc686f121bc.jpg"
  },
  {
    "id": "742",
    "name": "RAUGAJ Magnifiers.",
    "price": "858.40",
    "category": "ACCESSORIES",
    "description": "Magnifier with Light,4X 5X 6X Binocular High Magnifying Glasses for Surgery",
    "image_url": "https://hallam-agency.com/static/products/67bc6812a7fc0.jpg"
  },
  {
    "id": "741",
    "name": "Stainless Steel Food Dehydrator.",
    "price": "817.33",
    "category": "ELECTRONICS",
    "description": "Temperature Control - Programmable Timing, With 5 Trays, Fruit And Vegetable Herbs, Pet Food Dryer, 300W Mini Home",
    "image_url": "https://hallam-agency.com/static/products/67bc67d9dceca.jpg"
  },
  {
    "id": "740",
    "name": "MONSEG Metal Wine Holder Stemware Goblets.",
    "price": "825.04",
    "category": "ACCESSORIES",
    "description": "MONSEG Metal Wine Holder Stemware Goblets, Height Adjustable, Ceiling Mounted Hanging Wine Rack, Industrial Vintage Floating Shelf, for Kitchen/Bar/Restaurants (Size : 60cm) (60cm)",
    "image_url": "https://hallam-agency.com/static/products/67bc67a078213.jpg"
  },
  {
    "id": "739",
    "name": "JFGJL Sweeping Mopping Robot",
    "price": "832.78",
    "category": "ELECTRONICS",
    "description": "JFGJL Sweeping Mopping Robot for Home Auto Dust Sterilize Cyclone Suction Smart Planned",
    "image_url": "https://hallam-agency.com/static/products/67bc6702d0331.jpg"
  },
  {
    "id": "738",
    "name": "LIRUXUN Attendance Machine.",
    "price": "806.97",
    "category": "ELECTRONICS",
    "description": "LIRUXUN Attendance Machine Biological Fingerprint Pword Attendance Machine Employee Sign-in Recorder",
    "image_url": "https://hallam-agency.com/static/products/67bc6676c6a0b.jpg"
  },
  {
    "id": "737",
    "name": "Stainless Steel Jump Tester.",
    "price": "900.34",
    "category": "ACCESSORIES",
    "description": "Floor-standing Stand-alone Jump Measurement Tester Training Aid, Vertical Jump Trainer for Basketball Training",
    "image_url": "https://hallam-agency.com/static/products/67bc6618a31ab.jpg"
  },
  {
    "id": "736",
    "name": "Shykey countertop ice Machine  White",
    "price": "920.41",
    "category": "ELECTRONICS",
    "description": "Electric Portable Countertop Automatic Ice Maker, 55 lbs. Ice in 24 Hours, 9 Bullet Cubes in 6 Mins Countertop Ice Machine,White ice Maker Machine",
    "image_url": "https://hallam-agency.com/static/products/67bc65045fa6f.jpg"
  },
  {
    "id": "735",
    "name": "Shykey countertop ice Machine Automatic.",
    "price": "940.05",
    "category": "ELECTRONICS",
    "description": "Portable Electric Countertop Ice Maker Machine, 66 Pounds in 24 Hours, 10 Ice Cubes Ready in 6-8Minutes ice Maker Machine",
    "image_url": "https://hallam-agency.com/static/products/67bc642513524.jpg"
  },
  {
    "id": "734",
    "name": "NSKI Dental Shadowless LED.",
    "price": "999.99",
    "category": "ELECTRONICS",
    "description": "Lamp Exam Light 26 LEDs Medical LED Planting Lamp for Surgical Operation Color Temperature Adjustable 22mm Jiont",
    "image_url": "https://hallam-agency.com/static/products/67bc639ad0898.jpg"
  },
  {
    "id": "733",
    "name": "XYQSBY Gold Kitchen Bar Sink,",
    "price": "968.58",
    "category": "ACCESSORIES",
    "description": "Large Single Bowl Stainless Steel Kitchen Sink, Undermount/Drop in Workstation Sink with Faucet & Accessories (Size : 78cm-B)",
    "image_url": "https://hallam-agency.com/static/products/67bc62ed82a6e.jpg"
  },
  {
    "id": "732",
    "name": "LJFLI Without Heat Insert Electric Fireplace",
    "price": "946.99",
    "category": "FURNITURES",
    "description": "Household Waterproof Led Light Control with Remote 4 Levels Flame Brightness Adjustment",
    "image_url": "https://hallam-agency.com/static/products/67bc6262386df.jpg"
  },
  {
    "id": "731",
    "name": "MONSEG Garden Railings Hand Rails,",
    "price": "953.04",
    "category": "ACCESSORIES",
    "description": "U-Shaped Stairs Handrail Elderly Safety Grab Bar Non-Slip Support Poles, for Outdoor Home Banisters Decorative (20\u00d780cm)(Size:6pcs)",
    "image_url": "https://hallam-agency.com/static/products/67bc622c05a12.jpg"
  },
  {
    "id": "730",
    "name": "ELK Lighting 32232/6 Chandelier",
    "price": "984.33",
    "category": "ELECTRONICS",
    "description": "ELK Lighting 32232/6 Chandelier, One Size, Nickel",
    "image_url": "https://hallam-agency.com/static/products/67bc61e87c309.jpg"
  },
  {
    "id": "729",
    "name": "OEM Ferrari California RH External Rear View Mirror",
    "price": "965.71",
    "category": "ACCESSORIES",
    "description": "OEM Ferrari California RH External Rear View Mirror Glass for USA 81491400",
    "image_url": "https://hallam-agency.com/static/products/67bc61b208131.jpg"
  },
  {
    "id": "728",
    "name": "Diamonds 10K White Gold 2.50 Carat Real Diamond Engagement Ring",
    "price": "940.00",
    "category": "JEWELRIES",
    "description": "Wholesale Diamonds 10K White Gold 2.50 Carat Real Diamond Engagement Ring Wedding Ring Bridal Fine Diamond Jewelry (2.50 Carat, H-I Color, I1-SI2",
    "image_url": "https://hallam-agency.com/static/products/67bc617157ac8.jpg"
  },
  {
    "id": "727",
    "name": "Rheem",
    "price": "953.00",
    "category": "ELECTRONICS",
    "description": "Mid-Efficiency 8.4GPM Outdoor Natural Gas Tankless Water Heater",
    "image_url": "https://hallam-agency.com/static/products/67bc6109a262f.jpg"
  },
  {
    "id": "726",
    "name": "ZSQAW",
    "price": "908.94",
    "category": "WATCHES",
    "description": "Silver Mechanical Clock Decoration Study Bookshelf Living Room Sales Department Model Room Desktop Accessories",
    "image_url": "https://hallam-agency.com/static/products/67bc608fba8cb.jpg"
  },
  {
    "id": "725",
    "name": "XXXDXDP Simulation",
    "price": "948.14",
    "category": "FURNITURES",
    "description": "Flowers Minimalist Sales Department Living Room TV Cabinet Entrance Dining Table Decorative Ornaments",
    "image_url": "https://hallam-agency.com/static/products/67bc60590c649.jpg"
  },
  {
    "id": "724",
    "name": "N/A Rockery",
    "price": "924.00",
    "category": "FURNITURES",
    "description": "Ornament Living Room Bookcase Sales Department Soft Decoration Ornament",
    "image_url": "https://hallam-agency.com/static/products/67bc5fed4df2c.jpg"
  },
  {
    "id": "723",
    "name": "Enesco Edge Sculpture",
    "price": "999.95",
    "category": "ELECTRONICS",
    "description": "Elephant Head Bust Animal Figurine, 18.5 Inch, Brown",
    "image_url": "https://hallam-agency.com/static/products/67bc5f91f150b.jpg"
  },
  {
    "id": "722",
    "name": "Tjernlund",
    "price": "974.90",
    "category": "ELECTRONICS",
    "description": "Tjernlund SS1C Oil Side Wall Vent System",
    "image_url": "https://hallam-agency.com/static/products/67bc5f58de34d.jpg"
  },
  {
    "id": "721",
    "name": "Nikon",
    "price": "996.95",
    "category": "ELECTRONICS",
    "description": "COOLPIX P1000 16.7 Digital Camera with 3.2\" LCD, Black",
    "image_url": "https://hallam-agency.com/static/products/67bc5ec79f712.jpg"
  },
  {
    "id": "720",
    "name": "IDetect Quantum Edge ID Scanner",
    "price": "969.00",
    "category": "ELECTRONICS",
    "description": "IDetect Quantum Edge ID Scanner V1 - Drivers License and Passport Age Verification and Customer Management - Includes Handheld Scanner, Outer Carry Case, & Accessories - POS ID and Document Scanner 969.00",
    "image_url": "https://hallam-agency.com/static/products/67bc5e8110e1c.jpg"
  },
  {
    "id": "719",
    "name": "LJFLI Crystal Floor Lamp Table",
    "price": "915.99",
    "category": "ELECTRONICS",
    "description": "Lamp Warm Light European Style American Country Iron Retro Living Room Bedroom Dining Room Luxury",
    "image_url": "https://hallam-agency.com/static/products/67bc5dc20bb8c.jpg"
  },
  {
    "id": "718",
    "name": "Slushy Machine Maker",
    "price": "6,109.38",
    "category": "ELECTRONICS",
    "description": "15/30L Commercial Slushy Machine Maker, -3~-2\u2103 Slushie Maker Machine Ice Slush Frozen Juice Smoothie Drink Maker, CE/FCC/CCC (30L)",
    "image_url": "https://hallam-agency.com/static/products/67bc5d6b480d6.jpg"
  },
  {
    "id": "717",
    "name": "Sony Alpha 1",
    "price": "6,498.00",
    "category": "ELECTRONICS",
    "description": "Full-frame Interchangeable Lens Mirrorless Camera",
    "image_url": "https://hallam-agency.com/static/products/67bc5d2888143.jpg"
  },
  {
    "id": "716",
    "name": "ZHAOLEI Wood",
    "price": "6,889.40",
    "category": "FURNITURES",
    "description": "Tv Stand Storage Display Tv Stands Minimalistic Multifunctional Meuble Tv Home Furniture (Color : D, Size : 2190mm)",
    "image_url": "https://hallam-agency.com/static/products/67bc5cc137b25.jpg"
  },
  {
    "id": "715",
    "name": "XXXDXDP Adjustable",
    "price": "6,780.78",
    "category": "",
    "description": "XXXDXDP Adjustable Tv Stands Design Ornaments Wood Tv Cabinets Display Home Furniture Tv Cabinet",
    "image_url": "https://hallam-agency.com/static/products/67bc5c5a2833a.jpg"
  },
  {
    "id": "714",
    "name": "ZHYHSM-111 Desk Computer Desktop",
    "price": "6,286.00",
    "category": "FURNITURES",
    "description": "Combination Student Bedroom Writing Desk Scandinavian Study Table Without Chair (Color : D, Size : 100CM)",
    "image_url": "https://hallam-agency.com/static/products/67bc5bc201730.jpg"
  },
  {
    "id": "713",
    "name": "ZHYHSM-111",
    "price": "7,021.00",
    "category": "FURNITURES",
    "description": "Wooden Coating Hanger Shoe Standing Coat Racks Clothes Entrance Foot Racks Hall Space Saving Furniture",
    "image_url": "https://hallam-agency.com/static/products/67bc5b75248f1.jpg"
  },
  {
    "id": "712",
    "name": "MMLLZEL Sofa for Elderly Electric Lift Chair",
    "price": "6,780.78",
    "category": "FURNITURES",
    "description": "MMLLZEL Sofa for Elderly Electric Lift Chair with Heat Vibration Massage Living Room Recliner Power Armchair Home Furniture",
    "image_url": "https://hallam-agency.com/static/products/67bc5b1090503.jpg"
  },
  {
    "id": "711",
    "name": "Angara Natural Round Shape, Faceted-Cut Loose Blue Sapphire Gemstone For Ring | Pendant | Bracelet Jewelry",
    "price": "61309.00",
    "category": "JEWELRIES",
    "description": "ABOUT BLUE SAPPHIRE: Exuding a vivid and vibrant hue, blue sapphire is a gemstone that is hard to miss. Its rich symbolism, irresistible beauty and impressive durability make it one of the most sought-after gemstones ever. THE ROUND SHAPE: Round-shaped blue sapphires are classic and timeless, drawing attention with their perfect symmetry and elegant appeal. The round shape brings out the sparkle of the gem and adds to its overall allure.",
    "image_url": "https://hallam-agency.com/static/products/67bc1cf02ec74.jpeg"
  },
  {
    "id": "710",
    "name": "0.65Cts Fancy Intense Green Loose Diamond Natural Color Round Cut GIA Untreated",
    "price": "64449.00",
    "category": "JEWELRIES",
    "description": "Our diamonds are genuine, and their color is not heated or enhanced in any way. All our diamonds are purchased from no conflict zones. We use 18K gold and Platinum for all our jewelry. All the pictures on our store are the actual diamonds! Genuine colored diamond: This loose stone is a genuine colored diamond that has GIA certificate, the leading diamond grading authority. This ensures superior graded diamonds.",
    "image_url": "https://hallam-agency.com/static/products/67bc1c6a60eee.jpeg"
  },
  {
    "id": "709",
    "name": "Angara Classic Round Shape Lab-Grown Emerald Solitaire Pendant in Sterling Silver/14K Solid Gold/Platinum for Women | May Birthstone Jewelry for Her",
    "price": "62736.00",
    "category": "JEWELRIES",
    "description": "Emerald is the Birthstone for May and traditional gift for 20th, 35th and 55th wedding anniversaries. Features lab-grown Emerald with a total carat weight of 3.75 Ct. tw. Crafted in 14K Yellow Gold. 18 Inch Gold Chain included with Pendant. Perfect pendant necklace for women of all ages. Makes a great fine jewelry gift for a birthday, anniversary, wedding, engagement or any other occasion. Every item comes with a certificate of authenticity. All our items are packaged with care in appealing boxes with plush interiors. If you are not satisfied with your purchase, you can return it for a full refund as per Amazon Return Policy. Returns must be unworn and in the state that you received them.",
    "image_url": "https://hallam-agency.com/static/products/67bc1af448c7c.jpeg"
  },
  {
    "id": "708",
    "name": "0.42 Carat Fancy Intense Pink Color Natural Diamond Round Shape, SI2 Clarity, GIA Certified Fancy Gift Diamonds For Crafts Diamonds For Jewelry Making Handmade Jewelry Rare Gift For Her Real Diamonds",
    "price": "63899.00",
    "category": "JEWELRIES",
    "description": "0.42 Carat Fancy Intense Pink Color Natural Diamond Round Shape, SI2 Clarity, GIA Certified Fancy Gift Diamonds For Crafts Diamonds For Jewelry Making Handmade Jewelry Rare Gift For Her Real Diamonds",
    "image_url": "https://hallam-agency.com/static/products/67bc1a9e4e63a.jpeg"
  },
  {
    "id": "707",
    "name": "Amazon Collection IGI Certified Platinum Round-Cut Diamond Stud Earrings",
    "price": "66500.00",
    "category": "JEWELRIES",
    "description": "STYLE: Timeless and classical these IGI certified natural diamond round-cut diamond stud earrings are an everyday sensation, set in platinum with a minimum diamond quality of G-H color and VS2 clarity), these studs have a total carat weight of 4.00 which is the total carat weight for both studs each earring is half of the total carat weight",
    "image_url": "https://hallam-agency.com/static/products/67bc1a5e5eb94.jpeg"
  },
  {
    "id": "706",
    "name": "Gem Stone King 10K 2-Tone Gold Peach Morganite and White Diamond Pendant Necklace For Women (0.60 Cttw, Gemstone October Birthstone, Round 6MM, with 18 Inch Chain)",
    "price": "187.99",
    "category": "JEWELRIES",
    "description": "This pendant necklace features a captivating round 6mm peach morganite gemstone accented by white diamonds for added sparkle. Crafted in 10K two-tone gold, the design combines rose gold and white gold for a unique look. The necklace comes with an 18-inch chain, perfect for various necklines, and morganite is the birthstone for October, making it an ideal gift for those born in this month or anyone who appreciates its enchanting color.",
    "image_url": "https://hallam-agency.com/static/products/67bc1a09922a6.jpeg"
  },
  {
    "id": "705",
    "name": "NONNYL Real Tahitian Black Pearl Pendant Necklaces for Women & 11mm Round 18K Gold Plated 925 Sterling Silver - Fine Jewelry Gifts for Women Wife Mom Daughter",
    "price": "298.00",
    "category": "JEWELRIES",
    "description": "This streamlined pendant is crafted from 18K Gold Plated 925 sterling silver, featuring a Tahitian pearl necklace that makes for the ultimate jewelry piece. Perfect for Christmas, Mother's Day, birthdays, or any occasion, it ensures a smile on your loved one's face. Each Tahitian pearl necklace comes with official certification, and the pearls are imported from Tahiti. Surprise your loved ones with these gorgeous Tahitian pearl earrings, packaged in a beautiful gift box. Remember to handle pearls with care, as they can be damaged by chemicals and should be the last thing you put on and the first thing you take off when dressing. Store them in a well-made jewelry box for safekeeping.",
    "image_url": "https://hallam-agency.com/static/products/67bc0f05c394f.jpeg"
  },
  {
    "id": "704",
    "name": "Omega De Ville Automatic Men's Watch",
    "price": "2856.01",
    "category": "WATCHES",
    "description": "Lacquered Blue dial. Silver-tone stainless steel case with a blue alligator leather band. Automatic movement. 30 meters / 100 feet water resistance. Fixed bezel. Tang clasp. Case size 39.5 mm x 10.35 mm. Omega 424.13.40.20.03.003 De Ville Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc0ea1a98d1.jpeg"
  },
  {
    "id": "703",
    "name": "Omega Women's White Mother-Of-Pearl Dial Constellation Watch",
    "price": "7515.00",
    "category": "WATCHES",
    "description": "Solid Bezel: Fixed Bracelet: Stainless Steel/Yellow Gold Case: Stainless Steel/Yellow Gold Clasp: Deployant Clasp Dial: White Mother-of-Pearl/Diamond Dimensions: 27 mm mm Crystal:",
    "image_url": "https://hallam-agency.com/static/products/67bc0d78e0a34.jpeg"
  },
  {
    "id": "702",
    "name": "Apple Watch Series 9 [GPS 41mm] Smartwatch with Silver Aluminum Case with Storm Blue Sport Band S/M. Fitness Tracker, ECG Apps, Always-On Retina Display, Water Resistant",
    "price": "296.01",
    "category": "WATCHES",
    "description": "CARBON NEUTRAL \u2014 An aluminum Apple Watch Series 9 paired with the latest Sport Loop is carbon neutral. Learn more about Apple\u2019s commitment to the environment at apple.com/2030. WHY APPLE WATCH SERIES 9 \u2014 Your essential companion for a healthy life is now even more powerful. The S9 chip enables a superbright display and a magical new way to quickly and easily interact with your Apple Watch without touching the screen. Advanced health, safety, and activity features provide powerful insights and help when you need it. And redesigned apps in watchOS give you more information at a glance.",
    "image_url": "https://hallam-agency.com/static/products/67bc0cbabbf33.jpeg"
  },
  {
    "id": "701",
    "name": "Omega Seamaster Aqua Terra Diamond Women's Watch",
    "price": "7875.00",
    "category": "WATCHES",
    "description": "30.0 mm stainless steel case, domed scratch-resistant sapphire crystal with anti-reflective treatment on both sides, teak-grey dial with diamond hour markers, quartz Omega 1424 movement with date display and end of life indicator, approximately 20 months of power reserve, stainless steel bracelet. Water resistant to 150 m.",
    "image_url": "https://hallam-agency.com/static/products/67bc0c7af31c3.jpeg"
  },
  {
    "id": "700",
    "name": "Citizen Men's Eco-Drive Weekender Sport Casual Chronograph Rose Gold Stainless Steel Watch with Blue Leather Strap, Blue Dial (Model: CA4503-00L)",
    "price": "224.00",
    "category": "WATCHES",
    "description": "Men's luxury timepieces with technical advancements and a sporty style. 1/5 Second Chronograph Measures up to 60 Minutes, 12/24 Hour Time, Date Rose Gold-Tone Stainless Steel with Blue Leather Strap Mineral Crystal, Blue Dial Featuring our Eco-Drive technology \u2013 powered by light, any light. Never needs a battery. 100M Water Resistant and 5 Year Limited Warranty",
    "image_url": "https://hallam-agency.com/static/products/67bc0afdbeb10.jpeg"
  },
  {
    "id": "699",
    "name": "Hublot Spirit of Big Bang 18kt King Gold Diamond Mens Watch 601.OX.0183.LR.1104",
    "price": "46000.00",
    "category": "WATCHES",
    "description": "Deployment Clasp",
    "image_url": "https://hallam-agency.com/static/products/67bc0a19e1dde.jpeg"
  },
  {
    "id": "698",
    "name": "\u6d44\u96c5 Urushi Maki-e Watch Iznik-Style Arabesque",
    "price": "5115.00",
    "category": "WATCHES",
    "description": "We are an established clock-and-watch shop with a dealership agreement with Joboji Urushi Workshop. Combining the high-quality lacquer we obtain through our dealership with the technologies we have accumulated over more-than-30 years in the clock-and-watch business, we deliver beautiful urushi-lacquer clocks and watches from Japan to the entire world.",
    "image_url": "https://hallam-agency.com/static/products/67bc09c368178.jpeg"
  },
  {
    "id": "697",
    "name": "Chanel Black Code Coco Black Diamond Dial Ladies Steel and Ceramic Watch H5147",
    "price": "5472.00",
    "category": "WATCHES",
    "description": "Black Lacquered set with a sSngle Diamond dial. Silver-tone stainless steel case with a silver-tone steel and black (highly resistant) ceramic links band. Quartz movement. 30 meters / 100 feet water resistance. Fixed bezel. Mademoiselle Turnlock clasp. Case size 38.1 mm x 21.5 mm x 7.8 mm. Chanel H5147 Code Coco Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc098b74bf6.jpeg"
  },
  {
    "id": "696",
    "name": "Breitling Suprocean Heritage II Black Rose Gold Breitling Calibre 20 42 UB2010121B1S1",
    "price": "5600.00",
    "category": "WATCHES",
    "description": "Introducing the Breitling Superocean Heritage II B20 Automatic 42 UB2010121B1S1 men's watch. Featuring a polished stainless steel case with a scratch-resistant black ceramic bezel. Comes with a black rubber Aero Classic strap and luminescent hands and markers. Powered by the Breitling Caliber B20 automatic movement with a 70-hour power reserve. Protected by scratch-resistant sapphire crystal and water-resistant up to 200 meters. Swiss Made.",
    "image_url": "https://hallam-agency.com/static/products/67bc0959d4e99.jpeg"
  },
  {
    "id": "695",
    "name": "Omega Seamaster Planet Ocean 215.92.44.21.99.001",
    "price": "5850.00",
    "category": "WATCHES",
    "description": "Omega Seamaster Planet Ocean 215.92.44.21.99.001",
    "image_url": "https://hallam-agency.com/static/products/67bc0907e15c7.jpeg"
  },
  {
    "id": "694",
    "name": "Omega Seamaster Planet Ocean Automatic Men's Watch 215.30.44.21.01.001",
    "price": "5310.00",
    "category": "WATCHES",
    "description": "Black dial. Silver-tone stainless steel case with a silver-tone stainless steel band. Automatic movement. 600 meters / 2000 feet water resistance. Uni-directional Rotating Coin Edge bezel. Fold Over clasp. Case size 43.5 mm x 16.04 mm. Omega 215.30.44.21.01.001 Seamaster Planet Ocean Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc08bbb5af9.jpeg"
  },
  {
    "id": "693",
    "name": "Breitling Superocean Heritage II Chronograph Automatic Black Dial Men's Watch A13313121B1A1",
    "price": "5949.00",
    "category": "WATCHES",
    "description": "Black dial enhanced by luminous silver-tone arrow-shaped hands. Silver-tone stainless steel case with a silver-tone stainless steel mesh band. Automatic movement. 200 meters / 660 feet water resistance. Uni-directional Rotating bezel. Scratch Resistant Sapphire crystal. Solid caseback. Fold Over with Safety Release clasp. Screw Locked crown. Case size 44 mm x 15.65 mm. Band 22 mm / 20 mm x long. Breitling A13313121B1A1 Superocean Heritage II Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc07236ebb9.jpeg"
  },
  {
    "id": "692",
    "name": "Omega Seamaster Aqua Terra Chronometer Mens Watch 220.10.41.21.06.001",
    "price": "5130.00",
    "category": "WATCHES",
    "description": "Grey dial. Silver-tone stainless steel case with a silver-tone stainless steel band. Automatic movement. 150 meters / 500 feet water resistance. Fixed bezel. Fold Over with Push Button Release clasp. Case size 41 mm x 13.2 mm. Omega 220.10.41.21.06.001 Seamaster Aqua Terra Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc06a4a3aaa.jpeg"
  },
  {
    "id": "691",
    "name": "Omega Speedmaster Racing Automatic Chronograph Men's Watch",
    "price": "7605.00",
    "category": "WATCHES",
    "description": "Black dial. Silver-tone stainless steel case with a black leather band. Automatic movement. 50 meters / 165 feet water resistance. Fixed bezel. Deployment with Push Button Release clasp. Case size 44.25 mm. Omega 329.32.44.51.01.001 Speedmaster Racing Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc05b020fc4.jpeg"
  },
  {
    "id": "690",
    "name": "Rolex New Daytona 116505 Everose Gold Black 2019 Box/Paper/5YrWarranty #RL154 For Men",
    "price": "60000.00",
    "category": "WATCHES",
    "description": "Rolex Daytona Ref: 116505 w/ 40mm 18k Everose Gold and Black & Luminous hands and index hour markers w/ rose gold sub dials and scratch-resistant crystal sapphire and tachymeter bezel. The Watch comes with 4130 Automatic Movement w/ 48 Jewels and 72 hours. The Bracelet is 18k Everose Oyster w/ Oysterlock clasp. The Watch comes with Original Rolex Watch-box and COSC Certificate.",
    "image_url": "https://hallam-agency.com/static/products/67bc05417b8fa.jpeg"
  },
  {
    "id": "689",
    "name": "Gucci G-rame Quartz Green, Red and Blue Dial Ladies Watch YA147510",
    "price": "728.21",
    "category": "WATCHES",
    "description": "Green, Red and Blue dial. Silver-tone stainless steel case with a silver-tone stainless steel mesh band. Quartz movement. 30 meters / 100 feet water resistance. Fixed bezel. Fold Over Slip Through clasp. Case size 14 mm x 25 mm x 7 mm. Gucci YA147510 G-Frame Watch.",
    "image_url": "https://hallam-agency.com/static/products/67bc050c6a965.jpeg"
  },
  {
    "id": "688",
    "name": "Movado Women's BOLD Bangles Stainless Steel Watch with Sunray Dial, Silver/Gold/Pink (Model 3600194)",
    "price": "239.99",
    "category": "WATCHES",
    "description": "Movado BOLD brings innovation and modernity to timekeeping, embodying a fresh attitude. Women's Movado Bold Access features a resilient stainless steel case and mesh bracelet, complemented by a gold Museum dial with flat dot. Crafted with refined Swiss engineering, its quartz movement guarantees precise timekeeping with minimal upkeep. Exclusive styling includes K1 crystal, offering superior scratch and shatter resistance compared to standard mineral and sapphire crystals.",
    "image_url": "https://hallam-agency.com/static/products/67bc045b842a6.jpeg"
  },
  {
    "id": "687",
    "name": "Movado Bold Access Women's Stainless Steel Watch",
    "price": "595.00",
    "category": "WATCHES",
    "description": "Movado BOLD brings innovation and modernity to timekeeping, embodying a fresh attitude. Women's Movado Bold Access features a resilient stainless steel case and mesh bracelet, complemented by a gold Museum dial with flat dot. Crafted with refined Swiss engineering, its quartz movement guarantees precise timekeeping with minimal upkeep. Exclusive styling includes K1 crystal, offering superior scratch and shatter resistance compared to standard mineral and sapphire crystals.",
    "image_url": "https://hallam-agency.com/static/products/67bc04168cb45.jpeg"
  },
  {
    "id": "686",
    "name": "Rolex Submariner Hulk 116610LV stainless steel watch 40mm 2016",
    "price": "26500.00",
    "category": "WATCHES",
    "description": "Up for sale a Rolex Submariner 116610LV Green Hulk men's watch. The watch is in very good working and cosmetic condition, only with card. Features: Sweep second, date indication, bezel rotating Glass: Sapphire crystal Diameter: 40 mm Case material: Stainless steel Band material: Stainless steel Band color: Silver Display: Analog Movement: Automatic movement on Rolex with caliber 3135. Power reserve: 48 hours Number of Jewels: 31 jewels Year of Manufacture: 2016",
    "image_url": "https://hallam-agency.com/static/products/67bc03c7aae61.jpeg"
  },
  {
    "id": "685",
    "name": "Solid 14k Gold Heart Necklace for Women, Fine Gold Love Jewelry Gifts for Wife/Mother/Girlfriend, Birthday Pesent for Her, 16+2 Inch",
    "price": "219.00",
    "category": "JEWELRIES",
    "description": "SISGEM JEWELRY offers favorite pieces for every woman. With meticulous craftsmanship from material selection to production, each product is carefully designed and controlled. Expect each piece to carry a beautiful story, whether it's about the giver or the wearer. SISGEM jewelry aims to resonate with your heart every time you wear it, creating a beautiful story between you and her.",
    "image_url": "https://hallam-agency.com/static/products/67bc01a80bba9.jpeg"
  },
  {
    "id": "684",
    "name": "Iefil Mothers Day Gifts - 925 Sterling Silver Rose Heart Birthstone Necklace Anniversary Birthday Gifts Jewelry Christmas Mothers Day Gifts for Women Wife Girlfriend Mom",
    "price": "129.88",
    "category": "JEWELRIES",
    "description": "Unique and meaningful, this birthstone necklace is the perfect gift for the special women in your life. Engraved with \"I love you for always and forever,\" the heart pendant symbolizes your everlasting love. Crafted from 925 Sterling Silver, it's high-quality and won't fade or cause skin irritation. Comes with a beautiful PU gift box, ready for giving on Mother's Day, Valentine's Day, Christmas, Anniversary, or Birthday.",
    "image_url": "https://hallam-agency.com/static/products/67bc013a7b56c.jpeg"
  },
  {
    "id": "683",
    "name": "Denny&Dora Mens Cowhide Jacket Long Fur Coat Black Leather Jacket Double-Sided Mink Parkas Warm Winter Coats",
    "price": "5999.00",
    "category": "APPAREL",
    "description": "Shell: Imported Cowhide; Lining: American Mink Fur.Classic Lapel Design; Long Style; Business Casual Style.Single-Breasted With Leather Waist Belt Design Can Be Adjusted Loose, Stylish And Classic.The Classic Side Pockets Naturally Match The Clothes And Make Your Hands Feel Warm.Provide Customized.Give Yourself And Your Family The Best Winter Gift.",
    "image_url": "https://hallam-agency.com/static/products/67bc0019b17fd.jpeg"
  },
  {
    "id": "682",
    "name": "Chrome Hearts, Pre-Loved Vintage 5-Pocket Fleurknee Suede Pants",
    "price": "5410.00",
    "category": "APPAREL",
    "description": "100% Cotton Machine Wash Made in USA Condition: Pristine; Missing original tag, has original receipt of authenticity Dimensions (Measurements laid flat); Waist: 13.75in, Inseam: 32.5in, Leg Opening: 8.5in, Front Rise: 10.5in, Thigh: 9.75in",
    "image_url": "https://hallam-agency.com/static/products/67bbff5846529.jpeg"
  },
  {
    "id": "681",
    "name": "HALSTON Women's Joelle Gown in Fluid Crepe",
    "price": "495.00",
    "category": "APPAREL",
    "description": "One shoulder fluid crepe gown with drape detail and gold hardware",
    "image_url": "https://hallam-agency.com/static/products/67bbff17a3857.jpeg"
  },
  {
    "id": "680",
    "name": "HALSTON Women's Sweater Dress in Merino Wool",
    "price": "580.15",
    "category": "APPAREL",
    "description": "Discover the effortlessly elegant Amal Dress. Designed with an elongated cape overlay across the back\u2014striking the perfect balance of structure and flow. It\u2019s crafted with extrafine merino wool, giving its canvas an extremely soft texture and lightweight feel\u2014while maintaining its beautiful shape.",
    "image_url": "https://hallam-agency.com/static/products/67bbfee3bfe28.jpeg"
  },
  {
    "id": "679",
    "name": "Helly-Hansen Men's Alpha LIFAloft Jacket",
    "price": "537.40",
    "category": "APPAREL",
    "description": "This men's ski jacket boasts a sleek design with lightweight yet warm insulation, ideal for winter sports and activities. It features Helly Tech Professional technology for extreme waterproofing and breathability, perfect for harsh conditions. With PrimaLoft LIFALOFT insulation, LIFE POCKET, SKI FREE, and other convenient features, it's suitable for various winter pursuits like resort skiing, freeriding, and mountaineering. The regular fit allows for layering underneath without being too tight or too loose.",
    "image_url": "https://hallam-agency.com/static/products/67bbfe481e211.jpeg"
  },
  {
    "id": "678",
    "name": "Modern 36 Note 5 X 3 Photo Frame Musical Jewelry Box (012. Dark Eyes & Kalinka)",
    "price": "703.00",
    "category": "ACCESSORIES",
    "description": "Tune: 36 Note Movement (please see above for available song titles) Exterior: Sleek and modern style photo frame lid Picture frame: 5 x 3 -/ viewable: 4.5 x 2.5 Gorgeous hi-gloss Macassar finish Interior: White velvet throughout, 1 open compartment, 3 ring rolls Construction: Solid wood / Silver hardware throughout 7",
    "image_url": "https://hallam-agency.com/static/products/67bbfbc363621.jpg"
  },
  {
    "id": "677",
    "name": "Jordan Mens Sneaker",
    "price": "375.04",
    "category": "SHOES",
    "description": "Rubber sole",
    "image_url": "https://hallam-agency.com/static/products/Jordan_Mens_Sneaker.jpeg"
  },
  {
    "id": "676",
    "name": "Allen Edmonds Mens Courtside Lace Up Sneaker",
    "price": "300.00",
    "category": "SHOES",
    "description": "FlyForm removable insole provides enhanced support and shock absorption. Flexible and comfortable.",
    "image_url": "https://hallam-agency.com/static/products/Allen_Edmonds_Mens_Courtside_Lace_Up_Sneaker.jpeg"
  },
  {
    "id": "675",
    "name": "Royal Orb 1 Kg Kilo Silver Coin",
    "price": "16452.43",
    "category": "JEWELRIES",
    "description": "Royal Orb 1 Kg Kilo Silver Coin 25$ Samoa 2025",
    "image_url": "https://hallam-agency.com/static/products/Royal_Orb_1_Kg_Kilo_Silver_Coin_.jpg"
  },
  {
    "id": "674",
    "name": "Mobile Workstation",
    "price": "5421.99",
    "category": "ELECTRONICS",
    "description": "HP ZBook Fury G9 16",
    "image_url": "https://hallam-agency.com/static/products/Mobile_Workstation_.jpg"
  },
  {
    "id": "673",
    "name": "MSI CreatorPro X17 Laptop",
    "price": "5499.00",
    "category": "ELECTRONICS",
    "description": "MSI CreatorPro X17 Laptop: Intel Core i9-13980HX, RTX 5000 ADA, 17.3",
    "image_url": "https://hallam-agency.com/static/products/MSI_CreatorPro_X17_Laptop.jpg"
  },
  {
    "id": "672",
    "name": "HP ZBook Fury 15 G8 15.6",
    "price": "5379.00",
    "category": "ELECTRONICS",
    "description": "HP ZBook Fury 15 G8 15.6",
    "image_url": "https://hallam-agency.com/static/products/HP_ZBook_Fury_15_G8_15.6.jpg"
  },
  {
    "id": "671",
    "name": "WXBDD Sofa",
    "price": "5997.56",
    "category": "FURNITURES",
    "description": "WXBDD Sofa Side Nordic Small Cart Cream Wind Tea Table Movable Living Room Wheel Cabinet",
    "image_url": "https://hallam-agency.com/static/products/WXBDD_Sofa_.jpg"
  },
  {
    "id": "670",
    "name": "GPPZM Solid Wood Dressing Table",
    "price": "5211.60",
    "category": "FURNITURES",
    "description": "GPPZM Solid Wood Dressing Table Bedroom Small Apartment Slate Table Dressing Table (Color : D, Size : As Shown)",
    "image_url": "https://hallam-agency.com/static/products/GPPZM_Solid_Wood_Dressing_Table.jpg"
  },
  {
    "id": "669",
    "name": "Adjustable Bed",
    "price": "5250.00",
    "category": "FURNITURES",
    "description": "ZHYHSM-111 Adjustable Bed Base Upholstered Remote USB Queen Sleeping in A Recliner",
    "image_url": "https://hallam-agency.com/static/products/Adjustable_Bed_.jpg"
  },
  {
    "id": "668",
    "name": "Dining Sideboard Kitchen Cabinet",
    "price": "5278.88",
    "category": "FURNITURES",
    "description": "DLOETT Dining Sideboard Kitchen Cabinet Furniture Entrance Display Cabinet Showcase Living Room Slate Entrance Cabinet (Color : D, Size : 140cm)",
    "image_url": "https://hallam-agency.com/static/products/_Dining_Sideboard_Kitchen_Cabinet_.jpg"
  },
  {
    "id": "667",
    "name": "Folding Chairs All Weather",
    "price": "5199.99",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Patio Folding Chairs All Weather Pull Out Ottoman Coffee 5,199.99",
    "image_url": "https://hallam-agency.com/static/products/Folding_Chairs_All_Weather_.jpg"
  },
  {
    "id": "666",
    "name": "Two-Door Kitchen Storage Cabinet",
    "price": "5187.63",
    "category": "FURNITURES",
    "description": "QYXXSK Two-Door Kitchen Storage Cabinet Buffet Sideboard with Drawers Shelf Furniture",
    "image_url": "https://hallam-agency.com/static/products/Two-Door_Kitchen_Storage_Cabinet.jpg"
  },
  {
    "id": "665",
    "name": "Wooden Armrest Table",
    "price": "5190.00",
    "category": "FURNITURES",
    "description": "YTYZC 3PCS Patio Rattan Furniture Set Wooden Armrest Table Top Cushioned Deck",
    "image_url": "https://hallam-agency.com/static/products/Wooden_Armrest_Table.jpg"
  },
  {
    "id": "664",
    "name": "AFLHYJK 9 PCS Ratio Furniture Set",
    "price": "5181.60",
    "category": "FURNITURES",
    "description": "AFLHYJK 9 PCS Ratio Furniture Set W/42 Fire Pit Table & Coffee Table & Soft Seats White",
    "image_url": "https://hallam-agency.com/static/products/AFLHYJK_9_PCS_Ratio_Furniture_Set.jpg"
  },
  {
    "id": "663",
    "name": "Customized White Epoxy Table",
    "price": "5059.00",
    "category": "FURNITURES",
    "description": "Customized White Epoxy Table, Dining Table, Wood Resin Table, Coffee Table, River Sofa Table, Handcrafted Table, Home Interior Furniture (28.5",
    "image_url": "https://hallam-agency.com/static/products/Customized_White_Epoxy_Table.jpg"
  },
  {
    "id": "662",
    "name": "Combination Sofa Bed",
    "price": "5099.60",
    "category": "FURNITURES",
    "description": "JIMEOG Grey Combination Sofa Bed Easy to Assemble for Indoor Living Room, Bedroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/Combination_Sofa_Bed.jpg"
  },
  {
    "id": "661",
    "name": "Sectional Sofa Garden Gray Cushion",
    "price": "5040.00",
    "category": "FURNITURES",
    "description": "KUJYBG 7PCS Patio Rattan Furniture Set Sectional Sofa Garden Gray Cushion Enjoy Outdoor Leisure Time Outdoor Patio Furniture Set (Color : D)",
    "image_url": "https://hallam-agency.com/static/products/Sectional_Sofa_Garden_Gray_Cushion.jpg"
  },
  {
    "id": "660",
    "name": "Dining Table Set",
    "price": "5070.14",
    "category": "FURNITURES",
    "description": "FLOYINM 5 Piece Counter Height Dining Table Set Black Table and 4 Chairs Furniture in Beige",
    "image_url": "https://hallam-agency.com/static/products/Dining_Table_Set_.jpg"
  },
  {
    "id": "659",
    "name": "Patio Rattan Furniture Set",
    "price": "4941.60",
    "category": "FURNITURES",
    "description": "AFLHYJK 9PCS Patio Rattan Furniture Set Space Saving 42\u201d Fire Pit Table Cover Grey",
    "image_url": "https://hallam-agency.com/static/products/Fire_Pit_Table_Cover_Grey_.jpg"
  },
  {
    "id": "658",
    "name": "NauticalMart Leather Sofa",
    "price": "4999.00",
    "category": "FURNITURES",
    "description": "NauticalMart Leather Sofa with 3 Seats Aviator Aluminum Loveseat Sofa Home & Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/NauticalMart_Leather_Sofa_.jpg"
  },
  {
    "id": "657",
    "name": "Side Table Stalinite Small Tea Table",
    "price": "4983.90",
    "category": "FURNITURES",
    "description": "N/A and Side Table Stalinite Small Tea Table Square Creativity Tea Table Drawing Room Small Table Furniture (Color : D)",
    "image_url": "https://hallam-agency.com/static/products/Side_Table_Stalinite_Small_Tea_Table_.jpg"
  },
  {
    "id": "656",
    "name": "Height Adjustable Leather Recliner",
    "price": "4995.00",
    "category": "FURNITURES",
    "description": "LIRUXUN Height Adjustable Leather Recliner with Pull Out Stool Living Room Reclining Sofa Chair Armchair Furniture (Color : D, Size : M)",
    "image_url": "https://hallam-agency.com/static/products/Height_Adjustable_Leather_Recliner.jpg"
  },
  {
    "id": "655",
    "name": "otating Kitchen Bar Chairs",
    "price": "4882.61",
    "category": "FURNITURES",
    "description": "XXXDXDP Rotating Kitchen Bar Chairs Solid Wood Bar Stools Home Furniture Household Island High Bar Chair",
    "image_url": "https://hallam-agency.com/static/products/otating_Kitchen_Bar_Chairs_.jpg"
  },
  {
    "id": "654",
    "name": "yoo TV Cabinet Television Stands",
    "price": "4846.33",
    "category": "FURNITURES",
    "description": "yoo TV Cabinet Television Stands with Storage Retractable Rock Board TV Cabinet for Home Living Room Furniture Modern Minimalist Home Living Room TV Cabinet Combination with Side Table",
    "image_url": "https://hallam-agency.com/static/products/yoo_TV_Cabinet_Television_Stands.jpg"
  },
  {
    "id": "653",
    "name": "TJLSS Sofa Chair Furniture",
    "price": "4812.00",
    "category": "FURNITURES",
    "description": "TJLSS Sofa Chair Furniture Simple Leisure Living Room Sofa Chair (Color : D, Size : As Shown)",
    "image_url": "https://hallam-agency.com/static/products/TJLSS_Sofa_Chair_Furniture.jpg"
  },
  {
    "id": "652",
    "name": "DOUBA Floor Sofa Bed",
    "price": "4846.40",
    "category": "FURNITURES",
    "description": "DOUBA Floor Sofa Bed 5 Position Adjustable Lazy Sofa Furniture Living Room Reclining Folding Sofa Couch",
    "image_url": "https://hallam-agency.com/static/products/DOUBA_Floor_Sofa_Bed_.jpg"
  },
  {
    "id": "651",
    "name": "Window Table Small Tea Table",
    "price": "4795.52",
    "category": "FURNITURES",
    "description": "JYDQM Nordic Window Table Small Tea Table Tatami Simple Windowsill Low Table Bedroom Furniture Dressing Table with",
    "image_url": "https://hallam-agency.com/static/products/Window_Table_Small_Tea_Table_.jpg"
  },
  {
    "id": "650",
    "name": "Velvet Sofa Bed Easy to Assemble",
    "price": "4703.60",
    "category": "FURNITURES",
    "description": "JIMEOG Grey Velvet Sofa Bed Easy to Assemble Soft and Comfortable for Indoor Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/Velvet_Sofa_Bed_Easy_to_Assemble.jpg"
  },
  {
    "id": "648",
    "name": "Conversation Glass Table",
    "price": "4729.48",
    "category": "FURNITURES",
    "description": "ZHAOLEI 4PCS Patio Rattan Furniture Set Conversation Glass Table Top Cushioned Sofa Red",
    "image_url": "https://hallam-agency.com/static/products/Conversation_Glass_Table.jpg"
  },
  {
    "id": "647",
    "name": "Style Living Room Side Tables",
    "price": "4695.22",
    "category": "ACCESSORIES",
    "description": "XXXDXDP Style Living Room Side Tables Gold Tea-Table Sofa End-Table White and Black Side Coffee Table (Color : OneColor)",
    "image_url": "https://hallam-agency.com/static/products/Style_Living_Room_Side_Tables_.jpg"
  },
  {
    "id": "646",
    "name": "Assemble for Indoor Living Room Furniture",
    "price": "4659.60",
    "category": "FURNITURES",
    "description": "JIMEOG Velvet Sofa Bed Soft and Comfortable Durable Easy to Assemble for Indoor Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/Assemble_for_Indoor_Living_Room_Furniture_.jpg"
  },
  {
    "id": "645",
    "name": "JIMEOG Velvet Sofa Bed",
    "price": "4659.60",
    "category": "FURNITURES",
    "description": "JIMEOG Velvet Sofa Bed Soft and Comfortable Durable for Indoor Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/JIMEOG_Velvet_Sofa_Bed_.jpg"
  },
  {
    "id": "644",
    "name": "Nordic European Single Sofa Chair",
    "price": "4654.15",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Nordic European Single Sofa Chair Furniture Living Room Bedroom Backrest Balcony Leisure Sofa Chair (Color : Gray)",
    "image_url": "https://hallam-agency.com/static/products/_Nordic_European_Single_Sofa_Chair.jpg"
  },
  {
    "id": "643",
    "name": "ZHAOLEI 4PCS Patio Rattan Furniture",
    "price": "4676.28",
    "category": "FURNITURES",
    "description": "ZHAOLEI 4PCS Patio Rattan Furniture Set Sofa Table W/Storage Shelf Turquoise",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_4PCS_Patio_Rattan_Furniture_.jpg"
  },
  {
    "id": "642",
    "name": "Elliptical Solid Wood Floor Kang Table",
    "price": "4532.28",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Makes Tatami Rice Tea Table Japanese Elliptical Solid Wood Floor Kang Table Grass Makes Floating Window Small Tea Table (Color : Natural, Size : 58cm)",
    "image_url": "https://hallam-agency.com/static/products/Elliptical_Solid_Wood_Floor_Kang_Table.jpg"
  },
  {
    "id": "641",
    "name": "Style Slate Table Top",
    "price": "4597.54",
    "category": "FURNITURES",
    "description": "CZDYUF Metal Small Coffee Table Marble Style Slate Table Top Living Room Center Table Home Furniture Hall Home",
    "image_url": "https://hallam-agency.com/static/products/Style_Slate_Table_Top.jpg"
  },
  {
    "id": "640",
    "name": "Set Sectional Conversation Sofa",
    "price": "4569.88",
    "category": "FURNITURES",
    "description": "ZHAOLEI 5PCS Patio Rattan Furniture Set Sectional Conversation Sofa W/Coffee Table Red",
    "image_url": "https://hallam-agency.com/static/products/Set_Sectional_Conversation_Sofa.jpg"
  },
  {
    "id": "639",
    "name": "Loveseat Sofa with Pull-Out Bed",
    "price": "4518.80",
    "category": "FURNITURES",
    "description": "ZHYHSM-111 59.4",
    "image_url": "https://hallam-agency.com/static/products/Loveseat_Sofa_with_Pull-Out_Bed.jpg"
  },
  {
    "id": "638",
    "name": "Simple Bedroom Furniture",
    "price": "4482.32",
    "category": "FURNITURES",
    "description": "TBGFPO New Type of Combined Wardrobe Simple Bedroom Furniture Economic Assembly Wardrobe Storage Cabinet",
    "image_url": "https://hallam-agency.com/static/products/_Simple_Bedroom_Furniture.jpg"
  },
  {
    "id": "637",
    "name": "CZDYUF TV Cabinet Living Room Furniture",
    "price": "4500.00",
    "category": "FURNITURES",
    "description": "CZDYUF TV Cabinet Living Room Furniture Hollow Frame Design Apartment Villa High Foot Table TV Cabinet Coffee Table (Color : E, Size : As Shown)",
    "image_url": "https://hallam-agency.com/static/products/CZDYUF_TV_Cabinet_Living_Room_Furniture.jpg"
  },
  {
    "id": "636",
    "name": "Contracted Glass Tea Table",
    "price": "4496.15",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Acrylic Furniture Contracted Glass Tea Table Living Room Study Leisure Edge Vases Place",
    "image_url": "https://hallam-agency.com/static/products/_Contracted_Glass_Tea_Table_.jpg"
  },
  {
    "id": "635",
    "name": "ZJHYXYH Office Desk Computer",
    "price": "4413.11",
    "category": "FURNITURES",
    "description": "ZJHYXYH Office Desk Computer Desk Swivel Angle Multifunctional Desk White Office Furniture",
    "image_url": "https://hallam-agency.com/static/products/ZJHYXYH_Office_Desk_Computer.jpg"
  },
  {
    "id": "634",
    "name": "LED TV Stand Entertainment Center",
    "price": "4375.00",
    "category": "ACCESSORIES",
    "description": "ZHYHSM-111 LED TV Stand Entertainment Center LED Lights and Storage Drawers, Media Furniture for Living Room Bedroom (Color : OneColor)",
    "image_url": "https://hallam-agency.com/static/products/LED_TV_Stand_Entertainment_Center_.jpg"
  },
  {
    "id": "633",
    "name": "LLLY Living Room Shoe Changing Stools",
    "price": "4380.71",
    "category": "FURNITURES",
    "description": "LLLY Living Room Shoe Changing Stools Home Furniture Hallway Small Low Stool Bedroom Apartment Footstool",
    "image_url": "https://hallam-agency.com/static/products/LLLY_Living_Room_Shoe_Changing_Stools.jpg"
  },
  {
    "id": "632",
    "name": "Soft Velvet Long Bench Shoe Stools",
    "price": "4348.87",
    "category": "FURNITURES",
    "description": "XXXDXDP Soft Velvet Long Bench Shoe Stools for Home Living Room Furniture Dresser Chair Pouf Footstool Changing Stool",
    "image_url": "https://hallam-agency.com/static/products/Soft_Velvet_Long_Bench_Shoe_Stools_.jpg"
  },
  {
    "id": "631",
    "name": "SDGH 5 Piece Mid-Century Dining Table",
    "price": "4396.52",
    "category": "FURNITURES",
    "description": "SDGH 5 Piece Mid-Century Dining Table Set 4 Chairs with Wooden Legs Kitchen Furniture",
    "image_url": "https://hallam-agency.com/static/products/SDGH_5_Piece_Mid-Century_Dining_Table.jpg"
  },
  {
    "id": "630",
    "name": "Flash Furniture",
    "price": "4275.58",
    "category": "FURNITURES",
    "description": "Flash Furniture HERCULES Alon Series Black Leather Reception Configuration, 8 Pieces",
    "image_url": "https://hallam-agency.com/static/products/Flash_Furniture_.jpg"
  },
  {
    "id": "629",
    "name": "Patio Furniture Conversation Set",
    "price": "4296.68",
    "category": "FURNITURES",
    "description": "JIMEOG 4-Piece Wicker Patio Furniture Conversation Set, Beige",
    "image_url": "https://hallam-agency.com/static/products/Patio_Furniture_Conversation_Set.jpg"
  },
  {
    "id": "628",
    "name": "Reclining Folding Armchair Sofa",
    "price": "4195.80",
    "category": "FURNITURES",
    "description": "LIRUXUN Reclining Folding Armchair Sofa Low Swivel Chair Contemporary Swivel Arm Chair Home Living Room Furniture (Color : Blue with Stool, Size : 108x70x60cm)",
    "image_url": "https://hallam-agency.com/static/products/Reclining_Folding_Armchair_Sofa_.jpg"
  },
  {
    "id": "627",
    "name": "Twin Size Upholstered Daybed",
    "price": "4101.68",
    "category": "FURNITURES",
    "description": "ZSEDP Gray Twin Size Upholstered Daybed with Light and USB Port, Easy to Assemble for Indoor Bedroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/Twin_Size_Upholstered_Daybed.jpg"
  },
  {
    "id": "626",
    "name": "Patio Dining Furniture Set",
    "price": "4197.48",
    "category": "FURNITURES",
    "description": "ZHAOLEI 5PCS Patio Dining Furniture Set Stackable Chairs Armrest Square Table",
    "image_url": "https://hallam-agency.com/static/products/Patio_Dining_Furniture_Set.jpg"
  },
  {
    "id": "625",
    "name": "Bistro Furniture 3 pcs Ceramic Tiles",
    "price": "4198.75",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Bistro Furniture 3 pcs Ceramic Tiles Terracotta Decorative and Functional Garden Furniture Set",
    "image_url": "https://hallam-agency.com/static/products/Bistro_Furniture_3_pcs_Ceramic_Tiles.jpg"
  },
  {
    "id": "624",
    "name": "Foldable Single Sofa Bed",
    "price": "4060.00",
    "category": "FURNITURES",
    "description": "ZHYHSM-111 Foldable Single Sofa Bed Living Room Furniture Lounge Chair Daybed Folding Chaise Lounge Sofa",
    "image_url": "https://hallam-agency.com/static/products/Foldable_Single_Sofa_Bed_.jpg"
  },
  {
    "id": "623",
    "name": "LMMDDP Decorative Coffee Table",
    "price": "4080.00",
    "category": "FURNITURES",
    "description": "LMMDDP Decorative Coffee Table Living Room Coffee Table Eat Office Side Laptop Round Breakfast Home Furniture",
    "image_url": "https://hallam-agency.com/static/products/LMMDDP_Decorative_Coffee_Table_.jpg"
  },
  {
    "id": "622",
    "name": "Solid Wooden Floating Window Table",
    "price": "4058.39",
    "category": "FURNITURES",
    "description": "LLLY Japanese Style Furniture for Balcony Living Room Low Floor Rectangular Solid Wooden Floating Window Table",
    "image_url": "https://hallam-agency.com/static/products/Solid_Wooden_Floating_Window_Table.jpg"
  },
  {
    "id": "621",
    "name": "Basses Lounge Chair Sets Tv Stands",
    "price": "4032.00",
    "category": "FURNITURES",
    "description": "SMLJLQ Basses Lounge Chair Sets Tv Stands Living Room Center Table Home Furniture Cabinets Dining Tables",
    "image_url": "https://hallam-agency.com/static/products/Basses_Lounge_Chair_Sets_Tv_Stands_.jpg"
  },
  {
    "id": "620",
    "name": "Table Legs Foldable Natural Finish Furniture",
    "price": "3933.00",
    "category": "FURNITURES",
    "description": "LLLY Table Legs Foldable Natural Finish Furniture Small Living Room Folding Table Center Sofa Coffee Table (Color : Natural, Size : 120cm)",
    "image_url": "https://hallam-agency.com/static/products/Table_Legs_Foldable_Natural_Finish_Furniture_.jpg"
  },
  {
    "id": "619",
    "name": "Wood Bookshelf Minimalist Floor Book Shelf",
    "price": "3989.34",
    "category": "FURNITURES",
    "description": "ZHAOLEI Wood Bookshelf Minimalist Floor Book Shelf Design Shelves Swivel Bookcase Simple Furniture for Home (Color : D, Size : 130 * 40cm)",
    "image_url": "https://hallam-agency.com/static/products/Wood_Bookshelf_Minimalist_Floor_Book_Shelf_.jpg"
  },
  {
    "id": "618",
    "name": "Garden Furniture 4 Pcs with Cushions",
    "price": "3983.43",
    "category": "FURNITURES",
    "description": "XIEXIUIXA Garden Furniture 4 Pcs with Cushions Steel White Coffee Table with 5mm Thick Glass Table Top",
    "image_url": "https://hallam-agency.com/static/products/arden_Furniture_4_Pcs_with_Cushions_.jpg"
  },
  {
    "id": "617",
    "name": "Rotating Fabric Accent Chair",
    "price": "3862.80",
    "category": "",
    "description": "LIRUXUN Rotating Fabric Accent Chair Swivel Low Leisure Sofa Armchair for Living Room Bedroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/_Rotating_Fabric_Accent_Chair_.jpg"
  },
  {
    "id": "616",
    "name": "Height Adjustable Leather Recliner",
    "price": "3825.00",
    "category": "",
    "description": "XXXDXDP Height Adjustable Leather Recliner with Pull Out Stool Living Room Reclining Sofa Chair Armchair Furniture (Color : White-Patch Five-Pointed star4, Size : M)",
    "image_url": "https://hallam-agency.com/static/products/_Height_Adjustable_Leather_Recliner.jpg"
  },
  {
    "id": "615",
    "name": "Double Folding Sofa Bed",
    "price": "3853.44",
    "category": "",
    "description": "XIEXIUIXA 67\" Leather Multifunctional Double Folding Sofa Bed for Office for Indoor Livingroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/Double_Folding_Sofa_Bed.jpg"
  },
  {
    "id": "614",
    "name": "Backrest Adjustable Living Room Furniture",
    "price": "3825.00",
    "category": "FURNITURES",
    "description": "XXXDXDP Armchair Sofa 360 Degree Swivel Chair Backrest Adjustable Living Room Furniture Single Couch Arm Chair",
    "image_url": "https://hallam-agency.com/static/products/Backrest_Adjustable_Living_Room_Furniture.jpg"
  },
  {
    "id": "613",
    "name": "Adjustable Folding Floor Chair",
    "price": "3796.20",
    "category": "",
    "description": "LIRUXUN Living Room Furniture Comfy Chair Adjustable Folding Floor Chair Versatile Couch Sofa Lounger Bed for Bedroom",
    "image_url": "https://hallam-agency.com/static/products/Adjustable_Folding_Floor_Chair_.jpg"
  },
  {
    "id": "612",
    "name": "Twin Size Daybed",
    "price": "3735.60",
    "category": "",
    "description": "JIMEOG Grey 80.5\"x44.5\"x33.5\"Twin Size Daybed W/Twin Size Upholstered Tufted Sofa Bed Foriving Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/Twin_Size_Daybed_.jpg"
  },
  {
    "id": "611",
    "name": "Folding Single Sofa Chair",
    "price": "3733.20",
    "category": "FURNITURES",
    "description": "N/A Folding Single Sofa Chair Lounge Recliner Occasional Accent Chair for Living Room Furniture Floor",
    "image_url": "https://hallam-agency.com/static/products/Folding_Single_Sofa_Chair.jpg"
  },
  {
    "id": "610",
    "name": "LLLY Room Stool Home Furniture",
    "price": "3691.57",
    "category": "FURNITURES",
    "description": "LLLY Room Stool Home Furniture Low Stool Makeup Sitting Stools",
    "image_url": "https://hallam-agency.com/static/products/LLLY_Room_Stool_Home_Furniture.jpg"
  },
  {
    "id": "609",
    "name": "ZHAOLEI Solid Wood Bookshelf",
    "price": "3656.34",
    "category": "ACCESSORIES",
    "description": "ZHAOLEI Solid Wood Bookshelf for Living Room Furniture Minimalist Household Floor Book Shelf Light Swivel Bookcase (Color : D, Size : 135cm)",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_Solid_Wood_Bookshelf_.jpg"
  },
  {
    "id": "608",
    "name": "ZHAOLEI Bag Stand Standing Coat Rack",
    "price": "3652.34",
    "category": "ACCESSORIES",
    "description": "ZHAOLEI Bag Stand Standing Coat Rack Clothes Bedroom Floor Metal Hanger Storag Shelf Hanging Organizer Bedroom Furniture (Color : D, Size : As shown)",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_Bag_Stand_Standing_Coat_Rack.jpg"
  },
  {
    "id": "607",
    "name": "XIEXIUIXA Rocking Chair",
    "price": "3660.45",
    "category": "",
    "description": "XIEXIUIXA Rocking Chair Solid Teak Wood Armchair Garden Furniture Outdoor Indoor Leisure Seat Minimalist",
    "image_url": "https://hallam-agency.com/static/products/XIEXIUIXA_Rocking_Chair_.jpg"
  },
  {
    "id": "606",
    "name": "Design Floor-to-ceiling Coat Rack",
    "price": "3508.49",
    "category": "ACCESSORIES",
    "description": "ZHAOLEI Metal Coat Hanger Design Floor-to-ceiling Coat Rack Standing Bedroom Furniture Floor-to-ceiling Coat Hanger (Color : D, Size : As shown)",
    "image_url": "https://hallam-agency.com/static/products/Design_Floor-to-ceiling_Coat_Rack.jpg"
  },
  {
    "id": "605",
    "name": "ZHAOLEI 4-Piece Wicker Patio Furniture",
    "price": "3505.88",
    "category": "FURNITURES",
    "description": "ZHAOLEI 4-Piece Wicker Patio Furniture Conversation Set, Beige",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_4-Piece_Wicker_Patio_Furniture_.jpg"
  },
  {
    "id": "604",
    "name": "ZHAOLEI 5 PCS Patio Rattan Furniture Set",
    "price": "3559.08",
    "category": "",
    "description": "ZHAOLEI 5 PCS Patio Rattan Furniture Set Sofa Ottoman Table Cushioned Yard Red",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_5_PCS_Patio_Rattan_Furniture_Set.jpg"
  },
  {
    "id": "603",
    "name": "LMMDDP Wood Piano Table Console Bench",
    "price": "3570.00",
    "category": "",
    "description": "LMMDDP Wood Piano Table Console Bench Rectangle Antique Furniture Living Room Oriental Floor Low Tea Table Wooden",
    "image_url": "https://hallam-agency.com/static/products/LMMDDP_Wood_Piano_Table_Console_Bench.jpg"
  },
  {
    "id": "602",
    "name": "JYDQM Window Table Small Tea Table",
    "price": "3451.28",
    "category": "",
    "description": "JYDQM Window Table Small Tea Table Tatami Simple Windowsill Low Table Bedroom Furniture Dressing Table with",
    "image_url": "https://hallam-agency.com/static/products/JYDQM_Window_Table_Small_Tea_Table.jpg"
  },
  {
    "id": "601",
    "name": "Double Folding Sofa Bed for Office",
    "price": "3478.80",
    "category": "",
    "description": "ZHYHSM-111 67\" Leather Multifunctional Double Folding Sofa Bed for Office with Coffee Table for Indoor Livingroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/Double_Folding_Sofa_Bed_for_Office_.jpg"
  },
  {
    "id": "600",
    "name": "Mid Century Style Armchair Sofa Chair",
    "price": "3467.20",
    "category": "",
    "description": "LIRUXUN Mid Century Style Armchair Sofa Chair Legs Wooden Linen Upholstery Living Room Furniture Bedroom Arm Chair Accent Chair (Color : D)",
    "image_url": "https://hallam-agency.com/static/products/_Mid_Century_Style_Armchair_Sofa_Chair_.jpg"
  },
  {
    "id": "599",
    "name": "LLLY Small Tea Table",
    "price": "3387.90",
    "category": "FURNITURES",
    "description": "LLLY Small Tea Table Rectangle Retro Furniture Living Room Low Side Table Laptop (Color : E, Size : 70x45x30cm)",
    "image_url": "https://hallam-agency.com/static/products/LLLY_Small_Tea_Table_.jpg"
  },
  {
    "id": "598",
    "name": "LIRUXUN Home Wood Rocking Chair",
    "price": "3330.00",
    "category": "",
    "description": "LIRUXUN Home Wood Rocking Chair with Fabric Cushions Indoor Outdoor Furniture Gray",
    "image_url": "https://hallam-agency.com/static/products/LIRUXUN_Home_Wood_Rocking_Chair.jpg"
  },
  {
    "id": "597",
    "name": "Hooker Furniture Rhapsody",
    "price": "3425.00",
    "category": "",
    "description": "Hooker Furniture Rhapsody 72' 3-Door Credenza in Rustic Walnut 3,425.00",
    "image_url": "https://hallam-agency.com/static/products/Hooker_Furniture_Rhapsody_.jpg"
  },
  {
    "id": "596",
    "name": "Walnut 4-Pieces Bedroom Sets",
    "price": "3321.72",
    "category": "",
    "description": "Walnut 4-Pieces Bedroom Sets Queen Size Upholstered Platform Bed w/Two Nightstands and Storage Bench,for Indoor Bedroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/Walnut_4-Pieces_Bedroom_Sets_.jpg"
  },
  {
    "id": "595",
    "name": "Indoor Furniture Floor Table",
    "price": "3282.67",
    "category": "",
    "description": "XIEXIUIXA Vintage Indoor Furniture Floor Table Style Tatami Coffee/Tea Living Room Low Tea Table (Color : White-Patch Five-Pointed star4, Size : 100x40x30cm)",
    "image_url": "https://hallam-agency.com/static/products/_Indoor_Furniture_Floor_Table.jpg"
  },
  {
    "id": "594",
    "name": "XXXDXDP Accent Chair",
    "price": "3111.00",
    "category": "",
    "description": "XXXDXDP Accent Chair for Living Room Furniture Floor Folding Single Sofa Chair Lounge Recliner Occasional",
    "image_url": "https://hallam-agency.com/static/products/XXXDXDP_Accent_Chair_.jpg"
  },
  {
    "id": "593",
    "name": "ASUS ROG Flow Z13 Gaming Tablet",
    "price": "3299.99",
    "category": "",
    "description": "ASUS ROG Flow Z13 Gaming Tablet, 13.4\u201d 4K Display, RTX 3050 Ti, 12th Gen Intel Core i9, 16GB RAM, 1TB SSD, XG Mobile Dock (RTX 3080), Detachable RGB Keyboard, Stylus, Win11, GZ301ZE-XS94-B",
    "image_url": "https://hallam-agency.com/static/products/ASUS_ROG_Flow_Z13_Gaming_Tablet.jpg"
  },
  {
    "id": "592",
    "name": "Corsair Vengeance i7400 Series Gaming PC",
    "price": "3264.99",
    "category": "",
    "description": "Corsair Vengeance i7400 Series Gaming PC - Liquid Cooled Intel\u00ae Core\u2122 i7 13700K CPU - NVIDIA\u00ae GeForce RTX\u2122 4080 Graphics - 32GB Vengeance RGB DDR5 Memory,Black",
    "image_url": "https://hallam-agency.com/static/products/Corsair_Vengeance_i7400_Series_Gaming_PC.jpg"
  },
  {
    "id": "591",
    "name": "ASUS ROG Strix GA35 Gaming Desktop PC",
    "price": "3200.00",
    "category": "",
    "description": "ASUS ROG Strix GA35 Gaming Desktop PC, GeForce RTX 3090, AMD Ryzen 9 5900X, 32GB DDR4 RAM, 1TB PCIe SSD + 2TB HDD, Dual Hot-Swap SSD Bays, ROG Scope & Chakram, Windows 11 Professional, GA35DX-XH999",
    "image_url": "https://hallam-agency.com/static/products/ASUS_ROG_Strix_GA35_Gaming_Desktop_PC.jpg"
  },
  {
    "id": "590",
    "name": "Razer Blade 16 Gaming-Laptop",
    "price": "3199.90",
    "category": "",
    "description": "Razer Blade 16 Gaming-Laptop: NVIDIA GeForce RTX 4070 13th Gen Intel 24-Core i9 HX CPU 16\" Dual Mode Mini LED (4K UHD+ 120Hz & FHD+ 240Hz) 32GB-RAM1TB SSD Compact GaN-Charger Windows 11",
    "image_url": "https://hallam-agency.com/static/products/Razer_Blade_16_Gaming-Laptop.jpg"
  },
  {
    "id": "589",
    "name": "Lenovo Legion Pro Gaming Laptop",
    "price": "3149.95",
    "category": "",
    "description": "Lenovo Legion Pro 7i Gen 8 16\" Gaming Laptop (2023 Model) Intel Core i9-13900HX, NVIDIA GeForce RTX 4090, 32GB RAM, 2TB (1TB+1TB) NVMe SSD, 16.0\" IPS QHD+ 500 nits 240Hz, Windows 11 Home",
    "image_url": "https://hallam-agency.com/static/products/Lenovo_Legion_Pro_Gaming_Laptop.jpg"
  },
  {
    "id": "588",
    "name": "Dell Precision 5000 5820 Workstation",
    "price": "3028.77",
    "category": "",
    "description": "Dell Precision 5000 5820 Workstation - 1 x Intel Xeon Quad-core (4 Core) W-2225 4.10 GHz - 32 GB DDR4 SDRAM RAM - 1 TB HDD - 512 GB SSD - Tower",
    "image_url": "https://hallam-agency.com/static/products/Dell_Precision_5000_5820_Workstation_.jpg"
  },
  {
    "id": "587",
    "name": "Ultra Thin & Light Gaming Laptop",
    "price": "2999.00",
    "category": "",
    "description": "MSI Stealth GS77 17.3\" UHD 4K 120Hz Ultra Thin & Light Gaming Laptop: Intel Core i9-12900H RTX 3080 Ti 32GB DDR5 1TB NVMe SSD, USB-Type C, Thunderbolt 4, CNC Aluminum, Win11 Pro: Core Black 12UHS-040",
    "image_url": "https://hallam-agency.com/static/products/Ultra_Thin_&_Light_Gaming_Laptop.jpg"
  },
  {
    "id": "586",
    "name": "Skytech Prism II Gaming PC Desktop",
    "price": "2099.00",
    "category": "",
    "description": "Skytech Prism II Gaming PC Desktop \u2013 AMD Ryzen 9 5900X 3.7 GHz, RTX 3090 24G GDDR6X, 1TB NVME SSD, 16G DDR4 3200, 1000W Gold PSU, 360mm AIO, AC Wi-Fi, Windows 10 Home 64-bit",
    "image_url": "https://hallam-agency.com/static/products/Skytech_Prism_II_Gaming_PC_Desktop.jpg"
  },
  {
    "id": "585",
    "name": "Meritor R95510733 Air Sys Air Reservoir",
    "price": "3086.16",
    "category": "",
    "description": "Meritor R95510733 Air Sys Air Reservoir",
    "image_url": "https://hallam-agency.com/static/products/Meritor_R95510733_Air_Sys_Air_Reservoir_.jpg"
  },
  {
    "id": "584",
    "name": "Greenlee 5680-SC FIBER OPTIC TEST SET",
    "price": "2913.03",
    "category": "",
    "description": "Greenlee 5680-SC FIBER OPTIC TEST SET",
    "image_url": "https://hallam-agency.com/static/products/Greenlee_5680-SC_FIBER_OPTIC_TEST_SET_.jpg"
  },
  {
    "id": "583",
    "name": "Meritor Genuine Driveline Assembly",
    "price": "2951.03",
    "category": "",
    "description": "Meritor Genuine Driveline Assembly",
    "image_url": "https://hallam-agency.com/static/products/Meritor_Genuine_Driveline_Assembly_.jpg"
  },
  {
    "id": "582",
    "name": "Megger 230415TCAL AC High-Pot Tester",
    "price": "2755.54",
    "category": "",
    "description": "Megger 230415TCAL AC High-Pot Tester, 4kV Test Voltage, 12.3mA Current with a NIST-Traceable Calibration Certificate with Data",
    "image_url": "https://hallam-agency.com/static/products/Megger_230415TCAL_AC_High-Pot_Tester.jpg"
  },
  {
    "id": "581",
    "name": "Haldex R & R Tf1000 Comprsr",
    "price": "2836.87",
    "category": "",
    "description": "Haldex R & R Tf1000 Comprsr",
    "image_url": "https://hallam-agency.com/static/products/Haldex_R_&_R_Tf1000_Comprsr_.jpg"
  },
  {
    "id": "580",
    "name": "Digital Reporting Monitor with Wi-Fi",
    "price": "3047.42",
    "category": "",
    "description": "Ridgid 64943 CS6x VERSA Digital Reporting Monitor with Wi-Fi",
    "image_url": "https://hallam-agency.com/static/products/Digital_Reporting_Monitor_with_Wi-Fi_.jpg"
  },
  {
    "id": "579",
    "name": "LG 32EP950-B 32\u201d Ultrafine UHD",
    "price": "3000.00",
    "category": "",
    "description": "LG 32EP950-B 32\u201d Ultrafine UHD (3840 x 2160) OLED Pro Display with Adobe RBG 99% / DCI-P3 99%, VESA Display HDR 400 True Black, 1M:1 Contrast Ratio and Tilt/Height/Pivot Adjustable Stand \u2013 Black",
    "image_url": "https://hallam-agency.com/static/products/LG_32EP950-B_32\u201d_Ultrafine_UHD.jpg"
  },
  {
    "id": "578",
    "name": "Computer Monitor",
    "price": "2999.00",
    "category": "",
    "description": "ASUS ProArt Display 32\u201d 4K HDR Computer Monitor (PA32UCG-K) - UHD (3840 x 2160), Mini-LED IPS, 1600nits, 120Hz, 10-bit, Thunderbolt 3, HDMI2.1, w/Calibrator, Compatible With Laptop & Mac Monitor,Black",
    "image_url": "https://hallam-agency.com/static/products/Computer_Monitor_.jpg"
  },
  {
    "id": "577",
    "name": "Mobile Workstation",
    "price": "2839.00",
    "category": "",
    "description": "HP ZBook Studio G8 15.6\" Mobile Workstation - Full HD - 1920 x 1080 - Intel Core i7 11th Gen i7-11800H Octa-core (8 Core) 2.30 GHz - 16 GB Total RAM - 512 GB SSD",
    "image_url": "https://hallam-agency.com/static/products/Mobile_Workstation.jpg"
  },
  {
    "id": "576",
    "name": "All-in-One Controller",
    "price": "2700.00",
    "category": "",
    "description": "VX16S NovaStar All-in-One Controller (Condition: Used - Like New)",
    "image_url": "https://hallam-agency.com/static/products/All-in-One_Controller_.jpg"
  },
  {
    "id": "575",
    "name": "Electronic Road Groupset",
    "price": "2750.00",
    "category": "ELECTRONICS",
    "description": "SRAM RED eTap AXS Electronic Road Groupset - 2x, 12-Speed, HRD Brake/Shift Levers, Post Mount Disc Calipers, Front/Rear Derailleurs, D1",
    "image_url": "https://hallam-agency.com/static/products/_Electronic_Road_Groupset_.jpg"
  },
  {
    "id": "574",
    "name": "Bioptechs 060319-2-03 Fcs2 Chamber",
    "price": "2715.90",
    "category": "",
    "description": "Bioptechs 060319-2-03 Fcs2 Chamber",
    "image_url": "https://hallam-agency.com/static/products/Bioptechs_060319-2-03_Fcs2_Chamber_.jpg"
  },
  {
    "id": "573",
    "name": "Scubapro MK25T EVO",
    "price": "2759.00",
    "category": "",
    "description": "Scubapro MK25T EVO/S620 X-Ti Dive Regulator System, INT, Black",
    "image_url": "https://hallam-agency.com/static/products/Scubapro_MK25T_EVO.jpg"
  },
  {
    "id": "572",
    "name": "Kit with Memory",
    "price": "2600.04",
    "category": "",
    "description": "Testo 400563 4354 IAQ Kit with Memory RH/Temp/CO2/Barometric Pressure",
    "image_url": "https://hallam-agency.com/static/products/Kit_with_Memory.jpg"
  },
  {
    "id": "571",
    "name": "Kraft Garment Mailers",
    "price": "2572.26",
    "category": "",
    "description": "Box Partners 24 1/2 x 14 1/4 x 4 1/2",
    "image_url": "https://hallam-agency.com/static/products/Kraft_Garment_Mailers_.jpg"
  },
  {
    "id": "570",
    "name": "Greenlee INLP-KIT002 PRESS TOOL",
    "price": "2545.00",
    "category": "",
    "description": "Greenlee INLP-KIT002 PRESS TOOL,INLINE,BAT,120V CHR",
    "image_url": "https://hallam-agency.com/static/products/Greenlee_INLP-KIT002_PRESS_TOOL.jpg"
  },
  {
    "id": "569",
    "name": "Autel Robotics EVO",
    "price": "2500.00",
    "category": "",
    "description": "(Support Remote ID) Autel Robotics EVO 2 Pro V3: 2023 Newest EVO II Pro V3 Rugged Bundle, Son-y 1\" CMOS Sensor & 6K HDR Video, Moonlight Algorithm 2.0, Max. ISO 44000,12-Bit DNG, F2.8 - F11 Aperture, (Worth $759) 6.4\" Smart Controller SE, 15KM Image Transmission",
    "image_url": "https://hallam-agency.com/static/products/Autel_Robotics_EVO_.jpg"
  },
  {
    "id": "568",
    "name": "Multi-Functional Waterproof Drone",
    "price": "2498.00",
    "category": "",
    "description": "Swellpro SplashDrone 4 Multi-Functional Waterproof Drone with Swellpro GC3-S Waterproof 3-Axis Gimbal 4K Camera",
    "image_url": "https://hallam-agency.com/static/products/Multi-Functional_Waterproof_Drone.jpg"
  },
  {
    "id": "567",
    "name": "Oru Kayak Foldable Kayak Haven TT",
    "price": "2434.55",
    "category": "",
    "description": "Oru Kayak Foldable Kayak Haven TT | for 1 or 2 People - Stable, Durable, Lightweight - Lake and River Kayaks - Beginner, Intermediate - Size (Unfolded)",
    "image_url": "https://hallam-agency.com/static/products/Oru_Kayak_Foldable_Kayak_Haven_TT.jpg"
  },
  {
    "id": "566",
    "name": "Speed Tubular Wheelset",
    "price": "2490.00",
    "category": "",
    "description": "URSUS Wheels Miura T47 DARK Campagnolo 9/10/11 Speed Tubular Wheelset",
    "image_url": "https://hallam-agency.com/static/products/Speed_Tubular_Wheelset_.jpg"
  },
  {
    "id": "565",
    "name": "Electrode Kit",
    "price": "2201.47",
    "category": "",
    "description": "Mettler-Toledo 51302601 SG23-ELK -SevenGo Duo pH/Conductivity Meter, Electrode Kit",
    "image_url": "https://hallam-agency.com/static/products/Electrode_Kit_.jpg"
  },
  {
    "id": "564",
    "name": "Sub Set J99665",
    "price": "2257.12",
    "category": "",
    "description": "Sub Set J99665",
    "image_url": "https://hallam-agency.com/static/products/Sub_Set_J99665.jpg"
  },
  {
    "id": "563",
    "name": "Generator Insolated Service",
    "price": "2263.50",
    "category": "",
    "description": "Rational 87.00.416 Steam Generator Insolated Service, 36\" Height, 20\" Width, 20\" Length",
    "image_url": "https://hallam-agency.com/static/products/Generator_Insolated_Service.jpg"
  },
  {
    "id": "562",
    "name": "Uptivo Lightband Multi kit for 20 Units",
    "price": "2204.00",
    "category": "",
    "description": "Uptivo Lightband Multi kit for 20 Units",
    "image_url": "https://hallam-agency.com/static/products/Uptivo_Lightband_Multi_kit_for_20_Units_.jpg"
  },
  {
    "id": "561",
    "name": "allsun AN991 Intelligent Remote Control",
    "price": "2300.00",
    "category": "",
    "description": "allsun AN991 Intelligent Remote Control Raft Electric Life Buoy Sport Rescue Mobile Pontoon Portable Floating Platform Board",
    "image_url": "https://hallam-agency.com/static/products/allsun_AN991_Intelligent_Remote_Control.jpg"
  },
  {
    "id": "560",
    "name": "4 Pack of Motorola CP200d UHF Two Way Radios",
    "price": "2236.00",
    "category": "",
    "description": "4 Pack of Motorola CP200d UHF Two Way Radios",
    "image_url": "https://hallam-agency.com/static/products/4_Pack_of_Motorola_CP200d_UHF_Two_Way_Radios_.jpg"
  },
  {
    "id": "559",
    "name": "Enlaps Pack Tikee",
    "price": "2105.00",
    "category": "",
    "description": "Enlaps Pack Tikee 3 with Hard case - 4K Time Lapse Camera and Accessories",
    "image_url": "https://hallam-agency.com/static/products/Enlaps_Pack_Tikee.jpg"
  },
  {
    "id": "558",
    "name": "PMPN4184 6 Radio Charger",
    "price": "2200.00",
    "category": "",
    "description": "BPR40 Mag One by Motorola 6 Pack Pre-programmed UHF 4 Watt 8 Channel Two Way Radios with 1 PMPN4184 6 Radio Charger",
    "image_url": "https://hallam-agency.com/static/products/PMPN4184_6_Radio_Charger.jpg"
  },
  {
    "id": "557",
    "name": "Rothenberger Press Tool",
    "price": "2171.00",
    "category": "ACCESSORIES",
    "description": "Rothenberger Press Tool,Copper,19kN,4.0 Ah18VDC (1000001929)",
    "image_url": "https://hallam-agency.com/static/products/Rothenberger_Press_Tool.jpg"
  },
  {
    "id": "556",
    "name": "Katadyn KFT Expedition Water Filter , Silver",
    "price": "2199.95",
    "category": "ACCESSORIES",
    "description": "Katadyn KFT Expedition Water Filter , Silver",
    "image_url": "https://hallam-agency.com/static/products/Katadyn_KFT_Expedition_Water_Filter_,_Silver_.jpg"
  },
  {
    "id": "555",
    "name": "Motorola Multi Charger",
    "price": "2112.00",
    "category": "ELECTRONICS",
    "description": "Motorola RDU4100 6 Pack Bundle with Multi Charger",
    "image_url": "https://hallam-agency.com/static/products/Motorola_Multi_Charger_.jpg"
  },
  {
    "id": "554",
    "name": "Alto-Shaam Alto Shaam",
    "price": "2029.34",
    "category": "ACCESSORIES",
    "description": "Alto-Shaam Alto Shaam MO-33263 1 Phase 115V Motor",
    "image_url": "https://hallam-agency.com/static/products/Alto-Shaam_Alto_Shaam.jpg"
  },
  {
    "id": "553",
    "name": "Atomic Aquatics T3 Sealed, Black",
    "price": "2099.95",
    "category": "",
    "description": "Atomic Aquatics T3 Sealed, Black",
    "image_url": "https://hallam-agency.com/static/products/Atomic_Aquatics_T3_Sealed,_Black_.jpg"
  },
  {
    "id": "552",
    "name": "T3 Titanium Regulator",
    "price": "2099.95",
    "category": "ELECTRONICS",
    "description": "Huish Outdoors Atomic T3 Titanium Regulator",
    "image_url": "https://hallam-agency.com/static/products/T3_Titanium_Regulator_.jpg"
  },
  {
    "id": "551",
    "name": "Foldable Kayak Haven TT",
    "price": "2049.00",
    "category": "",
    "description": "Oru Kayak Foldable Kayak Haven TT | for 1 or 2 People - Stable, Durable, Lightweight - Lake and River Kayaks - Beginner, Intermediate - Size (Unfolded)",
    "image_url": "https://hallam-agency.com/static/products/_Foldable_Kayak_Haven_TT_.jpg"
  },
  {
    "id": "550",
    "name": "Sony REM NTWK CAM",
    "price": "8599.46",
    "category": "ELECTRONICS",
    "description": "Sony REM NTWK CAM Full HD 12X 2X POE+ PTZ",
    "image_url": "https://hallam-agency.com/static/products/Sony_REM_NTWK_CAM_.jpg"
  },
  {
    "id": "549",
    "name": "DZOFILM Cine 3-Lens Kit",
    "price": "23062.55",
    "category": "",
    "description": "DZOFILM Pictor Super35 Parfocal Cine 3-Lens Kit with 14-30mm, 22-55mm, 50-125mm T2.8 Lens for PL Mount and Canon EF, Black",
    "image_url": "https://hallam-agency.com/static/products/DZOFILM_Cine_3-Lens_Kit.jpg"
  },
  {
    "id": "548",
    "name": "Push Rod Pan Tilt Drain Sewer Pipe",
    "price": "7876.00",
    "category": "ACCESSORIES",
    "description": "GOWE CCTV Rotating Camera 100m Push Rod Pan Tilt Drain Sewer Pipe Video Inspection Camera Sensor Size:1/4",
    "image_url": "https://hallam-agency.com/static/products/_Push_Rod_Pan_Tilt_Drain_Sewer_Pipe_.jpg"
  },
  {
    "id": "547",
    "name": "Tight Buffered Cable w",
    "price": "7970.32",
    "category": "ACCESSORIES",
    "description": "Opti-Core Indoor/Outdoor Tight Buffered Cable w/Interlocking Armor",
    "image_url": "https://hallam-agency.com/static/products/Tight_Buffered_Cable_w.jpg"
  },
  {
    "id": "546",
    "name": "XEEN Lens",
    "price": "7880.00",
    "category": "ELECTRONICS",
    "description": "Rokinon XEEN CF 4 Lens Bundle for Canon EF",
    "image_url": "https://hallam-agency.com/static/products/XEEN_Lens.jpg"
  },
  {
    "id": "545",
    "name": "ZAC Fiber Laser Engraver EZCAD3.0",
    "price": "7799.00",
    "category": "ACCESSORIES",
    "description": "ZAC Fiber Laser Engraver EZCAD3.0 20W MOPA Fiber Laser Marking Engraving Machine Equiped 80mm Rotary Axis 110x110mm Opex Lens for Gold, Silver, Stainless Steel, Metals and More",
    "image_url": "https://hallam-agency.com/static/products/ZAC_Fiber_Laser_Engraver_EZCAD3.0_.jpg"
  },
  {
    "id": "544",
    "name": "SmallHD Ultra 5 Camera Monitor",
    "price": "7640.10",
    "category": "ELECTRONICS",
    "description": "SmallHD Ultra 5 Camera Monitor with Daylight-Viewable 5-Inch Touchscreen Display, Bundled with Teradek Bolt 6 LT 1500 Wireless Transmitter and Receiver Kit",
    "image_url": "https://hallam-agency.com/static/products/SmallHD_Ultra_5_Camera_Monitor.jpg"
  },
  {
    "id": "543",
    "name": "Rokinon XEEN CF 4 Lens",
    "price": "7780.00",
    "category": "ELECTRONICS",
    "description": "Rokinon XEEN CF 4 Lens Bundle for Sony E",
    "image_url": "https://hallam-agency.com/static/products/Rokinon_XEEN_CF_4_Lens.jpg"
  },
  {
    "id": "542",
    "name": "PTZOptics 3",
    "price": "7734.61",
    "category": "ELECTRONICS",
    "description": "PTZOptics 3 x Move 4K SDI/HDMI/USB/IP PTZ Camera with 30x Optical Zoom (White) (PT30X-4K-WH-G3) SuperJoy PTZ Camera Joystick Controller + 3 x Universal Wall Mount (White)",
    "image_url": "https://hallam-agency.com/static/products/PTZOptics_3_.jpg"
  },
  {
    "id": "541",
    "name": "Processor Controller",
    "price": "7621.00",
    "category": "ACCESSORIES",
    "description": "AB 5069-L320ERMS3 5380 Processor Controller Next Day Air Available",
    "image_url": "https://hallam-agency.com/static/products/Processor_Controller_.jpg"
  },
  {
    "id": "540",
    "name": "Box A06B-0257-B111",
    "price": "7547.50",
    "category": "ACCESSORIES",
    "description": "1Pcs New in Box A06B-0257-B111 with Warranty",
    "image_url": "https://hallam-agency.com/static/products/Box_A06B-0257-B111.jpg"
  },
  {
    "id": "539",
    "name": "PTZOptics 3 x Move 4K SDI",
    "price": "7516.00",
    "category": "ELECTRONICS",
    "description": "PTZOptics 3 x Move 4K SDI/HDMI/USB/IP PTZ Camera with 30x Optical Zoom (White) (PT30X-4K-WH-G3) PT-Joy-G4 Joystick Controller + 3 x Universal Wall Mount (White)",
    "image_url": "https://hallam-agency.com/static/products/PTZOptics_3_x_Move_4K_SDI.jpg"
  },
  {
    "id": "538",
    "name": "Canon EOS R5 C RF24-105mm F4 L",
    "price": "7477.00",
    "category": "ELECTRONICS",
    "description": "Canon EOS R5 C RF24-105mm F4 L is USM Lens Kit 8K/60P FF Sensor Pro Cinema/Photo Camera, RF Mount, Internal RAW, 8K HDMI RAW Out, 4K/2K Oversampling, Compact, Lightweight Design, Dual Pixel CMOS AF",
    "image_url": "https://hallam-agency.com/static/products/Canon_EOS_R5_C_RF24-105mm_F4_L_.jpg"
  },
  {
    "id": "537",
    "name": "Fujifilm GFX100 II",
    "price": "7499.00",
    "category": "ELECTRONICS",
    "description": "Fujifilm GFX100 II Mirrorless Medium Format Camera Body",
    "image_url": "https://hallam-agency.com/static/products/Fujifilm_GFX100_II.jpg"
  },
  {
    "id": "536",
    "name": "Canon EOS R5 Full",
    "price": "7498.00",
    "category": "ELECTRONICS",
    "description": "Canon EOS R5 Full-Frame Mirrorless Camera w/ RF24-105mm F4 L is USM Lens Kit - 8K Video, 45 Megapixel Full-Frame CMOS Sensor, DIGIC X Image Processor, Up to 12 fps Mechanical Shutter (Body + Lens)",
    "image_url": "https://hallam-agency.com/static/products/Canon_EOS_R5_Full.jpg"
  },
  {
    "id": "535",
    "name": "AUTOOL 3D Wheel Alignment Machine",
    "price": "7600.00",
    "category": "ACCESSORIES",
    "description": "AUTOOL 3D Wheel Alignment Machine Fully Automatic Tire Alignment System Wheel Aligner Balancing Tools",
    "image_url": "https://hallam-agency.com/static/products/AUTOOL_3D_Wheel_Alignment_Machine.jpg"
  },
  {
    "id": "534",
    "name": "XXXDXDP Household",
    "price": "7337.03",
    "category": "ACCESSORIES",
    "description": "XXXDXDP Household, 3 in 1 Pro Vacuums, Wet/Dry/Blower, Powerful Vacuums for Car, 20L, 20KPa",
    "image_url": "https://hallam-agency.com/static/products/XXXDXDP_Household.jpg"
  },
  {
    "id": "533",
    "name": "SEYFI Camping Chairs",
    "price": "7340.50",
    "category": "FURNITURES",
    "description": "SEYFI Camping Chairs, Computer Chair Office Home Swivel Massage Chair Lifting Adjustable Chair/B",
    "image_url": "https://hallam-agency.com/static/products/SEYFI_Camping_Chairs.jpg"
  },
  {
    "id": "532",
    "name": "YTYZC 3-Seat Sofa Cushioned Table",
    "price": "7200.00",
    "category": "FURNITURES",
    "description": "YTYZC 3-Seat Sofa Cushioned Table Garden Gray Suitable 3 PCS Patio Rattan Furniture Set for Poolside, Backyard and Garden, Etc",
    "image_url": "https://hallam-agency.com/static/products/YTYZC_3-Seat_Sofa_Cushioned_Table_.jpg"
  },
  {
    "id": "531",
    "name": "7PCS WYKDD",
    "price": "7209.18",
    "category": "FURNITURES",
    "description": "WYKDD 7PCS Patio Rattan Furniture Set Cushioned Loveseat Sofa Ottoman Table",
    "image_url": "https://hallam-agency.com/static/products/7PCS_WYKDD_.jpg"
  },
  {
    "id": "530",
    "name": "WYKDD 35.4",
    "price": "7216.80",
    "category": "ACCESSORIES",
    "description": "WYKDD 35.4",
    "image_url": "https://hallam-agency.com/static/products/WYKDD_35.4.jpg"
  },
  {
    "id": "529",
    "name": "WYKDD 4PCS",
    "price": "7180.00",
    "category": "FURNITURES",
    "description": "WYKDD 4PCS Patio Rattan Furniture Set Cushioned Chair Sofa Table Suitable for Patio, Porch, Garden and Balcony, etc (Color : E)",
    "image_url": "https://hallam-agency.com/static/products/WYKDD_4PCS_.jpg"
  },
  {
    "id": "528",
    "name": "ZHYHSM-111 Light Luxury",
    "price": "7159.46",
    "category": "",
    "description": "Change Shoes Stool Chair Sofa Round Stool with Metal Shoe Rack Shoe Organizer Shoe-Shelf Furniture (Color : E, Size : 43 * 35CM)",
    "image_url": "https://hallam-agency.com/static/products/ZHYHSM-111_Light_Luxury.jpg"
  },
  {
    "id": "527",
    "name": "CZDYUF Dressing Table Table LED",
    "price": "7140.00",
    "category": "",
    "description": "CZDYUF Dressing Table Table LED Home Bedroom Dressing Table Density Board Dressing Table with Furniture",
    "image_url": "https://hallam-agency.com/static/products/CZDYUF_Dressing_Table_Table_LED.jpg"
  },
  {
    "id": "526",
    "name": "ZHYHSM-111 4-Piece V-Shaped Seats Set",
    "price": "7014.80",
    "category": "",
    "description": "ZHYHSM-111 4-Piece V-Shaped Seats Set, Solid Wood Outdoor Sofa, Garden Furniture, Outdoor Seating, Black and Gray",
    "image_url": "https://hallam-agency.com/static/products/ZHYHSM-111_4-Piece_V-Shaped_Seats_Set.jpg"
  },
  {
    "id": "525",
    "name": "ZHYHSM-111 Wooden Coating Hanger",
    "price": "7021.00",
    "category": "",
    "description": "ZHYHSM-111 Wooden Coating Hanger Shoe Standing Coat Racks Clothes Entrance Foot Racks Hall Space Saving Furniture",
    "image_url": "https://hallam-agency.com/static/products/ZHYHSM-111_Wooden_Coating_Hanger.jpg"
  },
  {
    "id": "524",
    "name": "GHGHF TV Media Console",
    "price": "6590.16",
    "category": "",
    "description": "GHGHF TV Media Console Television Entertainment Stands Cabinet Table ShelfRecycled Teak and Steel 47.2\"x11.8\"x15.7\"",
    "image_url": "https://hallam-agency.com/static/products/GHGHF_TV_Media_Console_.jpg"
  },
  {
    "id": "523",
    "name": "ZSEDP 5 PCS",
    "price": "6958.08",
    "category": "FURNITURES",
    "description": "ZSEDP 5 PCS Patio Rattan Furniture Set 30",
    "image_url": "https://hallam-agency.com/static/products/ZSEDP_5_PCS.jpg"
  },
  {
    "id": "522",
    "name": "MMLLZEL Sofa",
    "price": "6780.78",
    "category": "",
    "description": "MMLLZEL Sofa for Elderly Electric Lift Chair with Heat Vibration Massage Living Room Recliner Power Armchair Home Furniture",
    "image_url": "https://hallam-agency.com/static/products/MMLLZEL_Sofa.jpg"
  },
  {
    "id": "521",
    "name": "JFGJL Dressing Table",
    "price": "6749.03",
    "category": "",
    "description": "JFGJL Dressing Table Bedroom Furniture Small Dressing Vanity Golden Princess Dressing Table",
    "image_url": "https://hallam-agency.com/static/products/JFGJL_Dressing_Table_.jpg"
  },
  {
    "id": "520",
    "name": "CHUNYU Sofa Set",
    "price": "6927.60",
    "category": "",
    "description": "CHUNYU Sofa Set, Living Room, Cut Velvet upholstered, Low Back, Two Person Sofa and Three Person Sofa, Scroll arm Sofa (Color : D, Size : As Shown)",
    "image_url": "https://hallam-agency.com/static/products/CHUNYU_Sofa_Set.jpg"
  },
  {
    "id": "519",
    "name": "ZLXDP Simple Wood Corner",
    "price": "6401.04",
    "category": "",
    "description": "ZLXDP Simple Wood Corner TV Stand Cabinet Table Living Room Cabinets Storage Cabinet TV Stand Cabinet Home Furniture",
    "image_url": "https://hallam-agency.com/static/products/ZLXDP_Simple_Wood_Corner_.jpg"
  },
  {
    "id": "518",
    "name": "JFUYJK Sofa",
    "price": "6464.70",
    "category": "",
    "description": "JFUYJK Sofa with Pull Out Bed Convertible Easy to Assemble Soft and Comfortable for Indoor Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/JFUYJK_Sofa.jpg"
  },
  {
    "id": "517",
    "name": "LLLY Nordic Makeup Stool",
    "price": "6214.55",
    "category": "",
    "description": "LLLY Nordic Makeup Stool Change The Footstool at The Door Home Minimalist Long Sofa Stool Creative Low Stools Furniture (Color : E, Size : 43 * 43 * 43CM)",
    "image_url": "https://hallam-agency.com/static/products/LLLY_Nordic_Makeup_Stool.jpg"
  },
  {
    "id": "516",
    "name": "ZHYHSM-111 Desk Computer Desktop",
    "price": "6286.00",
    "category": "",
    "description": "ZHYHSM-111 Desk Computer Desktop Combination Student Bedroom Writing Desk Scandinavian Study Table Without Chair (Color : D, Size : 100CM)",
    "image_url": "https://hallam-agency.com/static/products/ZHYHSM-111_Desk_Computer_Desktop.jpg"
  },
  {
    "id": "515",
    "name": "YHTPIX Black Home Furniture",
    "price": "6573.48",
    "category": "",
    "description": "YHTPIX Black Home Furniture Leather Square Arm Sofa Living Room Hotel Leisure Small Apartment",
    "image_url": "https://hallam-agency.com/static/products/YHTPIX_Black_Home_Furniture.jpg"
  },
  {
    "id": "514",
    "name": "XXXDXDP Adjustable Tv Stands",
    "price": "6793.20",
    "category": "",
    "description": "XXXDXDP Adjustable Tv Stands Design Ornaments Wood Tv Cabinets Display Home Furniture Tv Cabinet",
    "image_url": "https://hallam-agency.com/static/products/XXXDXDP_Adjustable_Tv_Stands_.jpg"
  },
  {
    "id": "513",
    "name": "NauticalMart 2 Seater Sofa Aviator",
    "price": "6489.00",
    "category": "",
    "description": "NauticalMart 2 Seater Sofa Aviator Design Aluminum & Leather Aviator Couch for Living Room & Bedroom, Loveseat Furniture",
    "image_url": "https://hallam-agency.com/static/products/NauticalMart_2_Seater_Sofa_Aviator_.jpg"
  },
  {
    "id": "512",
    "name": "ZHAOLEI 7PCS",
    "price": "6751.08",
    "category": "FURNITURES",
    "description": "ZHAOLEI 7PCS Patio Rattan Furniture Set Sectional Sofa Garden Turquoise Cushion",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_7PCS.jpg"
  },
  {
    "id": "511",
    "name": "Convertible Sectional Sofa Sleeper",
    "price": "6598.80",
    "category": "",
    "description": "ZHYHSM-111 Convertible Sectional Sofa Sleeper, Right Facing L-Shaped Sofa Counch for Living Room- Chaise for Living Room Furniture",
    "image_url": "https://hallam-agency.com/static/products/Convertible_Sectional_Sofa_Sleeper.jpg"
  },
  {
    "id": "510",
    "name": "ZHAOLEI Wood Tv Stand Storage",
    "price": "6889.40",
    "category": "",
    "description": "ZHAOLEI Wood Tv Stand Storage Display Tv Stands Minimalistic Multifunctional Meuble Tv Home Furniture (Color : D, Size : 2190mm)",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_Wood_Tv_Stand_Storage.jpg"
  },
  {
    "id": "509",
    "name": "Living Room Storage Racks Shoe",
    "price": "6827.60",
    "category": "SHOES",
    "description": "ZHYHSM-111 Living Room Storage Racks Shoe Stools Save Space Hall Furniture Balcony Vertical Entrance Shoe Racks",
    "image_url": "https://hallam-agency.com/static/products/Living_Room_Storage_Racks_Shoe.jpg"
  },
  {
    "id": "508",
    "name": "YHTPIX Home Furniture Leather",
    "price": "6573.48",
    "category": "FURNITURES",
    "description": "YHTPIX Home Furniture Leather Square Arm Sofa Small Apartment Living Room Hotel Leisure",
    "image_url": "https://hallam-agency.com/static/products/YHTPIX_Home_Furniture_Leather.jpg"
  },
  {
    "id": "507",
    "name": "ZHYHSM Grey Combination Sofa Bed",
    "price": "6026.80",
    "category": "FURNITURES",
    "description": "ZHYHSM-111 Grey Combination Sofa Bed Easy to Assemble for Indoor Living Room, Bedroom Furniture",
    "image_url": "https://hallam-agency.com/static/products/ZHYHSM_Grey_Combination_Sofa_Bed.jpg"
  },
  {
    "id": "506",
    "name": "Tv Stand Design Drawer",
    "price": "6706.50",
    "category": "FURNITURES",
    "description": "XXXDXDP Tv Stand Design Drawer Adjustable Storage Tv Stands Furniture Adjustable Tv Stands Home Furniture",
    "image_url": "https://hallam-agency.com/static/products/Tv_Stand_Design_Drawer_.jpg"
  },
  {
    "id": "505",
    "name": "ZHAOLEI Blue 4-Piece",
    "price": "6165.88",
    "category": "FURNITURES",
    "description": "ZHAOLEI Blue 4-Piece Rattan Patio Furniture Set,Sunbed with Adjustable Sun Canopy, Sectional Sofa",
    "image_url": "https://hallam-agency.com/static/products/ZHAOLEI_Blue_4-Piece_.jpg"
  },
  {
    "id": "504",
    "name": "XXXDXDP TV Stand for TVs",
    "price": "6324.00",
    "category": "ELECTRONICS",
    "description": "XXXDXDP TV Stand for TVs Up To 88 Inches Including Fireplace Heating Living Room Furniture TV Stand",
    "image_url": "https://hallam-agency.com/static/products/XXXDXDP_TV_Stand_for_TVs.jpg"
  },
  {
    "id": "503",
    "name": "oft Ice Cream Machine",
    "price": "6112.47",
    "category": "ELECTRONICS",
    "description": "18L/H Commercial Soft Ice Cream Machine, 1200W Slushy Ice Cream Machine Professional with LED Display, 3 Flavors, CE/FCC/CCC/PSE",
    "image_url": "https://hallam-agency.com/static/products/oft_Ice_Cream_Machine.jpg"
  },
  {
    "id": "502",
    "name": "Aqua Creek Spa",
    "price": "6371.51",
    "category": "ACCESSORIES",
    "description": "Aqua Creek Spa Lift Ultra Pool Lift Chair for Elevated Pools and Spas No Anchor",
    "image_url": "https://hallam-agency.com/static/products/Aqua_Creek_Spa.jpg"
  },
  {
    "id": "501",
    "name": "Sony Alpha",
    "price": "6489.87",
    "category": "ELECTRONICS",
    "description": "Sony Alpha 1 Full-frame Interchangeable Lens Mirrorless Camera",
    "image_url": "https://hallam-agency.com/static/products/Sony_Alpha_.jpg"
  },
  {
    "id": "500",
    "name": "Commercial Slushy Machine Maker",
    "price": "6109.38",
    "category": "ELECTRONICS",
    "description": "15/30L Commercial Slushy Machine Maker, -3~-2\u2103 Slushie Maker Machine Ice Slush Frozen Juice Smoothie Drink Maker, CE/FCC/CCC (30L)",
    "image_url": "https://hallam-agency.com/static/products/_Commercial_Slushy_Machine_Maker.jpg"
  },
  {
    "id": "499",
    "name": "wo Way Radios",
    "price": "2236.00",
    "category": "ELECTRONICS",
    "description": "4 Pack of Motorola CP200d UHF Two Way Radios",
    "image_url": "https://hallam-agency.com/static/products/wo_Way_Radios.jpg"
  },
  {
    "id": "498",
    "name": "360RIZE 3 360 video rig",
    "price": "1902.00",
    "category": "ELECTRONICS",
    "description": "360RIZE 3 360 video rig for GO-PRO action cameras",
    "image_url": "https://hallam-agency.com/static/products/360RIZE_3_360_video_rig.jpg"
  },
  {
    "id": "497",
    "name": "Apex H.K. Porter 1780T Cylinder",
    "price": "1831.12",
    "category": "",
    "description": "Apex H.K. Porter 1780T Cylinder/Cutter Head Assembly Includes 1752 Cylinder and 1713T Cutter Head",
    "image_url": "https://hallam-agency.com/static/products/Apex_H.K._Porter_1780T_Cylinder.jpg"
  },
  {
    "id": "496",
    "name": "Hardgear White Swan G6 Tent",
    "price": "1796.00",
    "category": "",
    "description": "Hardgear White Swan G6 Tent",
    "image_url": "https://hallam-agency.com/static/products/Hardgear_White_Swan_G6_Tent_.jpg"
  },
  {
    "id": "495",
    "name": "Sipromac 033-0038 Microprocessor",
    "price": "1838.99",
    "category": "",
    "description": "Sipromac 033-0038 Microprocessor, Mc-40 Sensor Va",
    "image_url": "https://hallam-agency.com/static/products/Sipromac_033-0038_Microprocessor.jpg"
  },
  {
    "id": "494",
    "name": "Oru Kayak Foldable Kayak Bay ST",
    "price": "1982.00",
    "category": "",
    "description": "Oru Kayak Foldable Kayak Bay ST | Stable, Durable, Lightweight - Lake, River, and Ocean Kayaks - Intermediate - Size (Unfolded)",
    "image_url": "https://hallam-agency.com/static/products/Oru_Kayak_Foldable_Kayak_Bay_ST_.jpg"
  },
  {
    "id": "493",
    "name": "AQUAGLIDE Rockit Jr",
    "price": "1999.99",
    "category": "",
    "description": "AQUAGLIDE Rockit Jr. - Water Rocker - Summer Water Toy, Multicolor",
    "image_url": "https://hallam-agency.com/static/products/AQUAGLIDE_Rockit_Jr.jpg"
  },
  {
    "id": "492",
    "name": "Shearwater Nerd 2 Dive Computer",
    "price": "1725.00",
    "category": "ACCESSORIES",
    "description": "Shearwater Nerd 2 Dive Computer",
    "image_url": "https://hallam-agency.com/static/products/Shearwater_Nerd_2_Dive_Computer.jpg"
  },
  {
    "id": "491",
    "name": "Diving Regulator System",
    "price": "1729.00",
    "category": "",
    "description": "SCUBAPRO MK25 EVO/A700 Carbon BT Diving Regulator System, DIN",
    "image_url": "https://hallam-agency.com/static/products/Diving_Regulator_System.jpg"
  },
  {
    "id": "490",
    "name": "Nuevo HGEM302 Artemis Chair",
    "price": "1946.48",
    "category": "FURNITURES",
    "description": "Nuevo HGEM302 Artemis Chair",
    "image_url": "https://hallam-agency.com/static/products/Nuevo_HGEM302_Artemis_Chair_.jpg"
  },
  {
    "id": "489",
    "name": "Panduit FXTRP7N7NANM014",
    "price": "1987.54",
    "category": "",
    "description": "Panduit FXTRP7N7NANM014",
    "image_url": "https://hallam-agency.com/static/products/Panduit_FXTRP7N7NANM014.jpg"
  },
  {
    "id": "488",
    "name": "Injection High Pressure Fuel Pump",
    "price": "1938.50",
    "category": "",
    "description": "Delphi HM10085 Direct Injection High Pressure Fuel Pump, 1 Pack",
    "image_url": "https://hallam-agency.com/static/products/Injection_High_Pressure_Fuel_Pump.jpg"
  },
  {
    "id": "487",
    "name": "Beige Storage Cabinet",
    "price": "1948.82",
    "category": "",
    "description": "Beige Storage Cabinet W/36 Ivory Bins",
    "image_url": "https://hallam-agency.com/static/products/Beige_Storage_Cabinet_.jpg"
  },
  {
    "id": "486",
    "name": "J Modern Gigi Round Table",
    "price": "1906.77",
    "category": "",
    "description": "Statements by J Modern Gigi Round Table w/4 Curved Chairs Bistro Dining Set, Gold, White, Black",
    "image_url": "https://hallam-agency.com/static/products/J_Modern_Gigi_Round_Table_.jpg"
  },
  {
    "id": "485",
    "name": "White Side Table",
    "price": "1808.77",
    "category": "",
    "description": "Artissance 32\" Round Catania Distressed White Side Table",
    "image_url": "https://hallam-agency.com/static/products/White_Side_Table.jpg"
  },
  {
    "id": "484",
    "name": "Kohler Hardware KIT",
    "price": "1702.68",
    "category": "",
    "description": "Kohler Hardware KIT",
    "image_url": "https://hallam-agency.com/static/products/Kohler_Hardware_KIT.jpg"
  },
  {
    "id": "483",
    "name": "Ultra Dominator Carburetor Brand",
    "price": "1655.95",
    "category": "WATCHES",
    "description": "Holley 0-80906HB 1150 CFM Gen 3 Ultra Dominator Carburetor Brand",
    "image_url": "https://hallam-agency.com/static/products/Ultra_Dominator_Carburetor_Brand.jpg"
  },
  {
    "id": "482",
    "name": "Direct Fit Catalytic Converter",
    "price": "1641.00",
    "category": "",
    "description": "MagnaFlow 452416 Direct Fit Catalytic Converter (CARB compliant) Visit the MagnaFlow Exhaust Products",
    "image_url": "https://hallam-agency.com/static/products/Direct_Fit_Catalytic_Converter_.jpg"
  },
  {
    "id": "481",
    "name": "K&N 100-8503",
    "price": "1699.99",
    "category": "",
    "description": "K&N 100-8503 Composite NHRA Scoop",
    "image_url": "https://hallam-agency.com/static/products/K&N_100-8503.jpg"
  },
  {
    "id": "480",
    "name": "Free Flow Axle-Back Exhaust",
    "price": "1634.55",
    "category": "",
    "description": "Dinan D660-0012-BLK Free Flow Axle-Back Exhaust - Compatible with 2007-2011 BMW 335i/335xi",
    "image_url": "https://hallam-agency.com/static/products/Free_Flow_Axle-Back_Exhaust.jpg"
  },
  {
    "id": "479",
    "name": "Silver Mechanical Clock",
    "price": "908.94",
    "category": "",
    "description": "ZSQAW Silver Mechanical Clock Decoration Study Bookshelf Living Room Sales Department Model Room Desktop Accessories",
    "image_url": "https://hallam-agency.com/static/products/Silver_Mechanical_Clock.jpg"
  },
  {
    "id": "478",
    "name": "Rockery Ornament Living Room",
    "price": "924.00",
    "category": "",
    "description": "N/A Rockery Ornament Living Room Bookcase Sales Department Soft Decoration Ornament",
    "image_url": "https://hallam-agency.com/static/products/Rockery_Ornament_Living_Room.jpg"
  },
  {
    "id": "477",
    "name": "LJFLI Crystal Floor Lamp Table lamp",
    "price": "915.99",
    "category": "",
    "description": "LJFLI Crystal Floor Lamp Table lamp Warm Light European Style American Country Iron Retro Living Room Bedroom Dining Room Luxury",
    "image_url": "https://hallam-agency.com/static/products/LJFLI_Crystal_Floor_Lamp_Table_lamp_.jpg"
  },
  {
    "id": "476",
    "name": "IDetect Quantum Edge ID Scanner V1",
    "price": "969.00",
    "category": "",
    "description": "IDetect Quantum Edge ID Scanner V1 - Drivers License and Passport Age Verification and Customer Management - Includes Handheld Scanner, Outer Carry Case, & Accessories - POS ID and Document Scanner",
    "image_url": "https://hallam-agency.com/static/products/IDetect_Quantum_Edge_ID_Scanner_V1.jpg"
  },
  {
    "id": "475",
    "name": "Nikon COOLPIX P1000 16.7",
    "price": "996.95",
    "category": "",
    "description": "Nikon COOLPIX P1000 16.7 Digital Camera with 3.2\" LCD, Black",
    "image_url": "https://hallam-agency.com/static/products/Nikon_COOLPIX_P1000_16.7.jpg"
  },
  {
    "id": "474",
    "name": "Extendable Folding Table",
    "price": "915.31",
    "category": "",
    "description": "Extendable Folding Table, Drop Leaf Dining Table, Round Edge Wood Table, Save Space, Portable Computer Desk Study Desk, for Dining Room Study-120 * 70 * 75cm",
    "image_url": "https://hallam-agency.com/static/products/Extendable_Folding_Table.jpg"
  },
  {
    "id": "473",
    "name": "Tjernlund SS1C",
    "price": "974.90",
    "category": "",
    "description": "Tjernlund SS1C Oil Side Wall Vent System",
    "image_url": "https://hallam-agency.com/static/products/Tjernlund_SS1C.jpg"
  },
  {
    "id": "472",
    "name": "Enesco Edge Sculpture",
    "price": "999.95",
    "category": "",
    "description": "Enesco Edge Sculpture Elephant Head Bust Animal Figurine, 18.5 Inch, Brown",
    "image_url": "https://hallam-agency.com/static/products/Enesco_Edge_Sculpture.jpg"
  },
  {
    "id": "471",
    "name": "XXXDXDP Simulation of Flowers",
    "price": "948.14",
    "category": "ACCESSORIES",
    "description": "XXXDXDP Simulation of Flowers Minimalist Sales Department Living Room TV Cabinet Entrance Dining Table Decorative Ornaments",
    "image_url": "https://hallam-agency.com/static/products/XXXDXDP_Simulation_of_Flowers_.jpg"
  },
  {
    "id": "470",
    "name": "Rheem Mid-Efficiency 8.4GPM",
    "price": "953.00",
    "category": "",
    "description": "Rheem Mid-Efficiency 8.4GPM Outdoor Natural Gas Tankless Water Heater",
    "image_url": "https://hallam-agency.com/static/products/Rheem_Mid-Efficiency_8.4GPM.jpg"
  },
  {
    "id": "469",
    "name": "Diamond",
    "price": "940.00",
    "category": "",
    "description": "Wholesale Diamonds 10K White Gold 2.50 Carat Real Diamond Engagement Ring Wedding Ring Bridal Fine Diamond Jewelry (2.50 Carat, H-I Color, I1-SI2",
    "image_url": "https://hallam-agency.com/static/products/Diamond.jpg"
  },
  {
    "id": "468",
    "name": "External Rear View Mirror Glass",
    "price": "965.71",
    "category": "",
    "description": "OEM Ferrari California RH External Rear View Mirror Glass for USA 81491400",
    "image_url": "https://hallam-agency.com/static/products/External_Rear_View_Mirror_Glass.jpg"
  },
  {
    "id": "467",
    "name": "LK Lighting Chandelie",
    "price": "984.33",
    "category": "",
    "description": "ELK Lighting 32232/6 Chandelier, One Size, Nickel",
    "image_url": "https://hallam-agency.com/static/products/LK_Lighting_Chandelie.jpg"
  },
  {
    "id": "466",
    "name": "MONSEG Garden Railings Hand Rails",
    "price": "953.04",
    "category": "",
    "description": "MONSEG Garden Railings Hand Rails, U-Shaped Stairs Handrail Elderly Safety Grab Bar Non-Slip Support Poles, for Outdoor Home Banisters Decorative (20\u00d780cm)(Size:6pcs)",
    "image_url": "https://hallam-agency.com/static/products/MONSEG_Garden_Railings_Hand_Rails.jpg"
  },
  {
    "id": "465",
    "name": "LJFLI Without Heat Insert Electric Fireplace",
    "price": "946.99",
    "category": "ELECTRONICS",
    "description": "LJFLI Without Heat Insert Electric Fireplace Household Waterproof Led Light Control with Remote 4 Levels Flame Brightness Adjustment",
    "image_url": "https://hallam-agency.com/static/products/LJFLI_Without_Heat_Insert_Electric_Fireplace.jpg"
  },
  {
    "id": "464",
    "name": "XYQSBY Gold Kitchen Bar Sink",
    "price": "968.58",
    "category": "",
    "description": "XYQSBY Gold Kitchen Bar Sink, Large Single Bowl Stainless Steel Kitchen Sink, Undermount/Drop in Workstation Sink with Faucet & Accessories (Size : 78cm-B)",
    "image_url": "https://hallam-agency.com/static/products/XYQSBY_Gold_Kitchen_Bar_Sink.jpg"
  },
  {
    "id": "463",
    "name": "NSKI Dental Shadowless LED",
    "price": "999.99",
    "category": "",
    "description": "NSKI Dental Shadowless LED Lamp Exam Light 26 LEDs Medical LED Planting Lamp for Surgical Operation Color Temperature Adjustable 22mm Jiont",
    "image_url": "https://hallam-agency.com/static/products/NSKI_Dental_Shadowless_LED.jpg"
  },
  {
    "id": "462",
    "name": "Electric Countertop Ice Maker",
    "price": "940.05",
    "category": "ELECTRONICS",
    "description": "Shykey countertop ice Machine Automatic Portable Electric Countertop Ice Maker Machine, 66 Pounds in 24 Hours, 10 Ice Cubes Ready in 6-8Minutes ice Maker Machine",
    "image_url": "https://hallam-agency.com/static/products/Electric_Countertop_Ice_Maker_.jpg"
  },
  {
    "id": "461",
    "name": "Shykey countertop ice Machine",
    "price": "920.41",
    "category": "",
    "description": "Shykey countertop ice Machine Electric Portable Countertop Automatic Ice Maker, 55 lbs. Ice in 24 Hours, 9 Bullet Cubes in 6 Mins Countertop Ice Machine,White ice Maker Machine",
    "image_url": "https://hallam-agency.com/static/products/Shykey_countertop_ice_Machine_.jpg"
  },
  {
    "id": "460",
    "name": "Stainless Steel Jump Tester",
    "price": "900.34",
    "category": "ACCESSORIES",
    "description": "Stainless Steel Jump Tester, Floor-standing Stand-alone Jump Measurement Tester Training Aid, Vertical Jump Trainer for Basketball Training",
    "image_url": "https://hallam-agency.com/static/products/Stainless_Steel_Jump_Tester.jpg"
  },
  {
    "id": "459",
    "name": "LIRUXUN Attendance Machine",
    "price": "806.97",
    "category": "",
    "description": "LIRUXUN Attendance Machine Biological Fingerprint Pword Attendance Machine Employee Sign-in Recorder",
    "image_url": "https://hallam-agency.com/static/products/LIRUXUN_Attendance_Machine.jpg"
  },
  {
    "id": "458",
    "name": "MONSEG Wine Rack Wine",
    "price": "846.77",
    "category": "",
    "description": "MONSEG Wine Rack Wine Rack Ceiling Wine Racks,Bar,Restaurant,Hanging,Wine Glass Rack,European Retro Iron Wine Glass Hanging Rack Goblet Holder Shelf for Kitchen/Bar/Restaurant,Black,80 35 12Cm (Bla",
    "image_url": "https://hallam-agency.com/static/products/MONSEG_Wine_Rack_Wine.jpg"
  },
  {
    "id": "457",
    "name": "JFGJL Sweeping Mopping Robot",
    "price": "832.78",
    "category": "",
    "description": "JFGJL Sweeping Mopping Robot for Home Auto Dust Sterilize Cyclone Suction Smart Planned",
    "image_url": "https://hallam-agency.com/static/products/JFGJL_Sweeping_Mopping_Robot_.jpg"
  },
  {
    "id": "456",
    "name": "MONSEG Metal Wine Holder",
    "price": "825.04",
    "category": "",
    "description": "MONSEG Metal Wine Holder Stemware Goblets, Height Adjustable, Ceiling Mounted Hanging Wine Rack, Industrial Vintage Floating Shelf, for Kitchen/Bar/Restaurants (Size : 60cm) (60cm)",
    "image_url": "https://hallam-agency.com/static/products/MONSEG_Metal_Wine_Holder_.jpg"
  },
  {
    "id": "455",
    "name": "Stainless Steel Food Dehydrator",
    "price": "817.33",
    "category": "",
    "description": "Stainless Steel Food Dehydrator, Temperature Control - Programmable Timing, With 5 Trays, Fruit And Vegetable Herbs, Pet Food Dryer, 300W Mini Home",
    "image_url": "https://hallam-agency.com/static/products/Stainless_Steel_Food_Dehydrator.jpg"
  },
  {
    "id": "454",
    "name": "RAUGAJ Magnifiers",
    "price": "858.40",
    "category": "",
    "description": "RAUGAJ Magnifiers, Magnifier with Light,4X 5X 6X Binocular High Magnifying Glasses for Surgery",
    "image_url": "https://hallam-agency.com/static/products/RAUGAJ_Magnifiers.jpg"
  },
  {
    "id": "453",
    "name": "Stainless Steel Chafing Dishes with Lid",
    "price": "826.30",
    "category": "",
    "description": "Stainless Steel Chafing Dishes with Lid for Parties, 9L Commercial Food Warmer for Buffet, Buffet Server with 3 Kind of Warming Tray for Holidays, Catering, Home Dinners",
    "image_url": "https://hallam-agency.com/static/products/Stainless_Steel_Chafing_Dishes_with_Lid_.jpg"
  },
  {
    "id": "452",
    "name": "Christmas Tree",
    "price": "826.48",
    "category": "",
    "description": "Christmas Tree Holiday Decoration Artificial Christmas Tree Pine Needle Tree Premium Hinged Realistic Christm Christmas Tree (Green 4ft(1.2m)) Fashionable",
    "image_url": "https://hallam-agency.com/static/products/Christmas_Tree.jpg"
  },
  {
    "id": "451",
    "name": "Coconut Opener Too",
    "price": "815.92",
    "category": "",
    "description": "Shykey Commercial Small Manual Coconut Opener, Coconut Green Hole Opener, Adjustable Coconut Opener Tool, Vertical Coconut Opener,A",
    "image_url": "https://hallam-agency.com/static/products/_Coconut_Opener_Too.jpg"
  },
  {
    "id": "450",
    "name": "Carbon Fiber Front Chin Spoiler Lip Splitters",
    "price": "816.29",
    "category": "",
    "description": "fits BMW F15 X5 M-Sport 2014-2018 Carbon Fiber Front Chin Spoiler Lip Splitters 3PCS/SET (Matt Black)",
    "image_url": "https://hallam-agency.com/static/products/Carbon_Fiber_Front_Chin_Spoiler_Lip_Splitters_.jpg"
  },
  {
    "id": "449",
    "name": "Buffet Warming Tray Hot Plate",
    "price": "871.05",
    "category": "",
    "description": "Buffet Warming Tray Hot Plate with Adjustable Temperature Control, Party Chafing Dish, Electric Food Warmer for Kitchen, Dining Room (Black 16x11inch)",
    "image_url": "https://hallam-agency.com/static/products/Buffet_Warming_Tray_Hot_Plate.jpg"
  },
  {
    "id": "448",
    "name": "XYQSBY Anti-Electromagnetic Wave Mosquito Net",
    "price": "855.52",
    "category": "",
    "description": "XYQSBY Anti-Electromagnetic Wave Mosquito Net,EMF Shielding Bed Canopy Silver Fiber Radiation Protection Fabric Square Anti Radiation Mosquito net,120 * 220 * 220cm",
    "image_url": "https://hallam-agency.com/static/products/XYQSBY_Anti-Electromagnetic_Wave_Mosquito_Net.jpg"
  },
  {
    "id": "447",
    "name": "SDGH LED Light Home Panel Ligh",
    "price": "801.45",
    "category": "",
    "description": "SDGH LED Light Home Panel Light Ceiling Lamp Natural Light Warm White Cold White Round Square Living Room Bedroom Kitchen",
    "image_url": "https://hallam-agency.com/static/products/SDGH_LED_Light_Home_Panel_Ligh.jpg"
  },
  {
    "id": "446",
    "name": "Wheelchair",
    "price": "812.94",
    "category": "",
    "description": "Karman Healthcare Ergonomic Transport Wheelchair with Removable Footrest, 18\", 18 Pound",
    "image_url": "https://hallam-agency.com/static/products/Wheelchair_.jpg"
  },
  {
    "id": "445",
    "name": "LK Lighting 60066-3L",
    "price": "805.99",
    "category": "",
    "description": "LK Lighting 60066-3L Menlow Park Collection 3 Light Chandelier, Oil Rubbed Bronze, 36\" W x 10\" H",
    "image_url": "https://hallam-agency.com/static/products/LK_Lighting_60066-3L.jpg"
  },
  {
    "id": "444",
    "name": "Hydroponic Tower Grow System",
    "price": "826.42",
    "category": "",
    "description": "arden Hydroponic Growing System Vertical Tower, Vertical Grow Tower,Hydroponic Tower Grow System,for Fresh Herb Garden, Fruits, Vegetable, Plant Tower Gift,10floors",
    "image_url": "https://hallam-agency.com/static/products/Hydroponic_Tower_Grow_System.jpg"
  },
  {
    "id": "443",
    "name": "JWX Standing Gaming Desk",
    "price": "849.99",
    "category": "",
    "description": "JWX Standing Gaming Desk with Aluminum Alloy Led Lights, 72' Wing Shaped Large Studio Music Desk with Slot Design Shelves, for Live Streamer, Social Media Influencer & Music Recording",
    "image_url": "https://hallam-agency.com/static/products/JWX_Standing_Gaming_Desk_.jpg"
  },
  {
    "id": "442",
    "name": "FLOYINM Rockery Resin Decoration Model",
    "price": "878.86",
    "category": "",
    "description": "FLOYINM Rockery Resin Decoration Model House Sales Department Bedroom Study Desktop Jewelry",
    "image_url": "https://hallam-agency.com/static/products/FLOYINM_Rockery_Resin_Decoration_Model_.jpg"
  },
  {
    "id": "441",
    "name": "KFJBX Ceramic Jar Decoration",
    "price": "815.32",
    "category": "",
    "description": "KFJBX Ceramic Jar Decoration Sales Department Living Room Dining Room Study Bookcase Soft Decoration (Color : D, Size : 35cm)",
    "image_url": "https://hallam-agency.com/static/products/KFJBX_Ceramic_Jar_Decoration_.jpg"
  },
  {
    "id": "440",
    "name": "BHVXW Chinese Simulation Flower Art",
    "price": "852.60",
    "category": "",
    "description": "BHVXW Chinese Simulation Flower Art Green Plant Modeling Bonsai Sales Department Living Room Hotel Front Entrance Ornaments",
    "image_url": "https://hallam-agency.com/static/products/BHVXW_Chinese_Simulation_Flower_Art_.jpg"
  },
  {
    "id": "439",
    "name": "NP Lab Draw Chair",
    "price": "750.00",
    "category": "",
    "description": "NP Lab Draw Chair Medycare with Drawer Gray (White)",
    "image_url": "https://hallam-agency.com/static/products/NP_Lab_Draw_Chair.jpg"
  },
  {
    "id": "438",
    "name": "DHHU Full-Over-Full Bunk Bed",
    "price": "709.89",
    "category": "",
    "description": "DHHU Full-Over-Full Bunk Bed with Drawer, Storage and Guard Rail, Bedroom/Guest Room\u2014White",
    "image_url": "https://hallam-agency.com/static/products/DHHU_Full-Over-Full_Bunk_Bed_.jpg"
  },
  {
    "id": "437",
    "name": "Modern Style Chair for Home Office",
    "price": "742.47",
    "category": "FURNITURES",
    "description": "GM Seating Ergolux Genuine Leather Executive Office Chair - Lumbar Support, Modern Style Chair for Home Office - Desk Chair with Headrest, Seat Slide, Ratchet Back, 3D Adjustable Armrest \u2013 Black",
    "image_url": "https://hallam-agency.com/static/products/Modern_Style_Chair_for_Home_Office_.jpg"
  },
  {
    "id": "436",
    "name": "Takita Shop",
    "price": "704.18",
    "category": "",
    "description": "Takita Shop, Buddhist altar, Karaki Mini Buddhist altar (Made in Japan) Sakura color Buddhist altar No. 18",
    "image_url": "https://hallam-agency.com/static/products/Takita_Shop.jpg"
  },
  {
    "id": "435",
    "name": "Cranes Table",
    "price": "749.00",
    "category": "",
    "description": "Red Lantern Gold Lacquer Nesting Cranes Table",
    "image_url": "https://hallam-agency.com/static/products/Cranes_Table.jpg"
  },
  {
    "id": "434",
    "name": "Hanover Traditions",
    "price": "749.00",
    "category": "",
    "description": "Hanover Traditions 3 Piece Bistro Set with Cast Top Table, Red",
    "image_url": "https://hallam-agency.com/static/products/Hanover_Traditions.jpg"
  },
  {
    "id": "433",
    "name": "LUKEO Hotel Down Velvet Mattresses",
    "price": "710.62",
    "category": "",
    "description": "LUKEO Hotel Down Velvet Mattresses Thicken Keep Warm Tatami Foldable Mattress Help Sleep King Queen Size (Color : OneColor, Size : 180x200cm(71x79in))",
    "image_url": "https://hallam-agency.com/static/products/LUKEO_Hotel_Down_Velvet_Mattresses_.jpg"
  },
  {
    "id": "432",
    "name": "LUKEO Foldable High Rebound Tatami Mattress",
    "price": "732.17",
    "category": "",
    "description": "LUKEO Foldable High Rebound Tatami Mattress Thick Warm Lamb Cashmere Mattress Twin Queen King Size (Color : D, Size : 150x200cm)",
    "image_url": "https://hallam-agency.com/static/products/LUKEO_Foldable_High_Rebound_Tatami_Mattress.jpg"
  },
  {
    "id": "431",
    "name": "Mattress",
    "price": "749.00",
    "category": "",
    "description": "Perfect Cloud Made in The USA Elegance Plush Gel-Infused 12-inch Memory Foam Mattress - Pressure Relieving - Bed-in-a-Box (Full)",
    "image_url": "https://hallam-agency.com/static/products/Mattress.jpg"
  },
  {
    "id": "430",
    "name": "SAMSUNG Galaxy Tab S8+ 5G LTE",
    "price": "749.11",
    "category": "ELECTRONICS",
    "description": "SAMSUNG Galaxy Tab S8+ 5G LTE T-Mobile Android Tablet, 12.4\u201d Large AMOLED Screen, 128GB Storage, Wi-Fi 6E, Ultra Wide Camera, S Pen Included, Long Lasting Battery, Graphite -SM-X808UZAAXAU",
    "image_url": "https://hallam-agency.com/static/products/SAMSUNG_Galaxy_Tab_S8+_5G_LTE_.jpg"
  },
  {
    "id": "429",
    "name": "Pioneer DJ",
    "price": "739.00",
    "category": "",
    "description": "Pioneer DJ PLX-1000 Professional Turntable",
    "image_url": "https://hallam-agency.com/static/products/Pioneer_DJ.jpg"
  },
  {
    "id": "428",
    "name": "ROXX Full Led Headlights",
    "price": "707.31",
    "category": "",
    "description": "ROXX Full Led Headlights Assembly for 2009-2018 Dodge Ram 1500/2500/3500 and 2019-2022 Dodge Ram 1500 Classic Project (LED/HID type), Led High Low Beam, Amber Led Sequential Turn Signals (Black)",
    "image_url": "https://hallam-agency.com/static/products/ROXX_Full_Led_Headlights_.jpg"
  },
  {
    "id": "427",
    "name": "Dell Toshiba PX05SRB384Y",
    "price": "739.00",
    "category": "",
    "description": "Dell Toshiba PX05SRB384Y 3.84TB 12Gb/s SAS Read Intensive Solid State Drive Bundle with Drive Tray - XCRDV",
    "image_url": "https://hallam-agency.com/static/products/Dell_Toshiba_PX05SRB384Y.jpg"
  },
  {
    "id": "426",
    "name": "Acer Spin 5 Convertible Laptop",
    "price": "749.00",
    "category": "",
    "description": "Acer Spin 5 Convertible Laptop, 13.5\" 2256 x 1504 IPS Touch | 10th Gen Intel Core i5-1035G4 | 8GB LPDDR4 | 256GB NVMe SSD | WiFi 6 | Backlit KB | FPR | Active Stylus | Windows 10 Pro | SP513-54N-58XD",
    "image_url": "https://hallam-agency.com/static/products/Acer_Spin_5_Convertible_Laptop.jpg"
  },
  {
    "id": "425",
    "name": "Stanley Proto",
    "price": "728.19",
    "category": "",
    "description": "Stanley Proto Industrial JSCVT-20S 12 Point Reverse Ratchet Wrench 20 Piece",
    "image_url": "https://hallam-agency.com/static/products/_Stanley_Proto.jpg"
  },
  {
    "id": "424",
    "name": "Ceramic Brake Pads and Rotors",
    "price": "713.92",
    "category": "",
    "description": "R1 Concepts Front Rear Brakes and Rotors Kit |Front Rear Brake Pads| Brake Rotors and Pads| Ceramic Brake Pads and Rotors |Hardware Kit WHWH2-31087",
    "image_url": "https://hallam-agency.com/static/products/Ceramic_Brake_Pads_and_Rotors_.jpg"
  },
  {
    "id": "423",
    "name": "3M DBI-SALA Nano-Lok",
    "price": "720.56",
    "category": "",
    "description": "3M DBI-SALA Nano-Lok 3101540 Arc Flash 8-Feet 100-Percent Tie-Off Unit with Twin Leg Connector and Aluminum Locking Nose Rebar Hook Ends",
    "image_url": "https://hallam-agency.com/static/products/3M_DBI-SALA_Nano-Lok.jpg"
  },
  {
    "id": "422",
    "name": "Olideauto Swing Door Operator Automatic",
    "price": "729.00",
    "category": "",
    "description": "Olideauto Swing Door Operator Automatic for The Disabled,Commercial Smart WiFi Handicap Door Opener Wireless Olide-120B with Wireless Handicap Push Button&Receiver and DC12V 880lbs Electric Strike",
    "image_url": "https://hallam-agency.com/static/products/Olideauto_Swing_Door_Operator_Automatic.jpg"
  },
  {
    "id": "421",
    "name": "Nova 3 Blasting Helmet with Cool Tube",
    "price": "727.10",
    "category": "",
    "description": "Nova 3 Blasting Helmet with Cool Tube",
    "image_url": "https://hallam-agency.com/static/products/Nova_3_Blasting_Helmet_with_Cool_Tube.jpg"
  },
  {
    "id": "420",
    "name": "Howard Miller",
    "price": "717.85",
    "category": "",
    "description": "Howard Miller Onondaga Mantel-Clocks, Windsor Cherry",
    "image_url": "https://hallam-agency.com/static/products/Howard_Miller_.jpg"
  },
  {
    "id": "419",
    "name": "Gold Diamond Studs",
    "price": "665.00",
    "category": "",
    "description": "Amazon Collection IGI-Certified 18k Gold Diamond Studs",
    "image_url": "https://hallam-agency.com/static/products/Gold_Diamond_Studs.jpg"
  },
  {
    "id": "418",
    "name": "R1 Concepts Front Rear Brakes and Rotors Kit",
    "price": "612.24",
    "category": "",
    "description": "R1 Concepts Front Rear Brakes and Rotors Kit |Front Rear Brake Pads| Brake Rotors and Pads| Optimum OEp Brake Pads and Rotors| Hardware Kit|fits 1998-2007 Lexus LX470; Toyota Land Cruiser",
    "image_url": "https://hallam-agency.com/static/products/R1_Concepts_Front_Rear_Brakes_and_Rotors_Kit.jpg"
  },
  {
    "id": "417",
    "name": "Labelmate LD",
    "price": "616.33",
    "category": "",
    "description": "Labelmate LD-100-RS Label Dispenser, 10.5\" Height, 8.5\" Width, Black",
    "image_url": "https://hallam-agency.com/static/products/Labelmate_LD.jpg"
  },
  {
    "id": "416",
    "name": "Extech CLT600",
    "price": "622.11",
    "category": "",
    "description": "Extech CLT600: Advanced Cable Locator and Tracer Kit, Quickly Locate and Trace Powered/Unpowered Wires and Cables in Walls, Ceilings, Floors, and Outdoors Underground, Black",
    "image_url": "https://hallam-agency.com/static/products/Extech_CLT600.jpg"
  },
  {
    "id": "415",
    "name": "EVO Professional Laptop",
    "price": "1599.99",
    "category": "",
    "description": "MSI Summit E13 Flip EVO Professional Laptop: 13\" IPS-Level Touch Screen, Intel core i7-1185G7, Iris Xe, 32GB RAM, 1TB NVMe SSD, Win10 PRO, Pure White (A11MT-020)",
    "image_url": "https://hallam-agency.com/static/products/EVO_Professional_Laptop.jpg"
  },
  {
    "id": "414",
    "name": "K&N Cold Air Intake Kit",
    "price": "626.24",
    "category": "",
    "description": "K&N Cold Air Intake Kit: Increase Acceleration & Engine Growl, Guaranteed to Increase Horsepower up to 19HP: Compatible with 8.4L, V10, 2008-2010 DODGE (Viper), 69-2527TTR",
    "image_url": "https://hallam-agency.com/static/products/K&N_Cold_Air_Intake_Kit.jpg"
  },
  {
    "id": "413",
    "name": "All-in-One Plus Desktop",
    "price": "1450.00",
    "category": "",
    "description": "Dell 23.8",
    "image_url": "https://hallam-agency.com/static/products/All-in-One_Plus_Desktop.jpg"
  },
  {
    "id": "412",
    "name": "XAMMUE OneXPlayer 2",
    "price": "1429.99",
    "category": "",
    "description": "XAMMUE OneXPlayer 2 [AMD Ryzen 7 6800U] 8.4 Inches 5 in 1 Handheld PC Video Game Console One X Player 2 Portable Win 11 Home OS Laptop 2560x1600 Mini Pocket Tablet PC (White, AMD R7 6800U-32GB+2TB)",
    "image_url": "https://hallam-agency.com/static/products/XAMMUE_OneXPlayer_2_.jpg"
  },
  {
    "id": "411",
    "name": "Saxophone",
    "price": "608.96",
    "category": "",
    "description": "Jean Paul USA Soprano Saxophone, Gold (SS-400GP)",
    "image_url": "https://hallam-agency.com/static/products/Saxophone.jpg"
  },
  {
    "id": "410",
    "name": "HP- Spectre 2-in-1",
    "price": "1425.00",
    "category": "",
    "description": "HP- Spectre 2-in-1 | Display: 16",
    "image_url": "https://hallam-agency.com/static/products/HP-_Spectre_2-in-1.jpg"
  },
  {
    "id": "409",
    "name": "Dell Latitude 5430 Laptop",
    "price": "1350.00",
    "category": "",
    "description": "Dell Latitude 5430 Laptop - 14\" FHD IPS Display - 3.3 GHz Intel Core i5-1245U 10-Core (12th Gen) - 16GB - 512GB SSD - Windows 11 Pro",
    "image_url": "https://hallam-agency.com/static/products/Dell_Latitude_5430_Laptop.jpg"
  },
  {
    "id": "408",
    "name": "201 Dell Latitude 7000",
    "price": "1538.61",
    "category": "",
    "description": "201 Dell Latitude 7000 7340 13.3\" Notebook - Full HD Plus - 1920 x 1200 - Intel Core i5 13th Gen i5-1345U Deca-core (10 Core) 1.20 GHz - 16 GB Total RAM - 16 GB On-Board Memory - 256 GB SSD - River",
    "image_url": "https://hallam-agency.com/static/products/201_Dell_Latitude_7000.jpg"
  },
  {
    "id": "407",
    "name": "Thin & Light Business Laptop",
    "price": "1446.55",
    "category": "",
    "description": "ASUS ExpertBook B5 Thin & Light Business Laptop, 14\u201d FHD, Intel Core i7-1260P, 1TB SSD, 16GB DDR5 RAM, All Day Battery, Enterprise-Grade Video Conference, NumberPad, Win 11 Pro, B5402CBA-XVE75",
    "image_url": "https://hallam-agency.com/static/products/Thin_&_Light_Business_Laptop.jpg"
  },
  {
    "id": "406",
    "name": "Elo",
    "price": "603.62",
    "category": "",
    "description": "Elo E273226 1517L iTouch Zero-Bezel 15' LED-Backlit LCD Monitor, Black",
    "image_url": "https://hallam-agency.com/static/products/Elo.jpg"
  },
  {
    "id": "405",
    "name": "ASUS Gaming Laptop",
    "price": "1549.99",
    "category": "",
    "description": "ASUS Gaming Laptop TUF for Laptop Gamer, 2022 Upgraded Version, 15.6\" FHD 240Hz, Intel 12th Core i7-11370H, 40GB RAM, 1TB SSD, NVIDIA GeForce RTX 3070, Backlit Keyboard, Windows 11, LIONEYE MP",
    "image_url": "https://hallam-agency.com/static/products/ASUS_Gaming_Laptop.jpg"
  },
  {
    "id": "404",
    "name": "HP Envy 17inch Touchscreen Laptop",
    "price": "1419.99",
    "category": "",
    "description": "HP Envy 17inch Touchscreen Laptop| New Intel Core i7-1255U| Windows11| Wireless Wi-Fi6| Thunderbolt4 USB4 Type C| Backlit Keyboard| SD Card Reader| Stylus Pen (64GB RAM | 1TB PCIe SSD)",
    "image_url": "https://hallam-agency.com/static/products/HP_Envy_17inch_Touchscreen_Laptop.jpg"
  },
  {
    "id": "403",
    "name": "Touchscreen Notebook - WUXGA",
    "price": "1436.07",
    "category": "",
    "description": "Lenovo ThinkPad T16 Gen 1 21BV0096US 16\" Touchscreen Notebook - WUXGA - 1920 x 1200 - Intel Core i7 12th Gen i7-1270P Dodeca-core (12 Core) - 16 GB Total RAM - 8 GB On-Board Memory - 512 GB SSD -",
    "image_url": "https://hallam-agency.com/static/products/Touchscreen_Notebook_-_WUXGA_.jpg"
  },
  {
    "id": "402",
    "name": "Offex Rolling Open Charging Cart",
    "price": "619.99",
    "category": "",
    "description": "Offex Rolling Open Charging Cart with Steel Frame, Cord Management Included - Stores up to 16 Tablet or Chromebook",
    "image_url": "https://hallam-agency.com/static/products/Offex_Rolling_Open_Charging_Cart_.jpg"
  },
  {
    "id": "401",
    "name": "ASUS - ROG Zephyrus",
    "price": "1549.90",
    "category": "",
    "description": "ASUS - ROG Zephyrus 14\" WQXGA 120Hz QHD Gaming Laptop - AMD R9-6900HS - AMD Radeon RX 6800S -Win11 Home, with HDIM Cable (24GB RAM | 2TB PCIe SSD)",
    "image_url": "https://hallam-agency.com/static/products/ASUS_-_ROG_Zephyrus_.jpg"
  },
  {
    "id": "400",
    "name": "Acer Predator Triton 500",
    "price": "1349.00",
    "category": "",
    "description": "Acer Predator Triton 500 SE Gaming/Creator Laptop | 12th Gen Intel i7-12700H | GeForce RTX 3060 | 16\" WQXGA 240Hz G-SYNC Display | 16GB DDR5 | 512GB Gen 4x4 SSD | Killer Wi-Fi 6E | PT316-51s-7397",
    "image_url": "https://hallam-agency.com/static/products/Acer_Predator_Triton_500_.jpg"
  },
  {
    "id": "399",
    "name": "Bowl Tall Farmhouse Sink",
    "price": "621.50",
    "category": "",
    "description": "Elkay Crosstown 16 Gauge Stainless Steel 35-7/8\" x 20-1/4\" x 9\" Single Bowl Tall Farmhouse Sink Kit",
    "image_url": "https://hallam-agency.com/static/products/_Bowl_Tall_Farmhouse_Sink_.jpg"
  },
  {
    "id": "398",
    "name": "Touchscreen Notebook",
    "price": "1436.07",
    "category": "",
    "description": "Lenovo ThinkPad T16 Gen 1 21BV0096US 16\" Touchscreen Notebook - WUXGA - 1920 x 1200 - Intel Core i7 12th Gen i7-1270P Dodeca-core (12 Core) - 16 GB Total RAM - 8 GB On-Board Memory - 512 GB SSD -",
    "image_url": "https://hallam-agency.com/static/products/Touchscreen_Notebook.jpg"
  },
  {
    "id": "397",
    "name": "Book2 Business Laptop",
    "price": "1349.99",
    "category": "",
    "description": "SAMSUNG 14\" Galaxy Book2 Business Laptop Computer, i7P / 16GB / 512GB, Windows 11 PRO, 12th Gen Intel vPro 28W Processor w/ Enhanced Security, \u200eNP641BEF-KA2US, Graphite",
    "image_url": "https://hallam-agency.com/static/products/Book2_Business_Laptop_.jpg"
  },
  {
    "id": "396",
    "name": "Handheld PC Game Console",
    "price": "1399.99",
    "category": "",
    "description": "Zestioe AYANEO 2 (AMD R7-6800U)- 7 Inches Handheld PC Game Console Win 11 Laptop Touch Screen Video Game Console, CPU AMD Ryzen 7 6800U Processor Tablet PC,16GB RAM, 1TB Storage (White)",
    "image_url": "https://hallam-agency.com/static/products/Handheld_PC_Game_Console.jpg"
  },
  {
    "id": "395",
    "name": "Moen TS42112ORB Weymouth Cross Handle",
    "price": "601.58",
    "category": "",
    "description": "McWall Mount Bathroom Faucet Trim, Valve Required, Oil Rubbed Bronze",
    "image_url": "https://hallam-agency.com/static/products/Moen_TS42112ORB_Weymouth_Cross_Handle_.jpg"
  },
  {
    "id": "394",
    "name": "R4 Gaming Desktop",
    "price": "1302.63",
    "category": "",
    "description": "Thermaltake LCGS Avalanche i366T R4 Gaming Desktop (Intel\u00ae Core\u2122 i7-12700F, 16GB 3600MHz Memory, NVIDIA\u00ae GeForce RTX\u2122 3060 Ti, 1TB NVMe M.2, WiFi, Win 10 Home) D3AV-B66R-36T-LCS",
    "image_url": "https://hallam-agency.com/static/products/R4_Gaming_Desktop.jpg"
  },
  {
    "id": "393",
    "name": "Lenovo ThinkPad T14 Gen",
    "price": "1200.00",
    "category": "",
    "description": "Lenovo ThinkPad T14 Gen 3 21AH00JNUS 14\" Notebook - WUXGA - 1920 x 1200 - Intel Core i5 12th Gen i5-1245U Deca-core (10 Core) - 16 GB Total RAM - 16 GB On-Board Memory - 512 GB SSD - Thunder Black",
    "image_url": "https://hallam-agency.com/static/products/Lenovo_ThinkPad_T14_Gen_.jpg"
  },
  {
    "id": "392",
    "name": "Moen S73004EVNL Weymouth Smart Touchless",
    "price": "628.89",
    "category": "",
    "description": "Moen S73004EVNL Weymouth Smart Touchless Pull Down Sprayer Kitchen Faucet with Voice Control and Power Boost, Polished Nickel",
    "image_url": "https://hallam-agency.com/static/products/Moen_S73004EVNL_Weymouth_Smart_Touchless.jpg"
  },
  {
    "id": "391",
    "name": "Lenovo ThinkPad P16s Gen",
    "price": "1279.99",
    "category": "",
    "description": "Lenovo ThinkPad P16s Gen 1 21CK001QUS 16\" Notebook - WUXGA - 1920 x 1200 - AMD Ryzen 7 PRO 6850U Octa-core (8 Core) 2.70 GHz - 32 GB Total RAM - 1 TB SSD - Black",
    "image_url": "https://hallam-agency.com/static/products/Lenovo_ThinkPad_P16s_Gen.jpg"
  },
  {
    "id": "390",
    "name": "ORIGIN PC Neuron Gaming Desktop",
    "price": "1228.64",
    "category": "",
    "description": "ORIGIN PC Neuron Gaming Desktop - Intel Core i7-12700K, Corsair RGB 32GB DDR5 5200MHz RAM, 480GB SSD + 1TB HD, iCUE RGB Lighting + RGB Fans, Liquid CPU Cooling, Windows 11 - White (OR-9010018-NA)",
    "image_url": "https://hallam-agency.com/static/products/ORIGIN_PC_Neuron_Gaming_Desktop.jpg"
  },
  {
    "id": "389",
    "name": "Dell Latitude 7000",
    "price": "1249.00",
    "category": "",
    "description": "Dell Latitude 7000 7330 13.3\" Notebook - Full HD - 1920 x 1080 - Intel Core i7 12th Gen i7-1265U Deca-core (10 Core) 1.80 GHz - 16 GB Total RAM - 16 GB On-Board Memory - 512 GB SSD - Carbon Fiber -",
    "image_url": "https://hallam-agency.com/static/products/Dell_Latitude_7000.jpg"
  },
  {
    "id": "388",
    "name": "SGIN 12GB DDR4 512GB SSD Computers",
    "price": "1233.99",
    "category": "",
    "description": "SGIN 12GB DDR4 512GB SSD Computers, 15.6\" Laptop, FHD 1920X1080 Screen Laptop, High Performance Quad-Core Intel Celeron N5095 Processors, Webcam, Bluetooth 4.2, 2.4G/5G WiFi",
    "image_url": "https://hallam-agency.com/static/products/SGIN_12GB_DDR4_512GB_SSD_Computers.jpg"
  },
  {
    "id": "387",
    "name": "Tower Business Desktop",
    "price": "1299.00",
    "category": "",
    "description": "DELL OptiPlex 3000 Full Size Tower Business Desktop, Intel Core i5-12500 Processor, 64GB DDR4 RAM, 2TB PCIe SSD, DVDRW, Ethernet, WiFi Adapter, KB& Mouse, Windows 11 Pro, Black",
    "image_url": "https://hallam-agency.com/static/products/Tower_Business_Desktop.jpg"
  },
  {
    "id": "386",
    "name": "HP EliteBook 860 16",
    "price": "1249.99",
    "category": "",
    "description": "HP EliteBook 860 16\" WUXGA Business Laptop, Intel Core i5-1235U (10 Cores up to 3.3 GHz, Beat i7-1195G7), 16 GB DDR5 RAM, 1TB PCIe SSD, Fingerprint Reader, Backlit KB, Windows 11 Pro, w/GM Accessory",
    "image_url": "https://hallam-agency.com/static/products/HP_EliteBook_860_16.jpg"
  },
  {
    "id": "385",
    "name": "Chronos Gaming PC Desktop",
    "price": "1249.99",
    "category": "",
    "description": "Skytech Gaming Skytech Chronos Gaming PC Desktop \u2013 Intel Core i7 11700F 2.5 GHz, RTX 3070, 1TB NVME SSD, 16G DDR4 3200, 650W Gold PSU, 240mm AIO, AC Wi-Fi, Windows 11 Home 64-bit",
    "image_url": "https://hallam-agency.com/static/products/Chronos_Gaming_PC_Desktop_.jpg"
  },
  {
    "id": "384",
    "name": "Home Theater Projector",
    "price": "630.31",
    "category": "",
    "description": "Optoma HD28HDR 1080p Home Theater Projector for Gaming and Movies | Support for 4K Input | HDR Compatible | 120Hz refresh rate | Enhanced Gaming Mode, 8.4ms Response Time | High-Bright 3600 lumens",
    "image_url": "https://hallam-agency.com/static/products/Home_Theater_Projector_.jpg"
  },
  {
    "id": "383",
    "name": "OEM Lenovo ThinkCentre",
    "price": "819.95",
    "category": "",
    "description": "OEM Lenovo ThinkCentre M75s Gen 2 SFF AMD Ryzen 5 Pro 5650G (Beats Intel i7-12700T), 16GB RAM, 1TB NVMe, DisplayPorts, W10P, WiFi, 3YR, Desktop",
    "image_url": "https://hallam-agency.com/static/products/OEM_Lenovo_ThinkCentre_.jpg"
  },
  {
    "id": "382",
    "name": "ASUS Newest ROG Strix",
    "price": "1279.00",
    "category": "",
    "description": "ASUS Newest ROG Strix G17 Gaming Laptop 17.3\u201d FHD 144HZ IPS, AMD 8-Core Ryzen 7 4800H (\uff1ei7-10750H), 16GB RAM, 512GB SSD, NVIDIA GeForce RTX 3060, RGB Backlit Keyboard, Wifi6 Win10 + CUE Accessories",
    "image_url": "https://hallam-agency.com/static/products/ASUS_Newest_ROG_Strix.jpg"
  },
  {
    "id": "381",
    "name": "Elite SRL Direto XR",
    "price": "615.68",
    "category": "",
    "description": "Elite SRL Direto XR-T Home Bike Trainer, Black, One Size",
    "image_url": "https://hallam-agency.com/static/products/Elite_SRL_Direto_XR.jpg"
  },
  {
    "id": "380",
    "name": "Acer Nitro",
    "price": "1239.00",
    "category": "",
    "description": "Acer Nitro 5-15.6\" 144 Hz IPS - Intel Core i5 12th Gen 12500H (12-Core, 2.50GHz) - NVIDIA GeForce RTX 3060 - Thunderbolt 4 - Windows 11 - Gaming Laptop \u2013 w/Mouse Pad (32GB RAM | 1TB PCIe SSD)",
    "image_url": "https://hallam-agency.com/static/products/Acer_Nitro_.jpg"
  },
  {
    "id": "379",
    "name": "All-in-One Computer",
    "price": "1268.00",
    "category": "",
    "description": "170 HP EliteOne 840 G9 All-in-One Computer - Intel Core i5 12th Gen i5-12500 Hexa-core (6 Core) 3 GHz - 16 GB RAM DDR5 SDRAM - 512 GB M.2 PCI Express NVMe SSD - 23.8\" Full HD 1920 x 1080 - Desktop",
    "image_url": "https://hallam-agency.com/static/products/All-in-One_Computer.jpg"
  },
  {
    "id": "378",
    "name": "Sky Watcher",
    "price": "640.00",
    "category": "",
    "description": "Sky Watcher Sky-Watcher Star Adventurer GTI Mount Head Kit with Counterweight and CW bar - Full GoTo EQ Tracking Mount for Portable and Lightweight Astrophotography",
    "image_url": "https://hallam-agency.com/static/products/Sky_Watcher.jpg"
  },
  {
    "id": "377",
    "name": "All-in-One Desktop Computer",
    "price": "1255.00",
    "category": "",
    "description": "169 Dell OptiPlex 7000 7400 All-in-One Desktop Computer - 23.8\" FHD Display - 3.0 GHz Intel Core i5 6-Core (12th Gen) - 16GB - 256GB - Windows 11 Pro",
    "image_url": "https://hallam-agency.com/static/products/All-in-One_Desktop_Computer.jpg"
  },
  {
    "id": "376",
    "name": "Azure Gaming PC Desktop",
    "price": "1244.79",
    "category": "",
    "description": "Skytech Gaming Azure Gaming PC Desktop \u2013 Intel Core i5 12600K 3.7 GHz, RTX 3060 Ti, 1TB NVME SSD, 16G DDR4 3200, 650W Gold PSU, AC Wi-Fi, Windows 10 Home 64-bit",
    "image_url": "https://hallam-agency.com/static/products/Azure_Gaming_PC_Desktop.jpg"
  },
  {
    "id": "375",
    "name": "GIGABYTE X670E AORUS Xtreme",
    "price": "689.99",
    "category": "",
    "description": "GIGABYTE X670E AORUS Xtreme (AM5/ LGA 1718/ AMD/ X670E/ EATX/ 5 Year Warranty/ DDR5/ Quad M.2/ PCIe 5.0/ USB 3.2 Gen2X2 Type-C/Intel WiFi 6E/ AQUANTIA 10GbE LAN/Q-Flash Plus/Motherboard)",
    "image_url": "https://hallam-agency.com/static/products/GIGABYTE_X670E_AORUS_Xtreme.jpg"
  },
  {
    "id": "374",
    "name": "MINISFORUM HN2673 Mini PC",
    "price": "1019.99",
    "category": "",
    "description": "MINISFORUM HN2673 Mini PC 64GB RAM 1TB SSD with Intel Core i7-12650H, 10 cores 16 Threads, 2 x HDMI Ports & 2X USB C Port (4K@60Hz), 3 x USB Type-C, 3 x USB Type A, 2.5 G RJ45 LAN",
    "image_url": "https://hallam-agency.com/static/products/MINISFORUM_HN2673_Mini_PC.jpg"
  },
  {
    "id": "373",
    "name": "Intel NUC 12 Pro",
    "price": "1015.00",
    "category": "",
    "description": "Intel NUC 12 Pro, Wall Street Canyon Mini Pc with 12th Gen Core i7-1260P (12C/16T & Up to 4.7GHz), 32GB DDR4 RAM & 1TB NVMe SSD, Support 8K, WiFi6E, BT5.3, 2 x Thunderbolt 4, Built-in Windows 11 Pro",
    "image_url": "https://hallam-agency.com/static/products/Intel_NUC_12_Pro.jpg"
  },
  {
    "id": "372",
    "name": "GreenPan GP5 Stainless Steel 5-Ply",
    "price": "699.99",
    "category": "",
    "description": "GreenPan GP5 Stainless Steel 5-Ply Healthy Ceramic Nonstick 13 Piece Cookware Pots & Pans Set, Scratch Resistant, Induction, Dishwasher & Oven Safe, PFAS-Free",
    "image_url": "https://hallam-agency.com/static/products/GreenPan_GP5_Stainless_Steel_5-Ply.jpg"
  },
  {
    "id": "371",
    "name": "HP Pavilion Gaming PC",
    "price": "997.00",
    "category": "",
    "description": "HP Pavilion Gaming PC, AMD Ryzen 7 5700G Processor, 16 GB SDRAM, 512 GB SSD, Windows 11 Pro, Wi-Fi 5 & Bluetooth Combo, 9 USB Ports, Pre-built Gaming PC Tower, Mouse and Keyboard (TG01-2360, 2021)",
    "image_url": "https://hallam-agency.com/static/products/HP_Pavilion_Gaming_PC.jpg"
  },
  {
    "id": "370",
    "name": "AlphaRex",
    "price": "690.17",
    "category": "",
    "description": "AlphaRex USA 880540 Projector Headlamps Fits Dodge Ram 1500",
    "image_url": "https://hallam-agency.com/static/products/_AlphaRex.jpg"
  },
  {
    "id": "369",
    "name": "Skytech Gaming Shadow",
    "price": "1050.00",
    "category": "",
    "description": "Skytech Gaming Shadow Gaming PC Desktop \u2013 AMD Ryzen 5 3600 3.6 GHz, NVIDIA RTX 3060, 1TB NVME SSD, 16GB DDR4 RAM 3200, 600W Gold PSU, 11AC Wi-Fi, Windows 11 Home 64-bit,Black",
    "image_url": "https://hallam-agency.com/static/products/Skytech_Gaming_Shadow.jpg"
  },
  {
    "id": "368",
    "name": "Gamer Master Gaming Desktop",
    "price": "1049.99",
    "category": "",
    "description": "Cyber_PowerPC Gamer Master Gaming Desktop - AMD Ryzen 7 5700, NVIDIA GeForce RTX 3060 Ti, 16GB RAM, 1TB SSD, RGB Lighting, Sky Technologies Computing Bundle with Microfiber Cleaning Cloth",
    "image_url": "https://hallam-agency.com/static/products/Gamer_Master_Gaming_Desktop.jpg"
  },
  {
    "id": "367",
    "name": "Smartwatch",
    "price": "699.99",
    "category": "",
    "description": "Garmin 010-02582-10 epix Gen 2, Premium active smartwatch, Health and wellness features, touchscreen AMOLED display, adventure watch with advanced features, black titanium",
    "image_url": "https://hallam-agency.com/static/products/Smartwatch.jpg"
  },
  {
    "id": "366",
    "name": "Dell Newest Inspiron 15 3530 Laptop",
    "price": "1009.00",
    "category": "",
    "description": "Dell Newest Inspiron 15 3530 Laptop, 15.6\" FHD Touchscreen, Intel Core i7-1355U Processor, 64GB RAM, 2TB SSD, Webcam, HDMI, Bluetooth, Wi-Fi 6, Windows 11 Home, Black",
    "image_url": "https://hallam-agency.com/static/products/Dell_Newest_Inspiron_15_3530_Laptop.jpg"
  },
  {
    "id": "365",
    "name": "Apple 2022 MacBook",
    "price": "1029.99",
    "category": "",
    "description": "Apple 2022 MacBook Air M2 Chip (13-inch, 8GB RAM, 256GB SSD Storage) (QWERTY English) Midnight (Renewed Premium)",
    "image_url": "https://hallam-agency.com/static/products/Apple_2022_MacBook.jpg"
  },
  {
    "id": "364",
    "name": "Garmin Enduro\u2122 2",
    "price": "999.99",
    "category": "",
    "description": "Garmin Enduro\u2122 2 \u2013 Ultraperformance Watch, Long-Lasting GPS Battery Life, Solar Charging, Preloaded Maps",
    "image_url": "https://hallam-agency.com/static/products/Garmin_Enduro\u2122_2.jpg"
  },
  {
    "id": "363",
    "name": "sensor-1 A",
    "price": "1013.77",
    "category": "",
    "description": "sensor-1 A-DS-GPSMD-MT1-YEL-2, Yellow",
    "image_url": "https://hallam-agency.com/static/products/sensor-1_A.jpg"
  },
  {
    "id": "362",
    "name": "Seasonic Prime ATX 3.0",
    "price": "609.99",
    "category": "",
    "description": "Seasonic Prime ATX 3.0 TX-1600, 1600W 80+ Titanium, Full Modular, Fan Control in Fanless, Silent, and Cooling Mode, 12 Year Warranty, Perfect Power Supply for Gaming, SSR-1600TR2.",
    "image_url": "https://hallam-agency.com/static/products/Seasonic_Prime_ATX_3.0_.jpg"
  },
  {
    "id": "361",
    "name": "Car Radio Replacement",
    "price": "1045.00",
    "category": "",
    "description": "Linkswell Gen 4 T-Style Car Radio Replacement for Rogue 2013-2019 (Automatic AC - HI), 12.1 inch Android Head Unit Multimedia Player, GPS Navigation/PhoneLink/HDMI Out/AUX/Wi-Fi, TS-NSRG12-1RR-4B",
    "image_url": "https://hallam-agency.com/static/products/Car_Radio_Replacement.jpg"
  },
  {
    "id": "360",
    "name": "Garmin Descent Mk2S",
    "price": "1009.99",
    "category": "",
    "description": "Garmin Descent Mk2S, Smaller-Sized Watch-Style Dive Computer with Wearable4U Power Pack Bundle (Mineral Blue with Silicone Band)",
    "image_url": "https://hallam-agency.com/static/products/Garmin_Descent_Mk2S.jpg"
  },
  {
    "id": "359",
    "name": "Garmin epix Pro",
    "price": "1019.99",
    "category": "",
    "description": "Garmin epix Pro (Gen 2) Sapphire Edition, 42mm, High Performance Smartwatch, Advanced Training Technology, Built-in Flashlight, Light Sand with Wearable4U Black Earbuds Bundle",
    "image_url": "https://hallam-agency.com/static/products/Garmin_epix_Pro.jpg"
  },
  {
    "id": "358",
    "name": "Axle Shaft Kit",
    "price": "662.72",
    "category": "",
    "description": "Alloy USA 12142 Axle Shaft Kit, Front, Wide Track; 82-86 Jeep CJ7/CJ8, for Dana 30",
    "image_url": "https://hallam-agency.com/static/products/Axle_Shaft_Kit.webp"
  },
  {
    "id": "357",
    "name": "Garmin ECHOMAP UHD",
    "price": "1049.99",
    "category": "",
    "description": "Garmin ECHOMAP UHD 72sv with GT56UHD-TM Transducer, 7\" Keyed-Assist Touchscreen Chartplotter with Worldwide Basemap and Added High-Def Scanning Sonar",
    "image_url": "https://hallam-agency.com/static/products/Garmin_ECHOMAP_UHD.jpg"
  },
  {
    "id": "356",
    "name": "Car Radio for Ford",
    "price": "1050.00",
    "category": "",
    "description": "Car Radio for Ford F250 F350 2013 2014 Tesla Style 14.4 Inch Touch Screen Android Auto GPS Navigation 128GB Multimedia Player",
    "image_url": "https://hallam-agency.com/static/products/Car_Radio_for_Ford_.jpg"
  },
  {
    "id": "355",
    "name": "Garmin ECHOMAP UHD2",
    "price": "1049.99",
    "category": "",
    "description": "Garmin ECHOMAP UHD2 74sv with GT54 Transducer, 7\u201d Touchscreen Chartplotter, Garmin Navionics+ U.S. Coastal",
    "image_url": "https://hallam-agency.com/static/products/Garmin_ECHOMAP_UHD2.jpg"
  },
  {
    "id": "354",
    "name": "Garmin Fenix 7X Pro",
    "price": "1019.99",
    "category": "",
    "description": "Garmin Fenix 7X Pro \u2013 Sapphire Solar Edition: Titanium 51 mm Smartwatch |Up to 37 Days Battery Life, Multisport & Outdoor High-Performance Multi-Band GPS Watch w/Flashlights & Wearable4U Gift Bundle",
    "image_url": "https://hallam-agency.com/static/products/Garmin_Fenix_7X_Pro_.jpg"
  },
  {
    "id": "353",
    "name": "ZSEDP",
    "price": "574.24",
    "category": "",
    "description": "ZSEDP Chinese Retro Vintage Style Wooden Jewelry Box Organizer Storage with Handle",
    "image_url": "https://hallam-agency.com/static/products/ZSEDP_.jpg"
  },
  {
    "id": "352",
    "name": "Morganite Ring with Diamonds",
    "price": "562.00",
    "category": "",
    "description": "Gin & Grace 10K Rose Gold Genuine Morganite Ring with Diamonds for women | Ethically, authentically & organically sourced (Cushion-cut) shaped Morganite hand-crafted jewelry for her | Morganite Ring for women",
    "image_url": "https://hallam-agency.com/static/products/Morganite_Ring_with_Diamonds.jpg"
  },
  {
    "id": "351",
    "name": "Zambian Emerald Earrings for women",
    "price": "590.00",
    "category": "",
    "description": "Gin & Grace 14K Yellow Gold Natural Zambian Emerald Earrings for women | Ethically, authentically & organically sourced Round-cut Emerald hand-crafted jewelry for her | Emerald Earrings for women",
    "image_url": "https://hallam-agency.com/static/products/Zambian_Emerald_Earrings_for_women.jpg"
  },
  {
    "id": "350",
    "name": "A-Z Pendant Necklace",
    "price": "600.00",
    "category": "",
    "description": "Kendra Scott Diamond Letter A-Z Pendant Necklace, Fine Jewelry For Women",
    "image_url": "https://hallam-agency.com/static/products/A-Z_Pendant_Necklace.jpg"
  },
  {
    "id": "349",
    "name": "Peridot Pendant",
    "price": "568.43",
    "category": "",
    "description": "Gin & Grace 14K Yellow Gold Natural Peridot Pendant with Diamonds for women | Ethically, authentically & organically sourced (Round-cut) shaped Peridot hand-crafted jewelry for her | Peridot Necklace for women",
    "image_url": "https://hallam-agency.com/static/products/_Peridot_Pendant.jpg"
  },
  {
    "id": "348",
    "name": "Honeycomb Aeronautical Alpha Flight",
    "price": "559.98",
    "category": "",
    "description": "Honeycomb Aeronautical Alpha Flight Controls Yoke with Throttle Quadrant and USB 3.0 Hub Bundle (3 Items)",
    "image_url": "https://hallam-agency.com/static/products/Honeycomb_Aeronautical_Alpha_Flight_.jpg"
  },
  {
    "id": "347",
    "name": "DPVR E4 VR Headsets",
    "price": "599.99",
    "category": "",
    "description": "DPVR E4 VR Headsets, PCVR Headset with Controller, 3664x1920 Res, 116\u00b0 FOV, 120Hz Refresh Rate, Inside-Out 6 DoF Tracking, 280g Light Weight, Virtual Reality Headset for PC, Support SteamVR Games",
    "image_url": "https://hallam-agency.com/static/products/Virtual_Reality_Headset_for_PC.jpg"
  },
  {
    "id": "346",
    "name": "G2 Virtual Reality Headset",
    "price": "554.00",
    "category": "",
    "description": "2022 Newest HP Reverb G2 Virtual Reality Headset V2 Version",
    "image_url": "https://hallam-agency.com/static/products/G2_Virtual_Reality_Headset.jpg"
  },
  {
    "id": "345",
    "name": "Air Lift",
    "price": "597.69",
    "category": "",
    "description": "Air Lift 25980EZ 25980EZ-2nd w Mobile App WirelessOne 2nd Generation EZ Mount",
    "image_url": "https://hallam-agency.com/static/products/Air_Lift.jpg"
  },
  {
    "id": "344",
    "name": "Autel Home Smart Electric Vehicle (EV)",
    "price": "569.00",
    "category": "ELECTRONICS",
    "description": "Autel Home Smart Electric Vehicle (EV) Charger up to 50Amp, 240V, Indoor/Outdoor Car Charging Station with Level 2, Wi-Fi and Bluetooth Enabled EVSE, 25-Foot Cable,Hardwired",
    "image_url": "https://hallam-agency.com/static/products/Autel_Home_Smart_Electric_Vehicle_(EV)_.jpg"
  },
  {
    "id": "343",
    "name": "Garmin d\u0113zl",
    "price": "699.99",
    "category": "",
    "description": "Garmin d\u0113zl OTR1000, 10-inch GPS Truck Navigator, Easy-to-read Touchscreen Display, Custom Truck Routing and Load-to-dock Guidance",
    "image_url": "https://hallam-agency.com/static/products/Garmin_d\u0113zl_.jpg"
  },
  {
    "id": "342",
    "name": "Stander Let\u2019s Fly Rollator",
    "price": "550.00",
    "category": "",
    "description": "Stander Let\u2019s Fly Rollator, Lightweight Four Wheel Euro Style Walker with Seat and Locking Brakes, Foldable Rolling Walker for Seniors by Trust Care, Beige",
    "image_url": "https://hallam-agency.com/static/products/Stander_Let\u2019s_Fly_Rollator.jpg"
  },
  {
    "id": "341",
    "name": "Oxygen Concentrator",
    "price": "549.99",
    "category": "",
    "description": "Portable Oxygen Concentrator - Oxygen Concentrator Machine for Home Use, 2 in 1 Function, 24 Hour Continuous Oxygen, Help Health, 1-7L 110V Household Oxygen Machine, Replaces Oxygen Tank",
    "image_url": "https://hallam-agency.com/static/products/Oxygen_Concentrator.jpg"
  },
  {
    "id": "340",
    "name": "ExBrite Lighted Medicine Cabinet 30x32",
    "price": "528.99",
    "category": "",
    "description": "ExBrite Lighted Medicine Cabinet 30x32 Inch,Recessed or Surface led Medicine Cabinet, Clock&Room Temp Display,Defog,Stepless Dimming,Medicine Cabinet with Lights 3-Color Temper Chang, Outlets & USBs",
    "image_url": "https://hallam-agency.com/static/products/ExBrite_Lighted_Medicine_Cabinet_30x32_.jpg"
  },
  {
    "id": "339",
    "name": "iTHERAU Red Light Therapy Mat",
    "price": "539.99",
    "category": "",
    "description": "iTHERAU Red Light Therapy Mat for Full Body, 1280 LEDs 850nm & 660nm Red Light Device, 70 * 27.6 inch Large Home Laying Mat for Pain Relief, Muscle Recovery, Skin Care",
    "image_url": "https://hallam-agency.com/static/products/iTHERAU_Red_Light_Therapy_Mat.jpg"
  },
  {
    "id": "338",
    "name": "Brother Monochrome Laser Printer",
    "price": "529.99",
    "category": "",
    "description": "Brother Monochrome Laser Printer, Multifunction Printer, All-in-One Printer, MFC-L5900DW, Wireless Networking, Mobile Printing & Scanning, Duplex Print, Copy & Scan, Amazon Dash Replenishment Ready",
    "image_url": "https://hallam-agency.com/static/products/Brother_Monochrome_Laser_Printer.jpg"
  },
  {
    "id": "337",
    "name": "XFX Speedster",
    "price": "529.99",
    "category": "",
    "description": "XFX Speedster MERC319 AMD Radeon RX 6800 XT CORE Gaming Graphics Card with 16GB GDDR6 HDMI 3xDP RX-68XTALFD9v",
    "image_url": "https://hallam-agency.com/static/products/XFX_Speedster_.jpg"
  },
  {
    "id": "336",
    "name": "Insta360 X3 Motorcycle Kit",
    "price": "536.00",
    "category": "",
    "description": "Insta360 X3 Motorcycle Kit- Waterproof 360 Action Camera with 1/2\" 48MP Sensors, 5.7K 360 Active HDR Video, 72MP 360 Photo, 4K Single-Lens, 60fps Me Mode, Stabilization, 2.29\" Touchscreen, AI Editing",
    "image_url": "https://hallam-agency.com/static/products/Insta360_X3_Motorcycle_Kit.jpg"
  },
  {
    "id": "335",
    "name": "ASUS ROG Rapture GT-AXE16000",
    "price": "549.99",
    "category": "",
    "description": "ASUS ROG Rapture GT-AXE16000 Quad-band WiFi 6E Extendable Gaming Router, 6GHz Band, Dual 10G Ports, 2.5G WAN Port, RangeBoost Plus, Triple-level Game Acceleration, VPN Fusion, AiMesh Compatible",
    "image_url": "https://hallam-agency.com/static/products/ASUS_ROG_Rapture_GT-AXE16000_.jpg"
  },
  {
    "id": "334",
    "name": "Dell UltraSharp",
    "price": "549.99",
    "category": "",
    "description": "Dell UltraSharp U2723QE 27\" 4K UHD WLED LCD Monitor - 16:9 - Black, Silver",
    "image_url": "https://hallam-agency.com/static/products/Dell_UltraSharp_.jpg"
  },
  {
    "id": "333",
    "name": "HairClub LaserBand",
    "price": "549.00",
    "category": "",
    "description": "HairClub LaserBand 41 ComfortFlex Laser Therapy Cap for Hair Regrowth for Treatment of Androgenetic Alopecia",
    "image_url": "https://hallam-agency.com/static/products/HairClub_LaserBand.jpg"
  },
  {
    "id": "332",
    "name": "Mario Heidi",
    "price": "527.35",
    "category": "",
    "description": "Valentino Bags by Mario Heidi Signature",
    "image_url": "https://hallam-agency.com/static/products/Mario_Heidi.jpg"
  },
  {
    "id": "331",
    "name": "Portable Massage Table",
    "price": "534.06",
    "category": "",
    "description": "MASTER MASSAGE EQUIPMENT 20243U Portable Massage Table, Black $534.06",
    "image_url": "https://hallam-agency.com/static/products/Portable_Massage_Table.jpg"
  },
  {
    "id": "330",
    "name": "YYTLFSD Vintage Salon Chair",
    "price": "509.00",
    "category": "",
    "description": "YYTLFSD Vintage Salon Chair Hydraulic Reclining Barber Chair, 360 Degrees Rolling Swivel Barber Chairs Salon Chair for Barbershop Hair Salon Spa Equipment (White)",
    "image_url": "https://hallam-agency.com/static/products/YYTLFSD_Vintage_Salon_Chair.jpg"
  },
  {
    "id": "329",
    "name": "Lace Front Wig Human Hair",
    "price": "519.00",
    "category": "",
    "description": "613 Lace Front Wig Human Hair 13x6 Transparent Lace Front Wigs Straight Blonde Lace Front Wigs Human Hair 150% Density 613 HD Lace Frontal Wig Human Hair Pre Plucked With Baby Hair (38 inch)",
    "image_url": "https://hallam-agency.com/static/products/Lace_Front_Wig_Human_Hair.jpg"
  },
  {
    "id": "328",
    "name": "HP 2023 Newest Laptop",
    "price": "500.99",
    "category": "ELECTRONICS",
    "description": "HP 2023 Newest Laptop, 15.6",
    "image_url": "https://hallam-agency.com/static/products/HP_2023_Newest_Laptop.jpg"
  },
  {
    "id": "327",
    "name": "ASUS Vivobook Laptop",
    "price": "529.00",
    "category": "",
    "description": "ASUS Vivobook Laptop, Student and Business, 17.3\" FHD Display, Intel Core i3-1220P Processor, 16GB RAM, 1TB PCIe SSD, Webcam, HDMI, FP Reader, Wi-Fi 6, Windows 11 Home, KKE Accessories, Silver",
    "image_url": "https://hallam-agency.com/static/products/ASUS_Vivobook_Laptop.jpg"
  },
  {
    "id": "326",
    "name": "HP",
    "price": "549.00",
    "category": "",
    "description": "HP Newest 17.3\" HD+ Laptop Computer, Intel Quad Core i3-1125G4(>i5-1035G4), 16GB RAM, 1TB NVMe SSD, Fullsize Keyboard, WiFi, HDMI, Webcam, USB-A&C, Windows 11, CUE Accessories",
    "image_url": "https://hallam-agency.com/static/products/HP_.jpg"
  },
  {
    "id": "325",
    "name": "Furla",
    "price": "529.51",
    "category": "",
    "description": "Brand: Furla(\u30d5\u30eb\u30e9) Furla(\u30d5\u30eb\u30e9) Tote Bag",
    "image_url": "https://hallam-agency.com/static/products/Furla.jpg"
  },
  {
    "id": "324",
    "name": "Trim and Tilt System Motor",
    "price": "478.21",
    "category": "",
    "description": "Quicksilver 8M0031551 Trim and Tilt System Motor for Mercury 135-250 Hp Outboards",
    "image_url": "https://hallam-agency.com/static/products/Trim_and_Tilt_System_Motor.jpg"
  },
  {
    "id": "323",
    "name": "whall Toaster Oven Air Fryer",
    "price": "499.99",
    "category": "",
    "description": "whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK $499.99whall Toaster Oven Air Fryer, Max XL Large 30-Quart Smart Oven,11-in-1 Countertop with Steam Function,12-inch Pizza,6 slices of Toast, 4 Accessories Included, Stainless Steel /1700W/BLACK",
    "image_url": "https://hallam-agency.com/static/products/whall_Toaster_Oven_Air_Fryer.jpg"
  },
  {
    "id": "322",
    "name": "Horspower Blender,",
    "price": "359.00",
    "category": "",
    "description": "Waring Commercial TBB175 TORQ 2 Horspower Blender,Variable Speed Dial Controls with 48 oz. BPA Free Container, 120V, 5-15 Phase Plug",
    "image_url": "https://hallam-agency.com/static/products/Horspower_Blender,.jpg"
  },
  {
    "id": "321",
    "name": "Zojirushi NP-NWC10XB",
    "price": "450.36",
    "category": "",
    "description": "Zojirushi NP-NWC10XB Pressure Induction Heating Rice Cooker & Warmer, 5.5 Cup, Stainless Black, Made in Japan",
    "image_url": "https://hallam-agency.com/static/products/Zojirushi_NP-NWC10XB_.jpg"
  },
  {
    "id": "320",
    "name": "Foundation Popcorn Machine",
    "price": "484.92",
    "category": "",
    "description": "Foundation Popcorn Machine with Cart- Popper Makes 3 Gallons- 8-Ounce Kettle, Old Maids Drawer, Warming Tray & Scoop by Great Northern Popcorn (Red), (161803KRX)",
    "image_url": "https://hallam-agency.com/static/products/Foundation_Popcorn_Machine.jpg"
  },
  {
    "id": "319",
    "name": "Caf\u00e9 Affetto Automatic Espresso",
    "price": "490.00",
    "category": "",
    "description": "Caf\u00e9 Affetto Automatic Espresso Machine + Milk Frother | Built-In & Adjustable Espresso Bean Grinder | One-Touch Brew in 90 Seconds | Steel Silver, 1.2 Liter, (C7CEBBS2RS3)",
    "image_url": "https://hallam-agency.com/static/products/Caf\u00e9_Affetto_Automatic_Espresso.jpg"
  },
  {
    "id": "318",
    "name": "MIROX Barista Espresso",
    "price": "459.9",
    "category": "",
    "description": "MIROX Barista Espresso Coffee Maker Machine With Grinder Electric For Home Use, Coffee Maker Cappuccino Machine With Milk Frother Latte Macchiato Cuppuccino Machine 2000ML Water Tank, 1450w",
    "image_url": "https://hallam-agency.com/static/products/MIROX_Barista_Espresso.jpg"
  },
  {
    "id": "317",
    "name": "OASE Indoor Aquatics BioMaster 850",
    "price": "350.63",
    "category": "",
    "description": "OASE Indoor Aquatics BioMaster 850, 1 Count (Pack of 1)",
    "image_url": "https://hallam-agency.com/static/products/OASE_Indoor_Aquatics_BioMaster_850.jpg"
  },
  {
    "id": "316",
    "name": "Atomic Aquatics B2 Octopus",
    "price": "459.95",
    "category": "",
    "description": "Atomic Aquatics B2 Octopus, Yellow W/Swivel 36\"\"\"\"\"\"\"",
    "image_url": "https://hallam-agency.com/static/products/Atomic_Aquatics_B2_Octopus.jpg"
  },
  {
    "id": "315",
    "name": "Gucci Watch",
    "price": "450.00",
    "category": "",
    "description": "Gucci SYNC XXL Stainless Steel Watch with Black Rubber Bracelet(Model:YA137101)",
    "image_url": "https://hallam-agency.com/static/products/Gucci_Watch.jpg"
  },
  {
    "id": "314",
    "name": "Tattoo Camouflage Cover Up",
    "price": "499.00",
    "category": "",
    "description": "Tattoo Camouflage Cover Up Makeup Concealer Paste 3 Jars Of Each Color",
    "image_url": "https://hallam-agency.com/static/products/Tattoo_Camouflage_Cover_Up.jpg"
  },
  {
    "id": "313",
    "name": "Makeup Brush Set Diamond",
    "price": "477.31",
    "category": "",
    "description": "n/a Makeup Brush Set Diamond Point Drill Makeup Brush 12 Makeup Brushes Beauty Tools",
    "image_url": "https://hallam-agency.com/static/products/Makeup_Brush_Set_Diamond.jpg"
  },
  {
    "id": "312",
    "name": "YUTR Black Walnut Makeup Brushes Set",
    "price": "470.40",
    "category": "",
    "description": "YUTR Black Walnut Makeup Brushes Set Cosmetic Powder Blush Foundation Sculpting Eye Shadow Professional Beauty Make Up Brush",
    "image_url": "https://hallam-agency.com/static/products/YUTR_Black_Walnut_Makeup_Brushes_Set_.jpg"
  },
  {
    "id": "311",
    "name": "FKGJKT Desktop Makeup LED",
    "price": "450.22",
    "category": "",
    "description": "FKGJKT Desktop Makeup LED Double-Sided Fingerprint-Proof 360 Degree Rotating Double-Sided",
    "image_url": "https://hallam-agency.com/static/products/FKGJKT_Desktop_Makeup_LED.jpg"
  },
  {
    "id": "310",
    "name": "SAMSUNG Galaxy Z Flip 4",
    "price": "386.95",
    "category": "",
    "description": "SAMSUNG Galaxy Z Flip 4 Factory Unlocked SM-F721U1 256GB Blue (Renewed)",
    "image_url": "https://hallam-agency.com/static/products/SAMSUNG_Galaxy_Z_Flip_4_.jpg"
  },
  {
    "id": "309",
    "name": "OnePlus 10T",
    "price": "489.00",
    "category": "",
    "description": "OnePlus 10T | Moonstone Black | 5G Unlocked Android Smartphone U.S Version | 16GB RAM+256GB Storage | 120Hz Fluid AMOLED Display | Triple Camera 50+8+2MP, 16MP | 125W SuperVOOC Charging",
    "image_url": "https://hallam-agency.com/static/products/OnePlus_10T_.jpg"
  },
  {
    "id": "308",
    "name": "Google Pixel 7a",
    "price": "490.76",
    "category": "",
    "description": "Google Pixel 7a - Unlocked Android Cell Phone - Smartphone with Wide Angle Lens and 24-Hour Battery - 128 GB -  Sea",
    "image_url": "https://hallam-agency.com/static/products/Google_Pixel_7a.jpg"
  },
  {
    "id": "307",
    "name": "Walnut Baby Sofa Chair Cushion Cartoon Crown",
    "price": "467.20",
    "category": "",
    "description": "Walnut Baby Sofa Chair Cushion Cartoon Crown Plush Seat Pads Floor Cushions Comfortable Filler Cradle Mat for Toddler Children (Color : Gray)",
    "image_url": "https://hallam-agency.com/static/products/Walnut_Baby_Sofa_Chair_Cushion_Cartoon_Crown_.jpg"
  },
  {
    "id": "306",
    "name": "Console Table Mirrored Finished",
    "price": "499.99",
    "category": "",
    "description": "Modern Console Table Mirrored Finished, Glam Style W Silver Entryway Table Inlay with Sparkly Crushed Crystals, 35 inches Contemporary Accent Table for Living Room Hallway Entrance",
    "image_url": "https://hallam-agency.com/static/products/Console_Table_Mirrored_Finished.jpg"
  },
  {
    "id": "305",
    "name": "Harlie & Stone Outdoor",
    "price": "469.99",
    "category": "",
    "description": "Harlie & Stone Outdoor Swivel Rocker Patio Chairs Set of 2 and Matching Side Table - 3 Piece Wicker Patio Bistro Set with Premium Fabric Cushions Outdoor Furniture (Dark Wicker Chair Beige Cushion)",
    "image_url": "https://hallam-agency.com/static/products/Harlie_&_Stone_Outdoor.jpg"
  },
  {
    "id": "304",
    "name": "Wave Water Bed Mattress",
    "price": "455.90",
    "category": "",
    "description": "50% Mediume Wave Water Bed Mattress, PVC Softside Water Bed with Smart Thermostats, Durable and Foldable Water Bed Set for The Elderly, Children and Adults (Queen-60\u00d780)",
    "image_url": "https://hallam-agency.com/static/products/Wave_Water_Bed_Mattress.jpg"
  },
  {
    "id": "303",
    "name": "HUAUR Genuine Leather",
    "price": "479.99",
    "category": "",
    "description": "HUAUR Genuine Leather Modern Executive Chair High-Back Support 90 to 150 Degrees Tilt and Upholstered Home Desk Chair with Base 360LB Capacity Swivel Computer Office Chair (Brown)",
    "image_url": "https://hallam-agency.com/static/products/HUAUR_Genuine_Leather_.jpg"
  },
  {
    "id": "302",
    "name": "INNOVAR Solid Wood Triple Motor",
    "price": "499.99",
    "category": "",
    "description": "INNOVAR Solid Wood Triple Motor L Shaped Standing Desk, 63 x 55 inch Corner Stand Up Desk, Adjustable Height Home Office Desk, White Frame/Nature Top",
    "image_url": "https://hallam-agency.com/static/products/INNOVAR_Solid_Wood_Triple_Motor.jpg"
  },
  {
    "id": "301",
    "name": "Sea Turtle End Table",
    "price": "489.47",
    "category": "",
    "description": "Sea Turtle End Table",
    "image_url": "https://hallam-agency.com/static/products/Sea_Turtle_End_Table.jpg"
  },
  {
    "id": "300",
    "name": "ANZO USA 311291",
    "price": "408.54",
    "category": "",
    "description": "ANZO USA 311291 CHEVY SILVERADO 14-18 L.E.D TAIL LIGHTS CHROME HOUSING CLEAR LENS (SEQUENTIAL SIGNAL",
    "image_url": "https://hallam-agency.com/static/products/ANZO_USA_311291.jpg"
  },
  {
    "id": "299",
    "name": "Poly - Sync 60 Smart Speakerphone",
    "price": "410.00",
    "category": "",
    "description": "Poly - Sync 60 Smart Speakerphone for Conference Rooms (Plantronics) - Connect to PC/Mac via Combined USB-A/USB-C Cable, Smartphones via Bluetooth - Works with Teams (Certified), Zoom & More",
    "image_url": "https://hallam-agency.com/static/products/Poly_-_Sync_60_Smart_Speakerphone_.jpg"
  },
  {
    "id": "298",
    "name": "All-Clad HA1 Hard Anodized Nonstick Cookware",
    "price": "410.97",
    "category": "",
    "description": "All-Clad HA1 Hard Anodized Nonstick Cookware Set 10 Piece Induction Pots and Pans Black",
    "image_url": "https://hallam-agency.com/static/products/All-Clad_HA1_Hard_Anodized_Nonstick_Cookware_.jpg"
  },
  {
    "id": "297",
    "name": "Samsonite Winfield",
    "price": "420.38",
    "category": "",
    "description": "Samsonite Winfield 2 Hardside Luggage with Spinner Wheels, 3-Piece Set (20/24/28), Charcoal",
    "image_url": "https://hallam-agency.com/static/products/Samsonite_Winfield_.jpg"
  },
  {
    "id": "296",
    "name": "SAMSUNG Galaxy Watch",
    "price": "400.00",
    "category": "",
    "description": "SAMSUNG Galaxy Watch 5 Pro 45mm Bluetooth Smartwatch w/ Body, Health, Fitness and Sleep Tracker, Improved Battery, Sapphire Crystal Glass, GPS Route Tracking, Titanium Frame, US Version, Black",
    "image_url": "https://hallam-agency.com/static/products/SAMSUNG_Galaxy_Watch.jpg"
  },
  {
    "id": "295",
    "name": "Amazfit T-Rex Ultra Smart Watch",
    "price": "399.99",
    "category": "",
    "description": "Amazfit T-Rex Ultra Smart Watch for Men, 20-Day Battery Life, 30m Freediving, Dual-Band GPS & Offline Map Support, Mud-Resistant & 100m Water-Resistant, Military-Grade Outdoor GPS Sports Watch, Sahara",
    "image_url": "https://hallam-agency.com/static/products/Amazfit_T-Rex_Ultra_Smart_Watch.jpg"
  },
  {
    "id": "294",
    "name": "AMD Ryzen\u2122",
    "price": "313.74",
    "category": "",
    "description": "AMD Ryzen\u2122 7 5800X3D 8-core, 16-Thread Desktop Processor with AMD 3D V-Cache\u2122 Technology",
    "image_url": "https://hallam-agency.com/static/products/AMD_Ryzen\u2122.jpg"
  },
  {
    "id": "293",
    "name": "Home Tankless Water Heater",
    "price": "401.62",
    "category": "",
    "description": "GE APPLIANCES 24 kW 240v Whole Home Tankless Water Heater | Electric Water Heater with Digital Temperature Control| 24000 Watts | 5.3 Gallons per Minute, Diamond Gray (GE24DNHPDG)",
    "image_url": "https://hallam-agency.com/static/products/Home_Tankless_Water_Heater_.jpg"
  },
  {
    "id": "292",
    "name": "LG UltraFine 27-Inch",
    "price": "407.00",
    "category": "",
    "description": "LG UltraFine 27-Inch Computer Monitor 27UP850N-W, IPS 4K with VESA DisplayHDR400 and USB Type-C, White",
    "image_url": "https://hallam-agency.com/static/products/LG_UltraFine_27-Inch_.jpg"
  },
  {
    "id": "291",
    "name": "Dr Infrared Heater",
    "price": "401.77",
    "category": "",
    "description": "Dr Infrared Heater DR-9RC1125 Heating Cables for Pipes and roof, 125 FT, Black",
    "image_url": "https://hallam-agency.com/static/products/Dr_Infrared_Heater_.jpg"
  },
  {
    "id": "290",
    "name": "Dorman 674-486",
    "price": "416.99",
    "category": "",
    "description": "Dorman 674-486 Front Driver Side Pre-Catalytic Converter - Not CARB Compliant Compatible with Select Chevrolet/GMC Models (Made in USA)",
    "image_url": "https://hallam-agency.com/static/products/Dorman_674-486.jpg"
  },
  {
    "id": "289",
    "name": "NETGEAR 28-Port PoE",
    "price": "419.21",
    "category": "",
    "description": "NETGEAR 28-Port PoE Gigabit Ethernet Smart Switch (GS728TPP) - Managed, Optional Insight Cloud Management, 24 x PoE+ @ 380W, 4 x 1G SFP, Desktop or Rackmount, and Limited Lifetime Protection",
    "image_url": "https://hallam-agency.com/static/products/NETGEAR_28-Port_PoE.jpg"
  },
  {
    "id": "288",
    "name": "TOTO SW3084",
    "price": "402.10",
    "category": "",
    "description": "TOTO SW3084#01 WASHLET C5 Electronic Bidet Toilet Seat with PREMIST and EWATER+ Wand Cleaning, Elongated, Cotton White",
    "image_url": "https://hallam-agency.com/static/products/TOTO_SW3084.jpg"
  },
  {
    "id": "287",
    "name": "EARTHLITE Portable Massage Table LUNA",
    "price": "400.59",
    "category": "",
    "description": "EARTHLITE Portable Massage Table LUNA - Ultra-Lightweight, Patented Aluminum Reiki Frame incl. Flex-Rest Face Cradle & Carry Case (29lb)",
    "image_url": "https://hallam-agency.com/static/products/EARTHLITE_Portable_Massage_Table_LUNA.jpg"
  },
  {
    "id": "286",
    "name": "Klein Tools",
    "price": "405.36",
    "category": "",
    "description": "Klein Tools 1692-5 Chicago Grip-for Extra-High-Strength Cables, Messenger, Guy Strand",
    "image_url": "https://hallam-agency.com/static/products/Klein_Tools_.jpg"
  },
  {
    "id": "285",
    "name": "Olee Sleep Queen Mattress",
    "price": "300.00",
    "category": "",
    "description": "Olee Sleep Queen Mattress, 10 Inch Plush Cloud Hybrid Mattress, Gel Infused Memory Foam, Pocket Spring for Support and Pressure Relief, CertiPUR-US Certified, Bed-in-a-Box, Soft, Queen Size",
    "image_url": "https://hallam-agency.com/static/products/Olee_Sleep_Queen_Mattress.jpg"
  },
  {
    "id": "284",
    "name": "Drill",
    "price": "300.00",
    "category": "",
    "description": "Nitto Kohki ADR-100 Air Drill, 3/8\" Chuck Size",
    "image_url": "https://hallam-agency.com/static/products/Drill.jpg"
  },
  {
    "id": "283",
    "name": "Oakley MOD7",
    "price": "349.95",
    "category": "",
    "description": "Oakley MOD7 Snow Helmet Color:Blackout/Prizmsapphreird",
    "image_url": "https://hallam-agency.com/static/products/Oakley_MOD7_.jpg"
  },
  {
    "id": "282",
    "name": "USA Baseball Bat",
    "price": "249.99",
    "category": "",
    "description": "Louisville Slugger 2023 Atlas (-12) USA Baseball Bat",
    "image_url": "https://hallam-agency.com/static/products/USA_Baseball_Bat.jpg"
  },
  {
    "id": "281",
    "name": "Godox V860III-C Flash w",
    "price": "318.00",
    "category": "",
    "description": "Godox V860III-C Flash w/XProII-C Trigger for Canon, Camera Flash Speedlite 7.2V/2600mAh Li-ion Battery, 2.4G Wireless HSS 1/8000 1.5s Recycle Time 10 Levels LED Modeling Light for Canon EOS Cameras",
    "image_url": "https://hallam-agency.com/static/products/Godox_V860III-C_Flash_w.jpg"
  },
  {
    "id": "280",
    "name": "Canon",
    "price": "399.00",
    "category": "",
    "description": "Canon Speedlite EL-5Canon Speedlite EL-5",
    "image_url": "https://hallam-agency.com/static/products/Canon_.jpg"
  },
  {
    "id": "279",
    "name": "Trend Airshield Pro Respirator",
    "price": "395.12",
    "category": "",
    "description": "Trend Airshield Pro Respirator & Face Shield Bundle with Replacement Visor Overlays and Additional Twin Air Filters, AIR/PRO/D5",
    "image_url": "https://hallam-agency.com/static/products/Trend_Airshield_Pro_Respirator.jpg"
  },
  {
    "id": "278",
    "name": "SAMSUNG Galaxy A54",
    "price": "349.99",
    "category": "",
    "description": "SAMSUNG Galaxy A54 5G A Series Cell Phone, Factory Unlocked Android Smartphone, 128GB w/ 6.4\u201d Fluid Display Screen, Hi Res Camera, Long Battery Life, Refined Design, US Version, 2023, Awesome Black",
    "image_url": "https://hallam-agency.com/static/products/SAMSUNG_Galaxy_A54_.jpg"
  },
  {
    "id": "277",
    "name": "Pro WS W680",
    "price": "313.99",
    "category": "",
    "description": "Pro WS W680-ACE Intel W680 LGA 1700 ATX Workstation Motherboard,2xPCIe 5.0x16 Slot,DDR5,ECC Memory,2x2.5 Gb LAN,3X M.2 Slots,USB 3.2 Gen 2x2 Front Panel,SlimSAS,BMC Header,Thunderbolt 4Header,ACCE.",
    "image_url": "https://hallam-agency.com/static/products/Pro_WS_W680.jpg"
  },
  {
    "id": "276",
    "name": "Garmin Instinct 2X Solar",
    "price": "377.81",
    "category": "",
    "description": "Garmin Instinct 2X Solar, Rugged GPS Smartwatch, Built-in Flashlight, Solar Charging Capability, Multi-Band GNSS, Graphite",
    "image_url": "https://hallam-agency.com/static/products/Garmin_Instinct_2X_Solar.jpg"
  },
  {
    "id": "275",
    "name": "Rubbermaid",
    "price": "305.00",
    "category": "",
    "description": "Rubbermaid Commercial Products Heavy Duty 3-Shelf Rolling Service/Utility/Push Cart, 300 lbs. Capacity, White, for Foodservice/Restaurant/Cleaning (FG409100OWHT)",
    "image_url": "https://hallam-agency.com/static/products/Rubbermaid_.jpg"
  },
  {
    "id": "274",
    "name": "Diamond Stud Earrings",
    "price": "329.25",
    "category": "",
    "description": "Amazon Collection 14K Gold Round-Cut Diamond Stud Earrings (1/4-2 cttw, J-K Color, I2-I3 Clarity)",
    "image_url": "https://hallam-agency.com/static/products/Diamond_Stud_Earrings_.jpg"
  },
  {
    "id": "273",
    "name": "Gregory",
    "price": "399.95",
    "category": "",
    "description": "Gregory Mountain Products Women Deva 80 Pro, Lava Grey, Small",
    "image_url": "https://hallam-agency.com/static/products/Gregory_.jpg"
  },
  {
    "id": "272",
    "name": "MSI Gaming GeForce",
    "price": "300.00",
    "category": "",
    "description": "MSI Gaming GeForce RTX 4060 8GB GDRR6 128-Bit HDMI/DP Nvlink TORX Fan 4.0 Ada Lovelace Architecture Graphics Card (RTX 4060 Ventus 2X Black 8G OC)",
    "image_url": "https://hallam-agency.com/static/products/MSI_Gaming_GeForce.jpg"
  },
  {
    "id": "271",
    "name": "Heavy Duty Shallow Well Pump",
    "price": "323.27",
    "category": "",
    "description": "WAYNE SWS75-3/4 HP Cast Iron Shallow Jet Well Pump - Up to 510 Gallons Per Hour - Heavy Duty Shallow Well Pump",
    "image_url": "https://hallam-agency.com/static/products/_Heavy_Duty_Shallow_Well_Pump.jpg"
  },
  {
    "id": "270",
    "name": "Pendant Necklace",
    "price": "393.70",
    "category": "",
    "description": "Amazon Collection 14k Gold Bezel Set Solitaire Adjustable Pendant Necklace, 16\" + 2\" Extender",
    "image_url": "https://hallam-agency.com/static/products/Pendant_Necklace.jpg"
  },
  {
    "id": "269",
    "name": "Qanba Q7",
    "price": "320.00",
    "category": "",
    "description": "Qanba Q7 Obsidian 2 Wired Joystick for PlayStation 5/4 and PC",
    "image_url": "https://hallam-agency.com/static/products/Qanba_Q7.jpg"
  },
  {
    "id": "268",
    "name": "ghd Duet Style",
    "price": "399.00",
    "category": "",
    "description": "ghd Duet Style \u2015 2-in-1 Flat Iron Hair Straightener + Hair Dryer, Hot Air Styler to Transform Hair from Wet to Styled",
    "image_url": "https://hallam-agency.com/static/products/ghd_Duet_Style.jpg"
  },
  {
    "id": "267",
    "name": "DEWALT 20V MAX XR",
    "price": "369.00",
    "category": "",
    "description": "DEWALT 20V MAX XR Drywall Screw Gun and Impact Driver, Power Tool Combo Kit, 2 Batteries and Charger Included (DCK268P2",
    "image_url": "https://hallam-agency.com/static/products/DEWALT_20V_MAX_XR.jpg"
  },
  {
    "id": "266",
    "name": "Educator FOB 300",
    "price": "399.99",
    "category": "",
    "description": "Educator FOB 300 Yard Dog Training Collar with Remote and Finger Button, Humane Stimulation, Pavlovian Tone, Waterproof, Odorproof Biothane Collar, Night Light, Rechargeable, 2 Dog (USA Only), Black",
    "image_url": "https://hallam-agency.com/static/products/Educator_FOB_300.jpg"
  },
  {
    "id": "265",
    "name": "Bat",
    "price": "319.99",
    "category": "",
    "description": "Bat 2023 Avenge Pro Balanced Dual Stamp USSSA, ASA (USA), NSA, ISA, WBSC Slowpitch Softball Bat",
    "image_url": "https://hallam-agency.com/static/products/Bat_.jpg"
  },
  {
    "id": "264",
    "name": "Pyramid Time",
    "price": "329.97",
    "category": "",
    "description": "Pyramid Time Systems, Pyramid 5000HD Heavy Duty Steel Auto Totaling Time Clock, includes 25 time cards, ribbon, 2 security keys and user guide, Made in the USA, Black",
    "image_url": "https://hallam-agency.com/static/products/Pyramid_Time.jpg"
  },
  {
    "id": "263",
    "name": "Persol",
    "price": "367.00",
    "category": "",
    "description": "Persol Po3315s Rectangular Sunglasses",
    "image_url": "https://hallam-agency.com/static/products/Persol.jpg"
  },
  {
    "id": "262",
    "name": "Travelpro",
    "price": "314.49",
    "category": "",
    "description": "Travelpro Platinum Elite Hardside Expandable Spinner Wheel Luggage TSA Lock Hard Shell Polycarbonate Suitcase, Dark Sky Blue, Compact Carry On 20-Inch",
    "image_url": "https://hallam-agency.com/static/products/Travelpro_.jpg"
  },
  {
    "id": "261",
    "name": "TEKTON",
    "price": "300.00",
    "category": "",
    "description": "TEKTON 3/8 Inch Drive 6-Point Flare Nut Crowfoot Wrench Set, 21-Piece (5/16-3/4 in., 8-19 mm) with Keys | WCF91320 Visit the TEKTON Store",
    "image_url": "https://hallam-agency.com/static/products/TEKTON_.jpg"
  },
  {
    "id": "260",
    "name": "Telescope 130EQ",
    "price": "326.99",
    "category": "",
    "description": "Telescope 130EQ Newtonian Reflector Telescopes for Adults, Professional Telescopes for Adults Astronomy, Comes with 1.5X Barlow Lens Smartphone Adapter & 13% T Moon Filter",
    "image_url": "https://hallam-agency.com/static/products/Telescope_130EQ.jpg"
  },
  {
    "id": "259",
    "name": "Toilet Butler",
    "price": "268.99",
    "category": "",
    "description": "Blomus Menoto Toilet Butler, Black, One Size",
    "image_url": "https://hallam-agency.com/static/products/Toilet_Butler.jpg"
  },
  {
    "id": "258",
    "name": "Silver Medium Size Shisha",
    "price": "269.99",
    "category": "",
    "description": "Amy Deluxe Little Stick Hookah Silver Medium Size Shisha",
    "image_url": "https://hallam-agency.com/static/products/Silver_Medium_Size_Shisha.jpg"
  },
  {
    "id": "257",
    "name": "Display Cigar Humidor Case",
    "price": "288.00",
    "category": "",
    "description": "Prestige Import Group Roosevelt Wood Base & Top 250 Count Acrylic Display Cigar Humidor Case with 9 Bins & Hygrometer",
    "image_url": "https://hallam-agency.com/static/products/Display_Cigar_Humidor_Case.jpg"
  },
  {
    "id": "256",
    "name": "Display Humidor",
    "price": "267.30",
    "category": "",
    "description": "Prestige Import Group - The Diamond Plate & Glass 360\u00b0 View Display Humidor - Capacity: 250",
    "image_url": "https://hallam-agency.com/static/products/Display_Humidor_.jpg"
  },
  {
    "id": "255",
    "name": "Microfiber Car Wash or Hand Towels",
    "price": "263.82",
    "category": "",
    "description": "Pro-Clean Basics A73109 Microfiber Car Wash or Hand Towels, Terry High, 290 GSM, Lint Free, Red, 16\" x 27\", Pack of 180",
    "image_url": "https://hallam-agency.com/static/products/Microfiber_Car_Wash_or_Hand_Towels.jpg"
  },
  {
    "id": "254",
    "name": "Smell Proof Bags",
    "price": "250.99",
    "category": "",
    "description": "Loud Lock Mylar Bags Smell Proof - 1000 Count Black, 1/4 Oz 1000ct 6.7\" x 4\" 6mil Thickness - Child Resistant - Grip n Pull",
    "image_url": "https://hallam-agency.com/static/products/Smell_Proof_Bags.jpg"
  },
  {
    "id": "253",
    "name": "Disposable Party Plates",
    "price": "299.00",
    "category": "",
    "description": "Pooja Bazar Disposable Party Plates, 9 Compartment Round Plastic Thali - Pack of 200 (Silver)",
    "image_url": "https://hallam-agency.com/static/products/Disposable_Party_Plates.jpg"
  },
  {
    "id": "252",
    "name": "Handheld Steamer",
    "price": "299.00",
    "category": "",
    "description": "Laurastar IGGI Handheld Steamer in Pure White: Disinfects Fabrics & More",
    "image_url": "https://hallam-agency.com/static/products/Handheld_Steamer.jpg"
  },
  {
    "id": "251",
    "name": "Plastic Ice Bags",
    "price": "259.80",
    "category": "",
    "description": "Party Bargains Plastic Ice Bags 10 lb - 1000 Count, size: 20 x 12 inch. With a Drawstring Closure. Heavy Duty 44 Micron, Durable Ice-bag Storage",
    "image_url": "https://hallam-agency.com/static/products/Plastic_Ice_Bags.jpg"
  },
  {
    "id": "250",
    "name": "Gardner GT200 Insect Light",
    "price": "297.24",
    "category": "",
    "description": "Gardner GT200 Insect Light",
    "image_url": "https://hallam-agency.com/static/products/Gardner_GT200_Insect_Light.jpg"
  },
  {
    "id": "249",
    "name": "Renaissance Wax",
    "price": "252.35",
    "category": "",
    "description": "Renaissance Wax 3 Liter Polish Micro-crystalline",
    "image_url": "https://hallam-agency.com/static/products/Renaissance_Wax.jpg"
  },
  {
    "id": "248",
    "name": "Stage Resin",
    "price": "298.00",
    "category": "",
    "description": "Unger HydroPower Ultra 1-Stage Resin - 3 Bags",
    "image_url": "https://hallam-agency.com/static/products/Stage_Resin_.jpg"
  },
  {
    "id": "247",
    "name": "Disposable Towels",
    "price": "273.20",
    "category": "",
    "description": "Disposable Towels - 500ct 8 x 8 inch pre-moistened 100% cotton towels (Lemon/Lavender)",
    "image_url": "https://hallam-agency.com/static/products/Disposable_Towels.jpg"
  },
  {
    "id": "246",
    "name": "Portable Toilet Bags",
    "price": "269.00",
    "category": "",
    "description": "Cleanwaste WAG Portable Toilet Bags-100-Pack",
    "image_url": "https://hallam-agency.com/static/products/Portable_Toilet_Bags.jpg"
  },
  {
    "id": "245",
    "name": "XIFEI Cigar Cutter Set",
    "price": "286.98",
    "category": "",
    "description": "XIFEI Cigar Cutter Set 8 Piece Cigar Punch & Ashtray & Cigar tube & Cigar Lighter& Cigar Stand Luxury Accessories Cigar Smoking Gift Set",
    "image_url": "https://hallam-agency.com/static/products/XIFEI_Cigar_Cutter_Set_.jpg"
  },
  {
    "id": "244",
    "name": "Hard Roll Towel Dispenser",
    "price": "283.95",
    "category": "",
    "description": "Kimberly-Clark Professional Electronic Hard Roll Towel Dispenser, White, 1.75\" Core Size",
    "image_url": "https://hallam-agency.com/static/products/Hard_Roll_Towel_Dispenser.jpg"
  },
  {
    "id": "243",
    "name": "300 Counts Large humidor",
    "price": "299.99",
    "category": "",
    "description": "50L Thermostatic Electric Humidor, 300 Counts Large humidor, Cooling and Heating Temperature Control Cabinet with Spanish Cedar Wood Shelves & Hygrometer, Gift for Men Father Husband",
    "image_url": "https://hallam-agency.com/static/products/300_Counts_Large_humidor.jpg"
  },
  {
    "id": "242",
    "name": "Temperature Control Cabinet",
    "price": "289.99",
    "category": "",
    "description": "KingChii 48L Electric Cigar Humidors, Temperature Control Cabinet with Spanish Cedar Wood Shelves & Drawer Hygrometer Gifts For Men - Father Day Gifts (300 Counts Capacity)",
    "image_url": "https://hallam-agency.com/static/products/Temperature_Control_Cabinet.jpg"
  },
  {
    "id": "241",
    "name": "Glass Top Humidor",
    "price": "299.99",
    "category": "",
    "description": "CASE ELEGANCE Military Glass Top Humidor with Thick Cedar, Easy humidification System, Accurate Digital Hygrometer - Black Edition",
    "image_url": "https://hallam-agency.com/static/products/Glass_Top_Humidor.jpg"
  },
  {
    "id": "240",
    "name": "Humidors Temperature Control",
    "price": "269.99",
    "category": "",
    "description": "KingChii 33L Electric Cigar Humidors Temperature Control System, Cooling & Heating Humidor Cabinet with Spanish Cedar Wood Shelves & Hygrometer",
    "image_url": "https://hallam-agency.com/static/products/Humidors_Temperature_Control.jpg"
  },
  {
    "id": "239",
    "name": "Electronic Humidifier",
    "price": "279.00",
    "category": "ELECTRONICS",
    "description": "Cigar Oasis Magna 3.0 Electronic Humidifier For Cabinet, Cigar Chest, Armoire, Or Tower Humidors (10-50 Cubic Ft.)",
    "image_url": "https://hallam-agency.com/static/products/Electronic_Humidifier.jpg"
  },
  {
    "id": "238",
    "name": "NiMH Rechargeable Battery",
    "price": "249.99",
    "category": "",
    "description": "Tenergy Premium D Size 10,000mAh High Capacity High Rate NiMH Rechargeable Battery - UL Certified, 48 Pack",
    "image_url": "https://hallam-agency.com/static/products/NiMH_Rechargeable_Battery.jpg"
  },
  {
    "id": "237",
    "name": "Sporicidal NaDCC Tablet Disinfectant",
    "price": "245.00",
    "category": "",
    "description": "PurTabs 3.3 gram Sporicidal NaDCC Tablet Disinfectant - Multipurpose, Sporicidal, Concentrated Dissolving Tabs for Bulk Solution, for EvaClean Protexus Electrostatic Backpack Sprayer, Case of 6 Packs",
    "image_url": "https://hallam-agency.com/static/products/Sporicidal_NaDCC_Tablet_Disinfectant.jpg"
  },
  {
    "id": "236",
    "name": "Plastic Fixi - Clamp",
    "price": "216.38",
    "category": "",
    "description": "Unger FIXI0 Plastic Fixi - Clamp (Case of 5)",
    "image_url": "https://hallam-agency.com/static/products/Plastic_Fixi_-_Clamp_.jpg"
  },
  {
    "id": "235",
    "name": "Comet Plastic Portion",
    "price": "200.69",
    "category": "",
    "description": "WNA P20 Comet Plastic Portion/Shot Glass, 2 oz., Clear (Case of 2500)",
    "image_url": "https://hallam-agency.com/static/products/Comet_Plastic_Portion.jpg"
  },
  {
    "id": "234",
    "name": "Towels Cleaning Cloths",
    "price": "214.99",
    "category": "",
    "description": "Cotton Terry Towels Cleaning Cloths, 100% Cotton Terry Cloth Bar Rags White Bar Towels, Multipurpose High Absorbent Terry Towels for Cleaning Auto Detailing or Painters- White- 12\"x12\" (500 Pack)",
    "image_url": "https://hallam-agency.com/static/products/Towels_Cleaning_Cloths.jpg"
  },
  {
    "id": "233",
    "name": "Pet 300W Cordless Vacuum",
    "price": "229.98",
    "category": "",
    "description": "BISSELL Cleanview XR Pet 300W Cordless Vacuum with Removable Battery, 3797V",
    "image_url": "https://hallam-agency.com/static/products/Pet_300W_Cordless_Vacuum.jpg"
  },
  {
    "id": "232",
    "name": "Child Resistant Grip",
    "price": "249.99",
    "category": "",
    "description": "Loud Lock Mylar Bags Child Resistant Grip N Pull 1/4 Ounce All White - 1000 Count 6.7\" x 4\" 6mill Thickness - Mylar Bags For Food Storage - Resealable Bags",
    "image_url": "https://hallam-agency.com/static/products/Child_Resistant_Grip.jpg"
  },
  {
    "id": "231",
    "name": "Pre-Rolled Cones",
    "price": "229.00",
    "category": "",
    "description": "Futurola King Size Pre-Rolled Cones (Blunt, Pack of 400) - 109mm Cone, 26mm Filter - Clean Taste, Smooth Burning & Additives Free",
    "image_url": "https://hallam-agency.com/static/products/Pre-Rolled_Cones_.jpg"
  },
  {
    "id": "230",
    "name": "Extended Twist-and-Lock",
    "price": "227.88",
    "category": "",
    "description": "Impact 3106 Extended Twist-and-Lock Lambswool Duster with White Handle, 60\" Length (Case of 12)",
    "image_url": "https://hallam-agency.com/static/products/Extended_Twist-and-Lock_.jpg"
  },
  {
    "id": "229",
    "name": "Tenergy 6LR61 9V Alkaline Battery",
    "price": "229.99",
    "category": "",
    "description": "Tenergy 6LR61 9V Alkaline Battery, Non-Rechargeable Battery for Smoke Alarms, Guitar Pickups, Microphones and More, 240 Pack",
    "image_url": "https://hallam-agency.com/static/products/Tenergy_6LR61_9V_Alkaline_Battery.jpg"
  },
  {
    "id": "228",
    "name": "Bamboo Cutlery Set",
    "price": "239.99",
    "category": "",
    "description": "Pre Rolled Napkin and Bamboo Cutlery Set - 300Pack Bamboo Utensils/Compostable Cutlery(300 Forks, 300 Knives, 300 Spoons, 300 Napkins), Biodegradable Wrapped Cutlery for Party, Banquet, Wedding",
    "image_url": "https://hallam-agency.com/static/products/Bamboo_Cutlery_Set.jpg"
  },
  {
    "id": "227",
    "name": "Brushed Chrome lighter",
    "price": "236.02",
    "category": "",
    "description": "S.T. Dupont Defi Extreme Lighter - Brushed Chrome",
    "image_url": "https://hallam-agency.com/static/products/Brushed_Chrome.jpg"
  },
  {
    "id": "226",
    "name": "Hand Clothes Wringer",
    "price": "229.99",
    "category": "",
    "description": "The Solid Stainless Steel Industrial Model, Wisemen Hand Clothes Wringer, Car Detailers, Washing Services, Made In USA",
    "image_url": "https://hallam-agency.com/static/products/Hand_Clothes_Wringer.jpg"
  },
  {
    "id": "225",
    "name": "Injection Sprayer",
    "price": "225.85",
    "category": "",
    "description": "Hydro-Force Revolution Injection Sprayer",
    "image_url": "https://hallam-agency.com/static/products/Injection_Sprayer.jpg"
  },
  {
    "id": "224",
    "name": "Touchless Sensor Trash Can",
    "price": "219.99",
    "category": "",
    "description": "iTouchless 23 Gallon Touchless Sensor Trash Can with Odor Control System & Wheels, 87 Liter Commercial Size Automatic Garbage Bin, Brushed Stainless Steel",
    "image_url": "https://hallam-agency.com/static/products/Touchless_Sensor_Trash_Can.jpg"
  },
  {
    "id": "223",
    "name": "Military Glass Top Humido",
    "price": "229.99",
    "category": "",
    "description": "CASE ELEGANCE Military Glass Top Humidor with Thick Cedar, Easy humidification System, Accurate Digital Hygrometer - Green",
    "image_url": "https://hallam-agency.com/static/products/Military_Glass_Top_Humido.jpg"
  },
  {
    "id": "222",
    "name": "Heating Control System",
    "price": "239.99",
    "category": "",
    "description": "KingChii 26L Electric Cigar Humidors Cooling, Heating Control System, Electronic Humidor Cabinet with Spanish Cedar Wood Shelves & Hygrometer Gifts For Men - Father Day Gifts (4 Layers 200 Capacity)",
    "image_url": "https://hallam-agency.com/static/products/Heating_Control_System.jpg"
  },
  {
    "id": "221",
    "name": "Residential Bug Fighter",
    "price": "232.24",
    "category": "",
    "description": "Flowtron MC9000 Residential Bug Fighter, Green",
    "image_url": "https://hallam-agency.com/static/products/Residential_Bug_Fighter.jpg"
  },
  {
    "id": "220",
    "name": "Industrial Disposable Gloves",
    "price": "230.98",
    "category": "",
    "description": "GLOVEWORKS HD Green Nitrile Industrial Disposable Gloves, 8 Mil, Latex-Free, Raised Diamond Texture, X-Large, Case of 1000",
    "image_url": "https://hallam-agency.com/static/products/Industrial_Disposable_Gloves.jpg"
  },
  {
    "id": "219",
    "name": "HD Black Nitrile Gloves",
    "price": "230.98",
    "category": "",
    "description": "GLOVEWORKS HD Black Nitrile Gloves, 6 mil Nitrile Disposable Gloves, Latex Free Gloves Mechanics Gloves",
    "image_url": "https://hallam-agency.com/static/products/HD_Black_Nitrile_Gloves.jpg"
  },
  {
    "id": "218",
    "name": "Household Garbage Disposal",
    "price": "211.59",
    "category": "",
    "description": "InSinkErator Evolution Septic Assist 3/4 HP Household Garbage Disposal",
    "image_url": "https://hallam-agency.com/static/products/Household_Garbage_Disposal.jpg"
  },
  {
    "id": "217",
    "name": "Automatic Pill Dispenser Frosted Lid",
    "price": "159.99",
    "category": "",
    "description": "LiveFine Smart WiFi Automatic Pill Dispenser Frosted Lid | 28-Day Medication Organizer Up to 9 Doses Per Day for Care Monitoring with Lock Key, Light/Sound Alarms for Prescriptions & Vitamins",
    "image_url": "https://hallam-agency.com/static/products/Automatic_Pill_Dispenser_Frosted_Lid.jpg"
  },
  {
    "id": "216",
    "name": "Cervical Spine Disc Hydrator",
    "price": "189.00",
    "category": "",
    "description": "Posture Pump\u00ae Neck Exercising Dual Cervical Spine Disc Hydrator\u00ae Pump | Relieves Neck & Upper Back Pain Stiffness | Neck Shoulder Pain Relief Posture Control (Dual Air Cell Model 1400-D)",
    "image_url": "https://hallam-agency.com/static/products/Cervical_Spine_Disc_Hydrator.jpg"
  },
  {
    "id": "215",
    "name": "Adjustable Relaxing System",
    "price": "158.95",
    "category": "",
    "description": "Luxone 5 Pcs Adjustable Relaxing System w/Leg Elevation Pillow - Perfect Orthopedic Pillow Set for After Surgery - Memory Foam Bed Wedge Pillows for Back Support, Pain Relief & Recovery",
    "image_url": "https://hallam-agency.com/static/products/Adjustable_Relaxing_System_.jpg"
  },
  {
    "id": "214",
    "name": "Muscle Stimulator EMS",
    "price": "166.64",
    "category": "",
    "description": "Compex Mini Wireless Electric Muscle Stimulator EMS with Tens 2 Pods, Smartphone Compatible with Mobile App Apple & Android for Workouts & Training Log",
    "image_url": "https://hallam-agency.com/static/products/Muscle_Stimulator_EMS.jpg"
  },
  {
    "id": "213",
    "name": "Sliding Shower Chair",
    "price": "199.00",
    "category": "",
    "description": "Sliding Shower Chair HydroGlyde Premium Heavy Duty, Padded Bathtub Transfer Bench with Cut Out Seat, for Bath Tub, Adjustable Legs, and Safety Belt, Quick Tool-Less Assembly, Blue",
    "image_url": "https://hallam-agency.com/static/products/Sliding_Shower_Chair.jpg"
  },
  {
    "id": "212",
    "name": "Cold Therapy System",
    "price": "189.00",
    "category": "",
    "description": "Cold Therapy System with Universal Pad for Hip, Back or Knee \u2014 Post-Surgery Care, Back Surgeries, Spinal Fusion, Hip Replacement, Osteoarthritis, ACL, MCL, Swelling, Sprains \u2014 Cryotherapy Freeze Kit",
    "image_url": "https://hallam-agency.com/static/products/Cold_Therapy_System.jpg"
  },
  {
    "id": "211",
    "name": "Bed Wedge Pillows Set",
    "price": "109.95",
    "category": "",
    "description": "AllSett Health 4 PC Bed Wedge Pillows Set - Orthopedic Wedge Pillow for Sleeping with Memory Foam | Multi Angle Relief System for Back, Neck, Shoulder, and Leg - Machine Washable Cover",
    "image_url": "https://hallam-agency.com/static/products/Bed_Wedge_Pillows_Set.jpg"
  },
  {
    "id": "210",
    "name": "Withings Thermo",
    "price": "96.34",
    "category": "",
    "description": "Withings Thermo \u2013 Contactless Smart,Digital Thermometer Forehead, No touch, Baby thermometer, Infant thermometer, Toddler & Adults, FSA-Eligible",
    "image_url": "https://hallam-agency.com/static/products/Withings_Thermo_.jpg"
  },
  {
    "id": "209",
    "name": "Bariatric Drop Arm Commode",
    "price": "172.42",
    "category": "",
    "description": "Homecraft Deluxe Bariatric Drop Arm Commode, 1000 Pound Weight Capacity, Adjustable Height Bedside or Over-the-Toilet Commode, Designed for Patients Who Struggle with Obesity, Easy-to-Assemble",
    "image_url": "https://hallam-agency.com/static/products/_Bariatric_Drop_Arm_Commode.jpg"
  },
  {
    "id": "208",
    "name": "Wheelchair with Lightweight Steel Frame",
    "price": "150.09",
    "category": "",
    "description": "Medline Transport Wheelchair with Lightweight Steel Frame, Folding Chair is Portable, Large 12 inch Back Wheels, 19 inch Wide Seat, Teal",
    "image_url": "https://hallam-agency.com/static/products/Wheelchair_with_Lightweight_Steel_Frame.jpg"
  },
  {
    "id": "207",
    "name": "Relief Wheelchair Cushion",
    "price": "151.99",
    "category": "",
    "description": "PURAP Pressure Relief Wheelchair Cushion for Bedsores with Advanced Fluid 3D Flotation Technology \u2013 Fits Wheelchairs, Recliners, Lift Chairs \u2013 Blue 18 x 20 x 1.5 inches",
    "image_url": "https://hallam-agency.com/static/products/Pressure_Relief_Wheelchair_.jpg"
  },
  {
    "id": "206",
    "name": "WITHINGS Body Comp",
    "price": "199.95",
    "category": "",
    "description": "WITHINGS Body Comp - Scale for Body Weight and Complete Body Analysis, Wi-Fi & Bluetooth, Baby Weight Scale, Digital Scale, Accurate Visceral Fat, Heart Health, Scales Compatible with Apple, FSA/HSA",
    "image_url": "https://hallam-agency.com/static/products/WITHINGS_Body_Comp.jpg"
  },
  {
    "id": "205",
    "name": "Sound PockeTalker Ultra",
    "price": "179.00",
    "category": "",
    "description": "Williams Sound PockeTalker Ultra Duo Sound Amplifier with Headphone & Earbud, Year Supply of Batteries & Liberty Microfiber Cloth",
    "image_url": "https://hallam-agency.com/static/products/Sound_PockeTalker_Ultra.jpg"
  },
  {
    "id": "204",
    "name": "Bike Pedal Exerciser",
    "price": "198.99",
    "category": "",
    "description": "Cubii Move, Under Desk Elliptical, Bike Pedal Exerciser, Seated Elliptical, Work from Home Fitness, Mini Elliptical Machines for Home Use, Exerciser for Seniors, Desk Exercise",
    "image_url": "https://hallam-agency.com/static/products/Bike_Pedal_Exerciser.jpg"
  },
  {
    "id": "203",
    "name": "Hearing Aids",
    "price": "169.99",
    "category": "",
    "description": "Hearing Aids for the Elderly Rechargeable Noise Reduction - Almost Invisible Digital Hearing Aid for Adults, Compact Full Canal Digital Hearing Aid,Ergonomic and wear for Comfortable",
    "image_url": "https://hallam-agency.com/static/products/Hearing_Aids_.jpg"
  },
  {
    "id": "202",
    "name": "Orthopedic Bed Wedge Pillow Set",
    "price": "159.97",
    "category": "",
    "description": "Lunix LX5 4pcs Orthopedic Bed Wedge Pillow Set, Post Surgery Memory Foam for Back, Leg Pain Relief, Sitting Pillow, Adjustable Pillows Acid Reflux and GERD for Sleeping, Hot Cold Pack, Navy for Kids",
    "image_url": "https://hallam-agency.com/static/products/Orthopedic_Bed_Wedge_Pillow_Set.jpg"
  },
  {
    "id": "201",
    "name": "Bike Pedal Exerciser",
    "price": "196.99",
    "category": "",
    "description": "DeskCycle Under Desk Bike Pedal Exerciser - Mini Exercise Bike Desk Cycle, Leg Exerciser for Physical Therapy & Desk Exercise - Adjustable Leg and Standard Versions",
    "image_url": "https://hallam-agency.com/static/products/Bike_Pedal_Exerciser_.jpg"
  },
  {
    "id": "200",
    "name": "Oxygen Monitor",
    "price": "152.99",
    "category": "",
    "description": "Wellue O2Ring Oxygen Monitor with Vibration Reminder - Bluetooth O2 Pulse Oximeter Rechargeable, Continuous Recording of SpO2 & PR, Blood Oxygen Saturation Tracker with Free APP & PC Reports",
    "image_url": "https://hallam-agency.com/static/products/Oxygen_Monitor_.jpg"
  },
  {
    "id": "199",
    "name": "iSTIM EV-805 TENS EMS",
    "price": "125.88",
    "category": "",
    "description": "iSTIM EV-805 TENS EMS 4 Channel Rechargeable Combo Machine Unit - Muscle Stimulator + Back Pain Relief and Management- 24 Programs/Backlit (Including Electrodes Pads)",
    "image_url": "https://hallam-agency.com/static/products/iSTIM_EV-805_TENS_EMS.jpg"
  },
  {
    "id": "198",
    "name": "Streak Wheelchair",
    "price": "147.20",
    "category": "",
    "description": "Drive Medical Blue Streak Wheelchair with Flip Back Desk Arms, Elevating Leg Rests Folding Outdoor Desk Length Arms,Alloy Steel 20 Inch Seat",
    "image_url": "https://hallam-agency.com/static/products/Streak_Wheelchair_.jpg"
  },
  {
    "id": "197",
    "name": "Cold Therapy Machine",
    "price": "189.00",
    "category": "",
    "description": "Cold Therapy Machine \u2014 Cryotherapy Freeze Kit System \u2014 for Post-Surgery Care, ACL, MCL, Swelling, Sprains, and Other Injuries - Wearable, Adjustable Knee Pad \u2014 Cooler Pump with Digital Timer",
    "image_url": "https://hallam-agency.com/static/products/Cold_Therapy_Machine.jpg"
  },
  {
    "id": "196",
    "name": "Wheelchair with Handbrakes",
    "price": "159.99",
    "category": "",
    "description": "Medline Lightweight Transport Wheelchair with Handbrakes, Folding Transport Chair for Adults has 12 inch Wheels, Red",
    "image_url": "https://hallam-agency.com/static/products/Wheelchair_with_Handbrakes.jpg"
  },
  {
    "id": "195",
    "name": "Flames Booster Box",
    "price": "109.89",
    "category": "",
    "description": "Pokemon Scarlet & Violet 3 Obsidian Flames Booster Box",
    "image_url": "https://hallam-agency.com/static/products/Flames_Booster_Box.jpg"
  },
  {
    "id": "194",
    "name": "Ixalan Set Booster Box",
    "price": "119.18",
    "category": "",
    "description": "Magic: The Gathering The Lost Caverns of Ixalan Set Booster Box - 30 Packs + 1 Box Topper Card (361 Magic Cards)",
    "image_url": "https://hallam-agency.com/static/products/Ixalan_Set_Booster_Box.jpg"
  },
  {
    "id": "193",
    "name": "Acelufly Dance Mat",
    "price": "139.99",
    "category": "",
    "description": "Acelufly Dance Mat for TV, Musical Electronic Dance Mats with HD Camera, Single User Dance Game Pad with Wireless Handle, Non-Slip Dancing Fitness Mat for Kids and Adults, Gift for Girls and Boys",
    "image_url": "https://hallam-agency.com/static/products/Acelufly_Dance_Mat.jpg"
  },
  {
    "id": "192",
    "name": "PUGG 6 Foot",
    "price": "109.95",
    "category": "",
    "description": "PUGG 6 Foot Portable Soccer & Football Goal Boxed Set",
    "image_url": "https://hallam-agency.com/static/products/PUGG_6_Foot_.jpg"
  },
  {
    "id": "191",
    "name": "McFarlane Toys",
    "price": "110.67",
    "category": "",
    "description": "McFarlane Toys - DC Direct Batman White Knight by Sean Murphy (Batman Black & White) Sketch Edition Variant Resin Statue",
    "image_url": "https://hallam-agency.com/static/products/McFarlane_Toys.jpg"
  },
  {
    "id": "190",
    "name": "Fujifilm Instax",
    "price": "79.99",
    "category": "",
    "description": "Fujifilm Instax Mini Instant Film Value Pack - 120 Photos",
    "image_url": "https://hallam-agency.com/static/products/Fujifilm_Instax.jpg"
  },
  {
    "id": "189",
    "name": "instax Square SQ1",
    "price": "113.95",
    "category": "",
    "description": "instax Square SQ1 Instant Camera - Chalk White",
    "image_url": "https://hallam-agency.com/static/products/instax_Square_SQ1.jpg"
  },
  {
    "id": "188",
    "name": "Ninja Hot and Cold Brewed System",
    "price": "147.00",
    "category": "",
    "description": "Ninja Hot and Cold Brewed System, Auto-iQ Tea and Coffee Maker with 6 Brew Sizes, 50 fluid ounces, 5 Brew Styles, Frother, Coffee & Tea Baskets with Glass Carafe (CP301),Black",
    "image_url": "https://hallam-agency.com/static/products/Ninja_Hot_and_Cold_Brewed_System.jpg"
  },
  {
    "id": "187",
    "name": "Blink Outdoor wireless",
    "price": "99.99",
    "category": "",
    "description": "Blink Outdoor (3rd Gen) - wireless, weather-resistant HD security camera, two-year battery life, motion detection, set up in minutes \u2013 3 camera system",
    "image_url": "https://hallam-agency.com/static/products/Blink_Outdoor_wireless.jpg"
  },
  {
    "id": "186",
    "name": "Philips Keyless",
    "price": "99.99",
    "category": "",
    "description": "Philips Keyless Entry Door Lock with Keypad - Smart Deadbolt Lock for Front Door, Auto Lock, One-time PIN Code, Fingerprint Door Lock - Satin Nickel",
    "image_url": "https://hallam-agency.com/static/products/Philips_Keyless.jpg"
  },
  {
    "id": "185",
    "name": "SodaStream Art",
    "price": "109.00",
    "category": "",
    "description": "SodaStream Art Sparkling Water Maker Bundle (White), with CO2, DWS Bottles, and Bubly Drops Flavors",
    "image_url": "https://hallam-agency.com/static/products/SodaStream_Art_.jpg"
  },
  {
    "id": "184",
    "name": "Jordan",
    "price": "119.00",
    "category": "",
    "description": "Jordan Youth Air 1 Mid SE GS FB0568 006 Infrared - Size 6Y",
    "image_url": "https://hallam-agency.com/static/products/Jordan.jpg"
  },
  {
    "id": "183",
    "name": "Animals and Women",
    "price": "114",
    "category": "",
    "description": "Animals and Women: Feminist Theoretical Explorations Hardcover \u2013 November 14, 1995",
    "image_url": "https://hallam-agency.com/static/products/Animals_and_Women.jpg"
  },
  {
    "id": "182",
    "name": "Wedding Dresses",
    "price": "149.00",
    "category": "",
    "description": "Findlovewedding Wedding Dresses for Bride 2022 with Lace Appliques Chiffon Women Dress Long Sleeves Beach Bride Dress Ivory",
    "image_url": "https://hallam-agency.com/static/products/Wedding_Dresses_.jpg"
  },
  {
    "id": "181",
    "name": "Lululemon Align",
    "price": "108.00",
    "category": "",
    "description": "Lululemon Align Full Length Yoga Pants - High-Waisted Design, 28 Inch Inseam",
    "image_url": "https://hallam-agency.com/static/products/Lululemon_Align_.jpg"
  },
  {
    "id": "180",
    "name": "Lululemon",
    "price": "120.00",
    "category": "",
    "description": "Lululemon All Night Festival Bag 5 L (Black/Gold 5L)",
    "image_url": "https://hallam-agency.com/static/products/Lululemon_.jpg"
  },
  {
    "id": "179",
    "name": "Momcozy Nursing Bra",
    "price": "55.99",
    "category": "",
    "description": "Momcozy Nursing Bras for Breastfeeding, YN21 Seamless Ultra Comfort Maternity Bra, Natural Shape, Pregnancy Sleep Bralette",
    "image_url": "https://hallam-agency.com/static/products/Momcozy_Nursing_Bra.jpg"
  },
  {
    "id": "178",
    "name": "Womens Classic",
    "price": "66.99",
    "category": "",
    "description": "Womens Classic Coat Lapel Collar Open Front Belted Long Jacket",
    "image_url": "https://hallam-agency.com/static/products/Womens_Classic_.jpg"
  },
  {
    "id": "177",
    "name": "Popilush Shaper",
    "price": "84.99",
    "category": "",
    "description": "Popilush Shaper Dress Bodycon Slip Maxi Dress Built in Shapewear Bra 8 in 1 Women Sleeveless Casual Summer Dresses",
    "image_url": "https://hallam-agency.com/static/products/Popilush_Shaper_.jpg"
  },
  {
    "id": "176",
    "name": "Retro Gong Womens Faux Leather",
    "price": "69.99",
    "category": "",
    "description": "Retro Gong Womens Faux Leather Leggings Stretch High Waisted Pleather Pants",
    "image_url": "https://hallam-agency.com/static/products/Retro_Gong_Womens_Faux_Leather_.jpg"
  },
  {
    "id": "175",
    "name": "Blazer Dress",
    "price": "59.99",
    "category": "",
    "description": "UNIQUE21 Women Luxe Stain Breasted Asymmetric Blazer Dress - Ladies Elegant Casual Work Office Events Blazer Dresses",
    "image_url": "https://hallam-agency.com/static/products/Blazer_Dress.jpg"
  },
  {
    "id": "174",
    "name": "Cicy Bell Womens Casual Blazers",
    "price": "54.99",
    "category": "",
    "description": "Cicy Bell Womens Casual Blazers Open Front Long Sleeve Work Office Jackets Blazer",
    "image_url": "https://hallam-agency.com/static/products/Cicy_Bell_Womens_Casual_Blazers.jpg"
  },
  {
    "id": "173",
    "name": "Lexar PLAY 1TB microSDXC",
    "price": "68.14",
    "category": "",
    "description": "Lexar PLAY 1TB microSDXC UHS-I Micro SD Memory Card, C10, U3, V30, A2, Full-HD Video, Up To 150MB/s, Expanded Storage for Nintendo-Switch, Gaming Devices, Smartphones, Tablets (LMSPLAY001T-BNNNU)",
    "image_url": "https://hallam-agency.com/static/products/Lexar_PLAY_1TB_microSDXC_.jpg"
  },
  {
    "id": "172",
    "name": "Outdoor Projector",
    "price": "79.99",
    "category": "",
    "description": "Outdoor Projector, Mini Projector with 100\" Screen, 1080P and 240\" Supported Movie Projector 7500 L Portable Home Video Projector Compatible with Smartphone/TV Stick/PS5/PC/Laptop",
    "image_url": "https://hallam-agency.com/static/products/Outdoor_Projector.jpg"
  },
  {
    "id": "171",
    "name": "JJ JIANJIN Ring Light Kit",
    "price": "61.66",
    "category": "",
    "description": "JJ JIANJIN Ring Light Kit:18\"/45cm Outer 55W6700k Dimmable LED Light, Tripod Stand, Remote Controller,Box for Camera,Smartphone,YouTube,TikTok,Self-Portrait Shooting,CRI90,Black",
    "image_url": "https://hallam-agency.com/static/products/JJ_JIANJIN_Ring_Light_Kit.jpg"
  },
  {
    "id": "170",
    "name": "POPOTO Instant Camera with Case",
    "price": "89.99",
    "category": "",
    "description": "POPOTO Instant Camera with Case,Mini 12 Instant Camera Decoration Stickers, Frames, Photo Album and More Accessory kit-Green",
    "image_url": "https://hallam-agency.com/static/products/POPOTO_Instant_Camera_with_Case.jpg"
  },
  {
    "id": "169",
    "name": "Mini Projector for iPhone",
    "price": "69.98",
    "category": "",
    "description": "Mini Projector for iPhone, ELEPHAS 2023 Upgraded 1080P HD Projector, 8000L Portable Projector with Tripod and Carry Bag, Movie Projector Compatible with Android/iOS/Windows/TV Stick/HDMI/USB",
    "image_url": "https://hallam-agency.com/static/products/Mini_Projector_for_iPhone.jpg"
  },
  {
    "id": "168",
    "name": "Google indoor Nest Security Cam",
    "price": "99.50",
    "category": "",
    "description": "Google indoor Nest Security Cam 1080p (Wired) - 2nd Generation - Snow",
    "image_url": "https://hallam-agency.com/static/products/Google_indoor_Nest_Security_Cam_.jpg"
  },
  {
    "id": "167",
    "name": "Fujifilm",
    "price": "92.19",
    "category": "",
    "description": "Fujifilm Instax Mini 40 Instant Camera",
    "image_url": "https://hallam-agency.com/static/products/Fujifilm_.jpg"
  },
  {
    "id": "166",
    "name": "Updated Mini Projector with Bluetooth",
    "price": "75.99",
    "category": "",
    "description": "2023 Updated Mini Projector with Bluetooth and Projector Screen, 9500Lumens Full HD 1080P Portable Video Projector, Home Theater Movie Projector Compatible with HDMI,USB,AV,Laptop,Smartphone",
    "image_url": "https://hallam-agency.com/static/products/Updated_Mini_Projector_with_Bluetooth_.jpg"
  },
  {
    "id": "165",
    "name": "Arlo Essential Spotlight Camera",
    "price": "69.04",
    "category": "",
    "description": "Arlo Essential Spotlight Camera - 1 Pack - Wireless Security, 1080p Video, Color Night Vision, 2 Way Audio, Wire-Free, Direct to WiFi No Hub Needed, Works with Alexa, White - VMC2030",
    "image_url": "https://hallam-agency.com/static/products/Arlo_Essential_Spotlight_Camera_.jpg"
  },
  {
    "id": "164",
    "name": "HOMPOW Projector",
    "price": "89.99",
    "category": "",
    "description": "HOMPOW Projector, Native 1080P Full HD Bluetooth Projector with Speaker, 9500 Lumens Outdoor Portable Movie Mini Projector Compatible with Laptop, Smartphone, TV Stick, Xbox, PS5",
    "image_url": "https://hallam-agency.com/static/products/HOMPOW_Projector.jpg"
  },
  {
    "id": "163",
    "name": "JJ JIANJIN Ring Light Kit:",
    "price": "61.66",
    "category": "",
    "description": "JJ JIANJIN Ring Light Kit:18\"/45cm Outer 55W6700k Dimmable LED Light, Tripod Stand, Remote Controller,Box for Camera,Smartphone,YouTube,TikTok,Self-Portrait Shooting,CRI90,Black",
    "image_url": "https://hallam-agency.com/static/products/JJ_JIANJIN_Ring_Light_Kit:.jpg"
  },
  {
    "id": "162",
    "name": "FRAMEO Smart WiFi Digital Photo Frame",
    "price": "56.60",
    "category": "",
    "description": "FRAMEO 10.1 Inch Smart WiFi Digital Photo Frame 1280x800 IPS LCD Touch Screen, Auto-Rotate Portrait and Landscape, Built in 16GB Memory, Share Moments Instantly via Frameo App from Anywhere",
    "image_url": "https://hallam-agency.com/static/products/FRAMEO_Smart_WiFi_Digital_Photo_Frame_.jpg"
  },
  {
    "id": "160",
    "name": "AKASO EK7000 4K30FPS 20MP Action Camera",
    "price": "69.99",
    "category": "",
    "description": "AKASO EK7000 4K30FPS 20MP Action Camera Ultra HD Underwater Camera 170 Degree Wide Angle 98FT Waterproof Camera Support External Microphone",
    "image_url": "https://hallam-agency.com/static/products/AKASO_EK7000_4K30FPS_20MP_Action_Camera_.jpg"
  },
  {
    "id": "159",
    "name": "Wyze Cam v3",
    "price": "64.50",
    "category": "",
    "description": "Wyze Cam v3 with Color Night Vision, Wired 1080p HD Indoor/Outdoor Security Camera, 2-Way Audio, Works with Alexa, Google Assistant, and IFTTT, 2-Pack",
    "image_url": "https://hallam-agency.com/static/products/Wyze_Cam_v3_.jpg"
  },
  {
    "id": "158",
    "name": "RADCLO Mini Drone with Camera",
    "price": "54.99",
    "category": "",
    "description": "RADCLO Mini Drone with Camera - 1080P HD FPV Foldable Drone with Carrying Case, 2 Batteries, 90\u00b0 Adjustable Lens, One Key Take Off/Land, Altitude Hold, 360\u00b0 Flip, Toys Gifts for Kids, Adults, beginner",
    "image_url": "https://hallam-agency.com/static/products/RADCLO_Mini_Drone_with_Camera_.jpg"
  },
  {
    "id": "157",
    "name": "YOOLIFE Initial Jute Tote Bag",
    "price": "25.99",
    "category": "",
    "description": "YOOLIFE Initial Jute Tote Bag & Makeup Bag w Zipper Pocket Adjustable Strap Beach Bag Embroidery Birthday Gifts for Women",
    "image_url": "https://hallam-agency.com/static/products/YOOLIFE_Initial_Jute_Tote_Bag.jpg"
  },
  {
    "id": "156",
    "name": "WYZE Video Doorbell with Chime",
    "price": "39.98",
    "category": "",
    "description": "WYZE Video Doorbell with Chime (Horizontal Wedge Included), 1080p HD Video, 3:4 Aspect Ratio: 3:4 Head-to-Toe View, 2-Way Audio, Night Vision, Hardwired, Works with Alexa & Google Assistant",
    "image_url": "https://hallam-agency.com/static/products/_WYZE_Video_Doorbell_with_Chime_.jpg"
  },
  {
    "id": "155",
    "name": "Zirconia Necklace",
    "price": "34.99",
    "category": "",
    "description": "S.Leaf Cross Necklace for Women Cross Chain Necklace Sterling Silver Cubic Zirconia Necklace Gold Cross Necklace Simple Dainty Necklace Anniversary Birthday Gifts for Women",
    "image_url": "https://hallam-agency.com/static/products/Zirconia_Necklace_.jpg"
  },
  {
    "id": "154",
    "name": "Brilliance Zirconia",
    "price": "24.95",
    "category": "",
    "description": "14K Solid Gold Post & Sterling Silver 4 Prong Pure Brilliance Zirconia CZ Stud Earrings 1.00ctw - 8.00ctw",
    "image_url": "https://hallam-agency.com/static/products/Brilliance_Zirconia_.jpg"
  },
  {
    "id": "153",
    "name": "Jewelry Sets for Women",
    "price": "37.99",
    "category": "",
    "description": "Jewelry Sets for Women, Necklace and Earring Sets for Women, Birthstone Jewelry, Genuine or Synthetic Gemstones, Oval Solitaire, Pendant Necklace, Stud Earrings, Sterling Silver Jewelry or Gold Flash",
    "image_url": "https://hallam-agency.com/static/products/Jewelry_Sets_for_Women.jpg"
  },
  {
    "id": "152",
    "name": "TBYOYi Fine Jewelry",
    "price": "35.55",
    "category": "",
    "description": "TBYOYi Fine Jewelry Gifts for Women 925 Sterling Silver Freshwater Cultured White Pearl Pendant Necklace",
    "image_url": "https://hallam-agency.com/static/products/TBYOYi_Fine_Jewelry_.jpg"
  },
  {
    "id": "151",
    "name": "ELEVATE Minoxidil Hair Growth Spray",
    "price": "25.95",
    "category": "",
    "description": "ELEVATE 5% Minoxidil Hair Growth Spray - Alcohol Free Non Oily Formula Extra Strength Professional Treatment for Hair Loss & Hair Regrowth - Stimulate Hair Follicles for Men & Women - 1 Month Supply",
    "image_url": "https://hallam-agency.com/static/products/ELEVATE_Minoxidil_Hair_Growth_Spray_.jpg"
  },
  {
    "id": "150",
    "name": "Blow Dryer Brush",
    "price": "29.99",
    "category": "",
    "description": "Blow Dryer Brush, Hair Dryer Brush One-Step Hot Air Brush and Volumizer, Oval Brush for Blow Drying, 4 in 1 Styling Tools Brush Hair Dryers for Women, Pink",
    "image_url": "https://hallam-agency.com/static/products/Blow_Dryer_Brush.jpg"
  },
  {
    "id": "149",
    "name": "Ufree Beard Hair Trimmer for Men Professional",
    "price": "23.99",
    "category": "",
    "description": "Ufree Beard Hair Trimmer for Men Professional, Grooming Cutting Kit, Mustache T Blade Liners Trimmer Electric Shavers, Cordless Zero Gapped Edgers Clippers Barber Supplies, Gifts for Men",
    "image_url": "https://hallam-agency.com/static/products/Ufree_Beard_Hair_Trimmer_for_Men_Professional.jpg"
  },
  {
    "id": "148",
    "name": "Hairizone Universal Hair Diffuser",
    "price": "25.00",
    "category": "ACCESSORIES",
    "description": "Hairizone Universal Hair Diffuser Adaptable for Blow Dryers with D-1.7-Inch to 2.6-Inch for Curly or Wavy Hair, Shiny Black",
    "image_url": "https://hallam-agency.com/static/products/Hairizone_Universal_Hair_Diffuser_.jpg"
  },
  {
    "id": "147",
    "name": "Conair Ceramic",
    "price": "37.34",
    "category": "",
    "description": "Conair Ceramic 1 1/2-inch and 1 3/4-inch Hot Rollers, Bonus: Super Clips Included (Amazon Exclusive), Create Big Curls and Voluminous Waves",
    "image_url": "https://hallam-agency.com/static/products/Conair_Ceramic_.jpg"
  },
  {
    "id": "146",
    "name": "SHRATE Ionic Hair Dryer",
    "price": "33.07",
    "category": "",
    "description": "SHRATE Ionic Hair Dryer, Professional Salon Negative Ions Blow Dryer, Powerful 1800W for Fast Drying, 3 Heating/ 2 Speed, Cool Button, Damage Free Hair with Constant Temperature, Low Noise, Black",
    "image_url": "https://hallam-agency.com/static/products/SHRATE_Ionic_Hair_Dryer.jpg"
  },
  {
    "id": "145",
    "name": "Alure Three Barrel Curling Iron Wand",
    "price": "28.99",
    "category": "",
    "description": "Alure Three Barrel Curling Iron Wand with LCD Temperature Display - 1 Inch Ceramic Tourmaline Triple Barrels, Dual Voltage Crimp",
    "image_url": "https://hallam-agency.com/static/products/Alure_Three_Barrel_Curling_Iron_Wand_.jpg"
  },
  {
    "id": "144",
    "name": "Beard Trimmer Hair Clipper for Men",
    "price": "19.99",
    "category": "ACCESSORIES",
    "description": "Beard Trimmer Hair Clipper for Men, All-in-One Men\u2019s Grooming Kit with Cordless Rechargeable Hair Trimmer\u00a0Nose\u00a0Trimmer\u00a0Electric\u00a0Shaver, Stainless Steel Blades for Painless Facial & Body Hair Removal",
    "image_url": "https://hallam-agency.com/static/products/Beard_Trimmer_Hair_Clipper_for_Men.jpg"
  },
  {
    "id": "143",
    "name": "INFINITIPRO BY CONAIR",
    "price": "37.00",
    "category": "",
    "description": "INFINITIPRO BY CONAIR Curl Secret",
    "image_url": "https://hallam-agency.com/static/products/INFINITIPRO_BY_CONAIR_.jpg"
  },
  {
    "id": "142",
    "name": "HOT TOOLS Pro Signature Gold Curling Iron",
    "price": "23.68",
    "category": "ACCESSORIES",
    "description": "HOT TOOLS Pro Signature Gold Curling Iron | Long-Lasting, Defined Curls, (1-1/4 in)",
    "image_url": "https://hallam-agency.com/static/products/HOT_TOOLS_Pro_Signature_Gold_Curling_Iron.jpg"
  },
  {
    "id": "141",
    "name": "HOT TOOLS Pro Signature Gold Curling Iron",
    "price": "23.68",
    "category": "",
    "description": "HOT TOOLS Pro Signature Gold Curling Iron | Long-Lasting, Defined Curls, (1-1/4 in)",
    "image_url": "https://hallam-agency.com/static/products/_HOT_TOOLS_Pro_Signature_Gold_Curling_Iron_.jpg"
  },
  {
    "id": "140",
    "name": "REMINGTON\u00a0SHINE THERAPY",
    "price": "24.58",
    "category": "",
    "description": "REMINGTON\u00a0SHINE THERAPY\u00a0Argan Oil & Keratin\u00a0Infused\u00a01 Inch\u00a0Hair Straightener / Flat Iron",
    "image_url": "https://hallam-agency.com/static/products/REMINGTON\u00a0SHINE_THERAPY\u00a0.jpg"
  },
  {
    "id": "139",
    "name": "Wavytalk 5 in 1 Curling Iron",
    "price": "35.98",
    "category": "",
    "description": "Wavytalk 5 in 1 Curling Iron,Curling Wand Set with Curling Brush and 4 Interchangeable Ceramic Curling Wand(0.5\u201d-1.25\u201d),Instant Heat Up,Include Heat Protective Glove & 2 Clips",
    "image_url": "https://hallam-agency.com/static/products/Wavytalk_5_in_1_Curling_Iron.jpg"
  },
  {
    "id": "138",
    "name": "REVLON Infrared Hair Dryer",
    "price": "26.44",
    "category": "",
    "description": "REVLON Infrared Hair Dryer | 1875 Watts of Maximum Shine, Softness and Control, (White)",
    "image_url": "https://hallam-agency.com/static/products/REVLON_Infrared_Hair_Dryer_.jpg"
  },
  {
    "id": "137",
    "name": "Kitsch Rice Bar Shampoo and Conditioner",
    "price": "27.99",
    "category": "",
    "description": "Kitsch Rice Bar Shampoo and Conditioner Bar for Hair Growth | Rice Shampoo Bar & Conditioner Bar for Strengthening, Cleansing & Moisturizing | Vegan Rice Water Shampoo Bar & Conditioner Soap, 2pc Set",
    "image_url": "https://hallam-agency.com/static/products/Kitsch_Rice_Bar_Shampoo_and_Conditioner_.jpg"
  },
  {
    "id": "136",
    "name": "DS Laboratories Revita Hair Growth Gummies",
    "price": "40.00",
    "category": "",
    "description": "DS Laboratories Revita Hair Growth Gummies, Biotin, Vitamin D, Iron, Magnesium, Melatonin & Zinc Supplement, Vegan Hair Vitamins for Thicker Hair Growth, Gluten Free Hair Care Vitamins for Women & Men",
    "image_url": "https://hallam-agency.com/static/products/DS_Laboratories_Revita_Hair_Growth_Gummies.jpg"
  },
  {
    "id": "135",
    "name": "Grabie Watercolor Paint Set",
    "price": "39.99",
    "category": "",
    "description": "Grabie Watercolor Paint Set, 100 Colors Painting with Water Brush Pens and Drawing Pencil, Great for Kids and Adults, Art Supplies, Perfect Starter Kit for Painting",
    "image_url": "https://hallam-agency.com/static/products/Grabie_Watercolor_Paint_Set.jpg"
  },
  {
    "id": "134",
    "name": "AFMAT Electric Pencil Sharpener",
    "price": "30.49",
    "category": "ELECTRONICS",
    "description": "AFMAT Electric Pencil Sharpener, Heavy Duty Classroom Pencil Sharpeners for 6.5-8mm No.2/Colored Pencils, UL Listed Industrial Pencil Sharpener w/Stronger Helical Blade, Best for School",
    "image_url": "https://hallam-agency.com/static/products/AFMAT_Electric_Pencil_Sharpener.jpg"
  },
  {
    "id": "133",
    "name": "Madisi Painting Canvas Panels Multi Pack",
    "price": "29.99",
    "category": "",
    "description": "Madisi Painting Canvas Panels Multi Pack, 4x4, 6x6, 8x8, 10x10(12 of Each), 48 Pack",
    "image_url": "https://hallam-agency.com/static/products/Madisi_Painting_Canvas_Panels_Multi_Pack.jpg"
  },
  {
    "id": "132",
    "name": "3M Headlight Restoration Kit,",
    "price": "38.20",
    "category": "",
    "description": "3M Headlight Restoration Kit, Heavy Duty 2-Pack, Easy Heavy Duty Car Headlight Restoration System, Headlight Cleaner and Restorer, Use With A Household Drill",
    "image_url": "https://hallam-agency.com/static/products/3M_Headlight_Restoration_Kit,.jpg"
  },
  {
    "id": "131",
    "name": "FAHREN LED Headlight Bulbs",
    "price": "39.99",
    "category": "",
    "description": "FAHREN H11/H8/H9 LED Headlight Bulbs, 60W 18000LM Ultra Bright LED Headlights Conversion Kit 6500K Cool White IP68 Waterproof, Pack of 2",
    "image_url": "https://hallam-agency.com/static/products/FAHREN_LED_Headlight_Bulbs.jpg"
  },
  {
    "id": "130",
    "name": "PBYMT 1157 Front Rear LED Turn Signals",
    "price": "38.79",
    "category": "",
    "description": "PBYMT 1157 Front Rear LED Turn Signals 1156 Bullet Turn Light Indicator 2 Inch Smoke Lens Cover Compatible for Harley Dyna Softail Touring Street Glide Road King 1986-2023",
    "image_url": "https://hallam-agency.com/static/products/PBYMT_1157_Front_Rear_LED_Turn_Signals_.jpg"
  },
  {
    "id": "129",
    "name": "3 in 1 Charging Station for iPhone",
    "price": "29.99",
    "category": "ELECTRONICS",
    "description": "3 in 1 Charging Station for iPhone, Wireless Charger for iPhone 15 14 13 12 11 X Pro Max & Apple Watch - Charging Stand Dock for AirPods",
    "image_url": "https://hallam-agency.com/static/products/3_in_1_Charging_Station_for_iPhone.jpg"
  },
  {
    "id": "128",
    "name": "Bonsaii Paper Shredder for Home Use",
    "price": "33.99",
    "category": "",
    "description": "Bonsaii Paper Shredder for Home Use,6-Sheet Crosscut Paper and Credit Card Shredder for Home Office with Handle for Document,Mail,Staple,Clip-3.4 Gal Wastebasket(C237-B)",
    "image_url": "https://hallam-agency.com/static/products/Bonsaii_Paper_Shredder_for_Home_Use.jpg"
  },
  {
    "id": "127",
    "name": "Security Cameras Wireless Outdoor",
    "price": "47.99",
    "category": "",
    "description": "Security Cameras Wireless Outdoor, 1080P Battery Powered AI Motion Detection Spotlight Siren Alarm WiFi Surveillance Indoor Home Camera, Color Night Vision, 2-Way Talk, Waterproof, Cloud/SD Storage",
    "image_url": "https://hallam-agency.com/static/products/Security_Cameras_Wireless_Outdoor.jpg"
  },
  {
    "id": "126",
    "name": "iPhone Charger Fast Charging",
    "price": "24.98",
    "category": "ACCESSORIES",
    "description": "iPhone Charger Fast Charging, \u3010MFi Certified\u3011 2-Pack 20W USB C Fast Charger with 6FT Fast Charging Cable for iPhone 14/13/12/11/Xs/8, iPad, AirPods Pro and More",
    "image_url": "https://hallam-agency.com/static/products/iPhone_Charger_Fast_Charging.jpg"
  },
  {
    "id": "125",
    "name": "Matein Travel Laptop Backpack",
    "price": "29.99",
    "category": "",
    "description": "Matein Travel Laptop Backpack, Business Anti Theft Slim Durable Laptops Backpack with USB Charging Port, Water Resistant College School Computer Bag Gifts for Men & Women Fits 15.6 Inch Notebook, Grey",
    "image_url": "https://hallam-agency.com/static/products/Matein_Travel_Laptop_Backpack.jpg"
  },
  {
    "id": "124",
    "name": "NELKO Label Maker Machine with Tape",
    "price": "29.99",
    "category": "",
    "description": "NELKO Label Maker Machine with Tape, P21 Portable Bluetooth Label Printer, Wireless Built-in Cutter Sticker Maker Mini Label Makers with Multiple Templates for Organizing Storage Office Home, White",
    "image_url": "https://hallam-agency.com/static/products/NELKO_Label_Maker_Machine_with_Tape.jpg"
  },
  {
    "id": "123",
    "name": "MAYBESTA Professional Wireless Lavalier Lapel",
    "price": "22.99",
    "category": "ELECTRONICS",
    "description": "MAYBESTA Professional Wireless Lavalier Lapel Microphone for iPhone, iPad - Cordless Omnidirectional Condenser Recording Mic for Interview Video Podcast Vlog YouTube",
    "image_url": "https://hallam-agency.com/static/products/MAYBESTA_Professional_Wireless_Lavalier_Lapel_.jpg"
  },
  {
    "id": "122",
    "name": "1080P Webcam with Microphone",
    "price": "34.99",
    "category": "",
    "description": "1080P Webcam with Microphone, eMeet C960 Web Camera, 2 Mics Streaming Webcam with Privacy Cover, 90\u00b0View Computer Camera, Plug&Play USB Webcam for Calls/Conference, Zoom/Skype/YouTube, Laptop/Desktop",
    "image_url": "https://hallam-agency.com/static/products/1080P_Webcam_with_Microphone.jpg"
  },
  {
    "id": "121",
    "name": "Emart Backdrop Stand",
    "price": "44.99",
    "category": "",
    "description": "Emart Backdrop Stand 10x7ft(WxH) Photo Studio Adjustable Background Stand Support Kit with 2 Crossbars, 8 Backdrop Clamps, 2 Sandbags and Carrying Bag for Parties Wedding Events Decoration",
    "image_url": "https://hallam-agency.com/static/products/Emart_Backdrop_Stand_.jpg"
  },
  {
    "id": "120",
    "name": "Bluetooth Headphones Wireless Earbuds 80hrs",
    "price": "37.99",
    "category": "",
    "description": "Bluetooth Headphones Wireless Earbuds 80hrs Playtime Charging Case Digital Display Sports Ear buds with Earhook Premium Deep Bass IPX7 Waterproof Over-Ear Earphones for TV Phone Laptop Black",
    "image_url": "https://hallam-agency.com/static/products/Bluetooth_Headphones_Wireless_Earbuds_80hrs_.jpg"
  },
  {
    "id": "119",
    "name": "Mounting Dream UL",
    "price": "32",
    "category": "",
    "description": "Mounting Dream UL Listed TV Mount for Most 37-75 Inch TV, Universal Tilt TV Wall Mount Fit 16\", 18\", 24\" Stud with Loading Capacity 132lbs, Max Vesa 600 x 400mm, Low Profile Flat Wall Mount Bracket",
    "image_url": "https://hallam-agency.com/static/products/Mounting_Dream_UL_.jpg"
  },
  {
    "id": "118",
    "name": "WYZE Cam Pan v3",
    "price": "39",
    "category": "",
    "description": "WYZE Cam Pan v3 Indoor/Outdoor IP65-Rated 1080p Pan/Tilt/Zoom Wi-Fi Smart Home Security Camera with Motion Tracking for Baby & Pet, Color Night Vision, 2-Way Audio, Works with Alexa & Google Assistant",
    "image_url": "https://hallam-agency.com/static/products/WYZE_Cam_Pan_v3.jpg"
  }
];

/** Les 725 produits de l'admin de reference, normalises. */
export const HALLAM_PRODUCTS: HallamProduct[] = HALLAM_PRODUCT_RECORDS.map((record) => ({
  id: record.id,
  name: record.name,
  price: record.price,
  category: record.category,
  description: record.description,
  imageUrl: record.image_url,
  vipRequired: getProductCategoryVipRequired(record.category),
}));

export function getProductById(id: string | number): HallamProduct | undefined {
  const key = String(id);
  return HALLAM_PRODUCTS.find((product) => product.id === key);
}

export function getRandomProduct(vipLevel: number = 1): HallamProduct {
  const filtered = HALLAM_PRODUCTS.filter((product) => product.vipRequired <= vipLevel);
  const list = filtered.length > 0 ? filtered : HALLAM_PRODUCTS;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}
