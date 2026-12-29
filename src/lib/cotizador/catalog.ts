import type {
  CocktailCategory,
  ExtraCatalogItem,
  ExtraGroupId,
  PdfOptions,
  PricingConfig,
  QuoteDocumentV1,
  QuoteFormat,
  QuoteLineCategory,
  QuotePreset,
  VenueCatalogItem,
} from "./types";

export const APP_ID = "fuego-de-patio-cotizador" as const;
export const SCHEMA_VERSION = "1.1.0" as const;

export const LINE_CATEGORY_LABELS: Record<QuoteLineCategory, string> = {
  gastronomia: "Gastronomía",
  bebestibles: "Bebestibles y Barra",
  montaje: "Menaje y Mobiliario",
  adicionales: "Adicionales",
  venue: "Centro de Eventos",
  logistica: "Logística y Traslado",
  otros: "Otros",
};

export const DEFAULT_PDF_OPTIONS: PdfOptions = {
  headerLabel: "COTIZACIÓN DE SERVICIO",
  pricingDisplay: "detallado",
  showUnitPrices: true,
  showTerms: true,
};

export const QUICK_CUSTOM_FIELD_PRESETS = [
  "RUT / Razón Social",
  "Menú Infantil (niños)",
  "Restricciones / Alergias",
  "Productora / Wedding Planner",
  "Dirección exacta / Maps",
  "Hora de montaje",
  "Encargado de recinto",
  "Temática / Dress code",
] as const;

export const WORK_SPACE_OPTIONS = [
  "Parcela / Aire libre",
  "Quincho",
  "Salón / Centro de eventos",
  "Domicilio particular / Patio",
  "Otro",
] as const;

export const QUICK_CUSTOM_SECTION_PRESETS = [
  {
    title: "Menú Infantil",
    content: "Indicar cantidad de niños, plato principal, acompañamiento y bebestibles.",
  },
  {
    title: "Opción Vegana / Sin Gluten",
    content: "Detalle de preparaciones especiales y protocolos para alergias o celiaquía.",
  },
  {
    title: "Cronograma del Evento",
    content: "Recepción: --:-- hrs · Cóctel: --:-- hrs · Comida principal: --:-- hrs · Término: --:-- hrs.",
  },
  {
    title: "Requerimientos del Recinto",
    content: "Punto eléctrico requerido, acceso vehicular para montaje, agua potable y espacio de cocina.",
  },
] as const;

export const DEFAULT_PRICING: PricingConfig = {
  basePricePerPax: {
    libre: 0,
    piqueo_parrilla: 42000,
    buffet_asador: 48000,
    coctel_malon: 0,
  },
  scaleTiers: [
    { minPax: 1, maxPax: 35, factor: 1.2, label: "Evento íntimo (≤35 PAX)" },
    { minPax: 36, maxPax: 80, factor: 1.0, label: "Estándar (36–80 PAX)" },
    { minPax: 81, maxPax: 120, factor: 0.95, label: "Gran evento (81–120 PAX)" },
    { minPax: 121, maxPax: 9999, factor: 0.85, label: "Masivo (>120 PAX)" },
  ],
  scaleOverride: null,
  bocadoUnitPrice: 2375,
  mediterraneaPerPax: 4500,
  corderoUnitPrice: 280000,
  postresPerPax: 3500,
  cafePerPax: 1500,
  mocktailsPerPax: 2000,
  aperitivoBarraPerPax: 5500,
  barraSoloServicioFixed: 120000,
  trasnochePerPax: 4500,
  vajillaCompletaPerPax: 4500,
  mobiliarioComedorPerPax: 6000,
};

export interface FormatDefinition {
  id: QuoteFormat;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  defaultTableware: "desechables" | "vajilla_completa";
  includesTablewareInBase: boolean;
}

export const FORMAT_CATALOG: FormatDefinition[] = [
  {
    id: "libre",
    name: "Libre / Sin plantilla",
    shortName: "Libre",
    badge: "100% a medida",
    description:
      "Parte desde $0 sin estructura fija. Arma partidas libres, bloques de texto, campos propios o mezcla módulos del catálogo.",
    defaultTableware: "desechables",
    includesTablewareInBase: false,
  },
  {
    id: "piqueo_parrilla",
    name: "Piqueo Parrilla Enjaulada",
    shortName: "Piqueo Parrilla",
    badge: "Social / Ágil",
    description:
      "Cortes a las brasas + Mesón Campestre 'Con Todo'. Ideal para cumpleaños, empresas y celebraciones campestres. Desechables ecológicos por defecto.",
    defaultTableware: "desechables",
    includesTablewareInBase: false,
  },
  {
    id: "buffet_asador",
    name: "Buffet del Asador",
    shortName: "Buffet Asador",
    badge: "Formal / Matrimonios",
    description:
      "Cortes a las brasas + guarniciones calientes + 6 ensaladas frías + vajillería y mantelería base. El formato clásico de matrimonio.",
    defaultTableware: "vajilla_completa",
    includesTablewareInBase: true,
  },
  {
    id: "coctel_malon",
    name: "Cóctel Malón (Por Bocado)",
    shortName: "Cóctel Malón",
    badge: "Unitario",
    description:
      "Servicio unitario cobrado por bocado ($2.375 ref.). Pedido mínimo 500 bocados y 40 unidades por variedad.",
    defaultTableware: "desechables",
    includesTablewareInBase: false,
  },
];

export const COCKTAIL_CATEGORIES: CocktailCategory[] = [
  {
    id: "ceviches",
    label: "Ceviches",
    items: [
      { id: "cev_salmon", categoryId: "ceviches", name: "Salmón, cebolla morada, trilogía de pimientos y leche de tigre" },
      { id: "cev_reineta", categoryId: "ceviches", name: "Reineta, cebolla morada, trilogía de pimientos y leche de tigre" },
      { id: "cev_champinon", categoryId: "ceviches", name: "Champiñón, cebolla morada, trilogía de pimientos y palta" },
    ],
  },
  {
    id: "brochetas",
    label: "Brochetas",
    items: [
      { id: "bro_res_molida", categoryId: "brochetas", name: "Res molida con crema ácida y ciboulette" },
      { id: "bro_pollo_bbq", categoryId: "brochetas", name: "Pollo frito en salsa BBQ" },
      { id: "bro_cerdo_pina", categoryId: "brochetas", name: "Cerdo agridulce con piña" },
      { id: "bro_res_cebolla", categoryId: "brochetas", name: "Res con cebolla morada" },
      { id: "bro_camaron_tempura", categoryId: "brochetas", name: "Camarón, alcachofa y tocino apanado en tempura" },
    ],
  },
  {
    id: "croquetas",
    label: "Croquetas",
    items: [
      { id: "cro_papa_espinaca", categoryId: "croquetas", name: "Bolitas de papa, espinaca y queso en panko" },
      { id: "cro_brocoli_coliflor", categoryId: "croquetas", name: "Bolitas de brócoli, coliflor y queso con yogur eneldo" },
      { id: "cro_salmon_rescoldo", categoryId: "croquetas", name: "Salmón, cebolla morada al rescoldo y queso en panko" },
    ],
  },
  {
    id: "brusquetas",
    label: "Brusquetas",
    items: [
      { id: "bru_damasco_serrano", categoryId: "brusquetas", name: "Chutney de damasco y jamón serrano en pancito al oliva" },
      { id: "bru_salmon_ricota", categoryId: "brusquetas", name: "Salmón ahumado y ricota en pancito al oliva" },
      { id: "bru_peras_camembert", categoryId: "brusquetas", name: "Peras confitadas, camembert, nuez y dip de miel" },
      { id: "bru_cherry_albahaca", categoryId: "brusquetas", name: "Tomate cherry confitado, albahaca y queso" },
      { id: "bru_morcilla_membrillo", categoryId: "brusquetas", name: "Tártaro de morcilla y membrillo encurtido" },
      { id: "bru_roast_beef", categoryId: "brusquetas", name: "Roast beef de arrachera ahumada y bacon jam" },
    ],
  },
  {
    id: "samosas",
    label: "Samosas (Masa Philo)",
    items: [
      { id: "sam_pollo_nuez", categoryId: "samosas", name: "Pollo, nuez y ricota con salsa de soya" },
      { id: "sam_vegetales_curry", categoryId: "samosas", name: "Vegetales al curry con salsa yogur ciboulette" },
    ],
  },
  {
    id: "greditas",
    label: "Greditas Calientes",
    items: [
      { id: "gre_pastelera_ave", categoryId: "greditas", name: "Pastelera de choclo / pino de ave" },
      { id: "gre_chupe_macha", categoryId: "greditas", name: "Chupe de machas" },
      { id: "gre_aji_gallina", categoryId: "greditas", name: "Ají de gallina peruano" },
      { id: "gre_ostion_parmesana", categoryId: "greditas", name: "Ostión a la parmesana" },
    ],
  },
  {
    id: "empanaditas",
    label: "Empanaditas",
    items: [
      { id: "emp_cebolla_choclo", categoryId: "empanaditas", name: "Cebolla, choclo y queso" },
      { id: "emp_cherry_pesto", categoryId: "empanaditas", name: "Tomate cherry confitado, pesto y queso" },
      { id: "emp_macha_queso", categoryId: "empanaditas", name: "Macha y queso" },
      { id: "emp_mechada_queso", categoryId: "empanaditas", name: "Mechada y queso" },
      { id: "emp_champinon_queso", categoryId: "empanaditas", name: "Champiñón y queso" },
    ],
  },
  {
    id: "rollitos",
    label: "Rollitos",
    items: [
      { id: "rol_pepino_salmon", categoryId: "rollitos", name: "Pepino, salmón ahumado y queso crema" },
      { id: "rol_arroz_camaron", categoryId: "rollitos", name: "Masa de arroz, camarón ecuatoriano y mix verde" },
      { id: "rol_serrano_pistacho", categoryId: "rollitos", name: "Jamón serrano, rúcula, pistacho y balsámico" },
      { id: "rol_primavera", categoryId: "rollitos", name: "Primavera o jamón/queso" },
    ],
  },
  {
    id: "quiches",
    label: "Quiches (Masa Quebrada)",
    items: [
      { id: "qui_pollo_champinon", categoryId: "quiches", name: "Pollo, champiñón y queso" },
      { id: "qui_champinon_choclo", categoryId: "quiches", name: "Champiñón, choclo y queso" },
      { id: "qui_espinaca_queso", categoryId: "quiches", name: "Espinaca y queso" },
      { id: "qui_jaiba_queso", categoryId: "quiches", name: "Jaiba y queso" },
    ],
  },
  {
    id: "gratinados",
    label: "Gratinados",
    items: [
      { id: "gra_macha", categoryId: "gratinados", name: "Gratín de machas" },
      { id: "gra_champinon", categoryId: "gratinados", name: "Gratín de champiñón" },
      { id: "gra_ostion", categoryId: "gratinados", name: "Gratín de ostión" },
    ],
  },
  {
    id: "sarten_hierro",
    label: "Sartén de Hierro",
    items: [
      { id: "sar_res_provenzal", categoryId: "sarten_hierro", name: "Res provenzal" },
      { id: "sar_camaron_ajillo", categoryId: "sarten_hierro", name: "Camarón al ajillo" },
    ],
  },
  {
    id: "taquitos",
    label: "Taquitos",
    items: [
      { id: "taq_birria_res", categoryId: "taquitos", name: "Quesa birria de res con salsa verde" },
      { id: "taq_birria_cerdo", categoryId: "taquitos", name: "Quesa birria de cerdo ahumado con salsa fresca" },
      { id: "taq_tapabarriga", categoryId: "taquitos", name: "Tapabarriga, champiñón y salsa tatemada" },
      { id: "taq_camaron_guacamole", categoryId: "taquitos", name: "Camarón con salsa guacamole" },
    ],
  },
];

export const COCKTAIL_ITEM_MAP = new Map(
  COCKTAIL_CATEGORIES.flatMap((cat) =>
    cat.items.map((item) => [item.id, { ...item, categoryLabel: cat.label }])
  )
);

export const MEAT_CUTS = [
  "Tapabarriga a la leña / enjaulada",
  "Bife paleta a las brasas",
  "Costillar de cerdo ahumado al cilindro",
  "Lomo de cerdo ahumado",
  "Pechuga de pollo enlozada / a las brasas",
  "Drumsticks BBQ / a la chilena",
  "Longanizas artesanales",
  "Lomo liso a las brasas",
  "Lomo vetado a las brasas",
  "Punta ganso / Palanca",
] as const;

export const DEFAULT_MEAT_CUTS = [
  "Tapabarriga a la leña / enjaulada",
  "Bife paleta a las brasas",
  "Costillar de cerdo ahumado al cilindro",
  "Pechuga de pollo enlozada / a las brasas",
  "Longanizas artesanales",
];

export const HOT_SIDES = [
  "Especiales veggies (asados, rellenos, ratatouille y confitados en sartén de hierro)",
  "Puré de zapallo camote al rescoldo",
  "Pastelera de choclo",
  "Papas dominó",
  "Piña asada",
  "Salsa de champiñón",
] as const;

export const COLD_SIDES = [
  "Chilena (tomate, cebolla blanca y cilantro)",
  "La Chocla (choclo desgranado, palmito, ciboulette y lactonesa)",
  "Coleslaw (repollo morado, blanco, zanahoria y salsa yogur jengibre)",
  "Verde Hidropónica (lechuga hidropónica, rúcula, berros y dressing limón eneldo)",
  "Mediterránea (quinoa tricolor, cherry, pepino, aceitunas y queso)",
  "Carpaccio Veggie (betarraga, pepino, zucchini y dressing limón alcaparra)",
] as const;

export const MESON_CAMPESTRE_DESCRIPTION =
  "Pan amasado, tortilla al rescoldo, sopaipillas, tortillas mexicanas, crema de zapallo camote al rescoldo, vegetales confitados en sartén de hierro fundido, piña y cebolla asada al rescoldo, queso cheddar, cebolla morada, pepinillos, aceitunas, lechuga hidropónica, tomate cherry, palta, chucrut, hummus, ají verde, pebre, salsas y aderezos variados.";

export const MEDITERRANEA_DESCRIPTION =
  "Estación mediterránea con variedad de quesos, embutidos, frutas de estación, frutos secos, frutos confitados, grisinis, pancitos, mermeladas, dips y salsas.";

export const MOCKTAILS_DESCRIPTION =
  "Barra de mocktails sin alcohol: Mojito Virgen, Piña Colada Virgen y Mango Picante.";

export const DESSERTS_CATALOG = [
  "Leche asada",
  "Profiterol relleno de crema diplomática",
  "Kuchen (variedad)",
  "Tiramisú siciliano",
  "Crème brûlée",
  "Panna cotta de frutos rojos",
  "Brownie con helado",
  "Cheese cookie",
  "Mousse de frutos del bosque / chocolate",
  "Fruta de estación",
] as const;

export const SPIRITS_CATALOG = ["Pisco", "Whisky", "Gin", "Ron"] as const;

export const TRASNOCHE_CATALOG = [
  "Tapaditos enjundiosos (lomo de cerdo ahumado, pollo o res)",
  "Cucuruchos de papas fritas",
  "Consomé reponedor (ave, mariscos o vegetales)",
  "Cordero al palo de trasnoche",
] as const;

export const EXTRA_GROUPS: Array<{ id: ExtraGroupId; label: string; description: string }> = [
  { id: "barra", label: "Barra y Cerveza Artesanal", description: "Shoperas, barriles y servicio de barra." },
  { id: "ceremonia_lounge", label: "Ceremonia y Lounge", description: "Altares y estaciones de descanso." },
  { id: "infraestructura", label: "Carpas e Infraestructura", description: "Cobertura, escenario y proyección." },
  { id: "personal_apoyo", label: "Personal de Apoyo", description: "Animación, aseo de baños y parking." },
  { id: "entretencion_audio", label: "Shows, Audio y Packs Fiesta", description: "Packs DJ, pistas, efectos y entretención." },
];

export const EXTRAS_CATALOG: ExtraCatalogItem[] = [
  // Barra y Cerveza
  {
    id: "shop_cerveza_30l",
    group: "barra",
    name: "Shop Cerveza Artesanal (30 L)",
    detail: "Degustación de variedades, traslado e instalación de shopera.",
    unitPrice: 230000,
    unitLabel: "barril",
  },
  {
    id: "barril_extra_30l",
    group: "barra",
    name: "Barril Extra Cerveza Artesanal (30 L)",
    detail: "Barril adicional de 30 litros.",
    unitPrice: 130000,
    unitLabel: "barril",
  },
  {
    id: "servicio_barra_extra",
    group: "barra",
    name: "Servicio de Barra Adicional",
    detail: "Mobiliario de barra y personal barman adicional.",
    unitPrice: 120000,
    unitLabel: "barra",
  },

  // Ceremonia y Lounge
  {
    id: "altar_basico",
    group: "ceremonia_lounge",
    name: "Altar Pack Básico",
    detail: "Arco madera con macramé o tela, arrimo, sillas novios, alfombra y flores silvestres.",
    unitPrice: 140000,
    unitLabel: "pack",
  },
  {
    id: "lounge_palets",
    group: "ceremonia_lounge",
    name: "Lounge Palets Perimetral",
    detail: "12 bancas de palets, 6 mesas centrales, alfombras y decoración base.",
    unitPrice: 80000,
    unitLabel: "set",
  },
  {
    id: "lounge_premium",
    group: "ceremonia_lounge",
    name: "Lounge Premium Base",
    detail: "2 sofás, 12 puff, 2 mesas de centro y 2 alfombras decorativas.",
    unitPrice: 450000,
    unitLabel: "set",
  },

  // Infraestructura y Carpas
  {
    id: "carpa_beduina_20x10",
    group: "infraestructura",
    name: "Carpa Beduina 20 × 10 m",
    detail: "Diseño moderno de alta cobertura.",
    unitPrice: 850000,
    unitLabel: "unidad",
  },
  {
    id: "carpa_blanca_10x10",
    group: "infraestructura",
    name: "Carpa Blanca Estructural 10 × 10 m",
    detail: "Cobertura de techo sin paredes laterales.",
    unitPrice: 850000,
    unitLabel: "unidad",
  },
  {
    id: "carpa_tradicional_12x6",
    group: "infraestructura",
    name: "Carpa Tradicional Básica 12 × 6 m",
    detail: "Disponible con o sin laterales.",
    unitPrice: 480000,
    unitLabel: "unidad",
  },
  {
    id: "escenario_244",
    group: "infraestructura",
    name: "Escenario 2.44 × 2.44 m",
    detail: "Módulo elevador para show o presentaciones.",
    unitPrice: 170000,
    unitLabel: "módulo",
  },
  {
    id: "data_telon",
    group: "infraestructura",
    name: "Data y Telón",
    detail: "Proyector audiovisual y pantalla de proyección.",
    unitPrice: 60000,
    unitLabel: "pack",
  },

  // Personal de Apoyo
  {
    id: "animador_cotillon",
    group: "personal_apoyo",
    name: "Animador (Hasta Cotillón)",
    detail: "Conducción desde el cóctel hasta el inicio del cotillón.",
    unitPrice: 230000,
    unitLabel: "evento",
  },
  {
    id: "animador_completo",
    group: "personal_apoyo",
    name: "Animador (Evento Completo)",
    detail: "Conducción continua desde cóctel hasta término del evento.",
    unitPrice: 280000,
    unitLabel: "evento",
  },
  {
    id: "servicio_aseo",
    group: "personal_apoyo",
    name: "Servicio de Aseo de Baños",
    detail: "Personal dedicado a limpieza y sanitización continua.",
    unitPrice: 70000,
    unitLabel: "evento",
  },
  {
    id: "servicio_parking",
    group: "personal_apoyo",
    name: "Servicio de Parking",
    detail: "Encargado de estacionamiento, recepción y orden vehicular.",
    unitPrice: 50000,
    unitLabel: "evento",
  },

  // Entretención, Shows y Packs Fiesta
  {
    id: "camara_360",
    group: "entretencion_audio",
    name: "Cámara 360° (2 horas)",
    detail: "Plataforma video 360°. Más traslado según comuna.",
    unitPrice: 350000,
    unitLabel: "servicio",
  },
  {
    id: "pantalla_led_3x2",
    group: "entretencion_audio",
    name: "Pantalla LED 3 × 2 m",
    detail: "Alta definición para eventos.",
    unitPrice: 320000,
    unitLabel: "unidad",
  },
  {
    id: "show_cabezones",
    group: "entretencion_audio",
    name: "Show Cabezones",
    detail: "Intervención animada con personajes cabezones.",
    unitPrice: 300000,
    unitLabel: "show",
  },
  {
    id: "espejo_magico",
    group: "entretencion_audio",
    name: "Espejo Mágico (2 horas)",
    detail: "Más traslado según comuna.",
    unitPrice: 250000,
    unitLabel: "servicio",
  },
  {
    id: "cabina_fotografica",
    group: "entretencion_audio",
    name: "Cabina Fotográfica (2 horas)",
    detail: "Más traslado según comuna.",
    unitPrice: 220000,
    unitLabel: "servicio",
  },
  {
    id: "pista_led_30m2",
    group: "entretencion_audio",
    name: "Pista de Baile LED 30 m²",
    detail: "Más traslado según comuna.",
    unitPrice: 450000,
    unitLabel: "pack",
  },
  {
    id: "pista_ajedrez_30m2",
    group: "entretencion_audio",
    name: "Pista de Baile Ajedrez 30 m²",
    detail: "Más traslado según comuna.",
    unitPrice: 200000,
    unitLabel: "pack",
  },
  {
    id: "chispa_fria_2",
    group: "entretencion_audio",
    name: "Chispa Fría (2 máquinas)",
    detail: "Efecto de chispas frías para interior o exterior.",
    unitPrice: 120000,
    unitLabel: "pack",
  },
  {
    id: "chispa_fria_4",
    group: "entretencion_audio",
    name: "Chispa Fría (4 máquinas)",
    detail: "Efecto de chispas frías para momentos clave.",
    unitPrice: 200000,
    unitLabel: "pack",
  },
  {
    id: "show_robot_led",
    group: "entretencion_audio",
    name: "Show Robot LED",
    detail: "Intervención temática en pista de baile.",
    unitPrice: 170000,
    unitLabel: "show",
  },
  {
    id: "baile_entretenido",
    group: "entretencion_audio",
    name: "Baile Entretenido",
    detail: "Bloque guiado de animación y baile.",
    unitPrice: 190000,
    unitLabel: "show",
  },
  {
    id: "show_la_mascara",
    group: "entretencion_audio",
    name: "Show La Máscara",
    detail: "Tarifa referencial ($200k–$250k según formato).",
    unitPrice: 225000,
    unitLabel: "show",
  },
  {
    id: "pack_fiesta_1",
    group: "entretencion_audio",
    name: "Pack Fiesta 1 (hasta 45 PAX)",
    detail: "6 h: DJ + técnico + 2 parlantes + 2 BEAM + 6 Par LED + Truss 4m.",
    unitPrice: 490000,
    unitLabel: "pack",
  },
  {
    id: "pack_fiesta_2",
    group: "entretencion_audio",
    name: "Pack Fiesta 2 (hasta 100 PAX)",
    detail: "8 h: DJ + animador + 4 parlantes + 4 BEAM + humo + 10 focos perimetrales.",
    unitPrice: 790000,
    unitLabel: "pack",
  },
  {
    id: "pack_fiesta_3",
    group: "entretencion_audio",
    name: "Pack Fiesta 3 (100–200 PAX)",
    detail: "10 h: audio salón + ceremonia + subbajos + TV 50\" + 2 chispas frías.",
    unitPrice: 890000,
    unitLabel: "pack",
  },
  {
    id: "pack_fiesta_4",
    group: "entretencion_audio",
    name: "Pack Fiesta 4 (hasta 250 PAX)",
    detail: "10 h: audio reforzado + cielo disco + pista ajedrez 6×5m + chispas frías.",
    unitPrice: 1350000,
    unitLabel: "pack",
  },
  {
    id: "pack_fiesta_5",
    group: "entretencion_audio",
    name: "Pack Fiesta 5 (hasta 300 PAX)",
    detail: "10 h: producción mega evento + pista LED + pantalla LED 3×2m + cielo disco.",
    unitPrice: 1900000,
    unitLabel: "pack",
  },
];

export const EXTRAS_MAP = new Map(EXTRAS_CATALOG.map((item) => [item.id, item]));

export const VENUES_CATALOG: VenueCatalogItem[] = [
  {
    id: "none",
    name: "Recinto propio / Sin venue asociado",
    location: "Según cliente",
    description: "El evento se realiza en parcela, domicilio o salón contratado por el cliente.",
    options: [{ id: "default", label: "No aplica" }],
  },
  {
    id: "granja_matilde",
    name: "Granja Matilde",
    location: "Yumbel",
    description:
      "Carpa de eventos, quincho para banquetería, baños, cabaña, viña, lounges de palets/fardos e iluminación. Ingreso 48 hrs antes.",
    options: [{ id: "arriendo", label: "Arriendo completo" }],
  },
  {
    id: "club_militar",
    name: "Centro de Eventos Club Militar",
    location: "San Pedro de la Paz (Laguna Chica)",
    description: "Salones con calefacción central. Tramos 1–50 PAX y 51–120 PAX.",
    maxPax: 120,
    options: [
      { id: "salon_ohiggins", label: "Salón O'Higgins" },
      { id: "terraza", label: "Terraza" },
      { id: "salon_terraza", label: "Salón O'Higgins + Terraza" },
    ],
  },
  {
    id: "espacio_namaste",
    name: "Espacio Namasté",
    location: "Chacay, Santa Juana",
    description: "Salón rodeado de naturaleza a 15 min de Santa Juana y 50 min de Concepción. Tarifa según tramo de PAX.",
    options: [{ id: "salon", label: "Arriendo según PAX" }],
  },
  {
    id: "casa_canto_rio",
    name: "Casa Canto Río",
    location: "San Pedro de la Paz",
    description: "Baños, cocina, áreas verdes y salón. Garantía reembolsable de $50.000.",
    maxPax: 70,
    options: [{ id: "salon", label: "Arriendo por tramo (máx. 70 PAX)" }],
  },
  {
    id: "membrillar",
    name: "Centro Membrillar",
    location: "Santa Juana",
    description: "Tarifa por persona según temporada.",
    options: [
      { id: "temp_baja", label: "Temporada Baja ($18.000/PAX)" },
      { id: "temp_alta", label: "Temporada Alta ($20.000/PAX)" },
    ],
  },
  {
    id: "anylu",
    name: "Centro Anylu",
    location: "Santa Juana",
    description: "Capacidad máxima 80 PAX. Tarifa por persona según jornada.",
    maxPax: 80,
    options: [
      { id: "solo_dia", label: "Solo Día ($12.000/PAX)" },
      { id: "dia_y_noche", label: "Día y Noche ($14.000/PAX)" },
    ],
  },
];

export const STANDARD_COMMERCIAL_TERMS = [
  "Valores expresados en pesos chilenos (CLP), netos sin IVA. Si requiere factura, se adiciona el 19% de IVA vigente.",
  "La cotización tiene una vigencia de 30 días corridos desde su emisión. Confirmar disponibilidad de fecha con un mínimo de 3 meses de antelación.",
  "Plan de pagos estándar: 30% de abono no reembolsable para congelar fecha y valor; 30% a los 30 días del primer abono; 40% restante 15 días antes del evento.",
  "Modificaciones de fecha o cantidad de invitados permitidas hasta 30 días previos al evento.",
  "Disponibilidad del recinto: se solicita acceso 1 día previo y la mañana posterior al evento para elaboración, montaje y desmontaje.",
  "Calidad cárnica: cortes nacionales Categoría V proveídos por Carnicerías JD. Ante alzas significativas de proveedores, se podrá acordar ajuste o cambio de insumo manteniendo la calidad.",
  "Normativa sanitaria: por reglamento de higiene y manipulación de alimentos, no se hace entrega al cliente de alimentos procesados sobrantes al término del evento.",
  "Descuento Matrimonios.cl: las cotizaciones contactadas a través de Matrimonios.cl acceden a un 3% de descuento sobre el neto de la propuesta.",
];

export const TRAVEL_ZONE_OPTIONS = [
  { id: "gran_concepcion", label: "Gran Concepción", defaultFee: 0, note: "Traslado incluido en base." },
  { id: "alrededores", label: "Alrededores", defaultFee: 120000, note: "Santa Juana, Florida, Yumbel, Yungay, etc." },
  { id: "otra_region", label: "Otra región (ej. Pucón)", defaultFee: 850000, note: "Flete largo + viáticos y alojamiento del equipo." },
  { id: "personalizado", label: "Personalizado", defaultFee: 0, note: "Ingresa el monto exacto." },
] as const;

export function clonePricing(): PricingConfig {
  return {
    basePricePerPax: { ...DEFAULT_PRICING.basePricePerPax },
    scaleTiers: DEFAULT_PRICING.scaleTiers.map((t) => ({ ...t })),
    scaleOverride: DEFAULT_PRICING.scaleOverride,
    bocadoUnitPrice: DEFAULT_PRICING.bocadoUnitPrice,
    mediterraneaPerPax: DEFAULT_PRICING.mediterraneaPerPax,
    corderoUnitPrice: DEFAULT_PRICING.corderoUnitPrice,
    postresPerPax: DEFAULT_PRICING.postresPerPax,
    cafePerPax: DEFAULT_PRICING.cafePerPax,
    mocktailsPerPax: DEFAULT_PRICING.mocktailsPerPax,
    aperitivoBarraPerPax: DEFAULT_PRICING.aperitivoBarraPerPax,
    barraSoloServicioFixed: DEFAULT_PRICING.barraSoloServicioFixed,
    trasnochePerPax: DEFAULT_PRICING.trasnochePerPax,
    vajillaCompletaPerPax: DEFAULT_PRICING.vajillaCompletaPerPax,
    mobiliarioComedorPerPax: DEFAULT_PRICING.mobiliarioComedorPerPax,
  };
}

function makeBaseDoc(overrides: {
  meta: QuoteDocumentV1["meta"];
  event: Omit<QuoteDocumentV1["event"], "customFields" | "eventTypeCustom" | "workSpace"> & {
    customFields?: QuoteDocumentV1["event"]["customFields"];
    eventTypeCustom?: string;
    workSpace?: string;
  };
  format: QuoteFormat;
  menu: Omit<QuoteDocumentV1["menu"], "cocktail"> & {
    cocktail: Omit<QuoteDocumentV1["menu"]["cocktail"], "customItems"> & {
      customItems?: string[];
    };
  };
  extras?: QuoteDocumentV1["extras"];
  customItems?: QuoteDocumentV1["customItems"];
  customSections?: QuoteDocumentV1["customSections"];
  scope?: QuoteDocumentV1["scope"];
  venue?: QuoteDocumentV1["venue"];
  logistics?: QuoteDocumentV1["logistics"];
  commercial?: Partial<QuoteDocumentV1["commercial"]>;
}): QuoteDocumentV1 {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: new Date().toISOString(),
    meta: overrides.meta,
    event: {
      ...overrides.event,
      eventTypeCustom: overrides.event.eventTypeCustom ?? "",
      workSpace: overrides.event.workSpace ?? "",
      customFields: overrides.event.customFields ?? [],
    },
    format: overrides.format,
    pricing: clonePricing(),
    menu: {
      ...overrides.menu,
      cocktail: {
        ...overrides.menu.cocktail,
        customItems: overrides.menu.cocktail.customItems ?? [],
      },
    },
    staffing: {
      autoCalculate: true,
      chefAsador: 1,
      cocineros: 3,
      copero: 1,
      garzones: 4,
      barman: 1,
      ayudanteBarman: 0,
      encargadoSalon: 1,
    },
    extras: overrides.extras ?? [],
    customItems: overrides.customItems ?? [],
    customSections: overrides.customSections ?? [],
    scope: overrides.scope ?? {
      mode: "auto_plus_custom",
      customIncluded: [],
      customNotIncluded: [],
    },
    venue: overrides.venue ?? { venueId: "none", optionId: "default", customPrice: null },
    logistics: overrides.logistics ?? {
      travelZone: "gran_concepcion",
      travelFee: 0,
      travelNotes: "",
    },
    commercial: {
      matrimoniosClDiscount: overrides.event.channel === "matrimonios_cl",
      extraDiscountType: "fixed",
      extraDiscountValue: 0,
      manualAdjustment: 0,
      manualAdjustmentReason: "",
      includeIva: false,
      validityDays: 30,
      paymentSchedule: [30, 30, 40],
      customTermsNotes: "",
      disabledStandardTerms: [],
      customClauses: [],
      pdfOptions: { ...DEFAULT_PDF_OPTIONS },
      ...overrides.commercial,
    },
  };
}

export const QUOTE_PRESETS: QuotePreset[] = [
  {
    id: "matrimonio_70",
    name: "Matrimonio Integral 70 PAX",
    tag: "Buffet + Cordero + Barra",
    description: "Cóctel 6 bocados, mocktails, cordero al palo, buffet del asador, postres, café y barra abierta.",
    referenceLabel: "Ref. histórica: $5.508.400",
    build: () =>
      makeBaseDoc({
        meta: {
          quoteId: "FDP-2027-070",
          version: 1,
          status: "borrador",
          templateName: "Matrimonio Integral 70 PAX",
        },
        event: {
          clientName: "Novios (Referencia 70 PAX)",
          eventTitle: "Matrimonio Almuerzo Criollo",
          eventType: "matrimonio",
          date: "2027-12-27",
          timeRange: "13:00 a 01:00 hrs",
          location: "Concepción",
          pax: 70,
          contactPhone: "+56 9 6895 3189",
          contactEmail: "",
          channel: "directo",
          season: "2026 - 2027",
          notes: "Incluye mocktails y cordero al palo a la vista.",
        },
        format: "buffet_asador",
        menu: {
          meatGramsPerPax: 450,
          meatFixedTotalKg: null,
          selectedCuts: [...DEFAULT_MEAT_CUTS],
          corderoCount: 1,
          cocktail: {
            enabled: true,
            mode: "per_pax",
            bocadosPerPax: 6,
            fixedTotalBocados: 420,
            selectedItems: [
              "cev_salmon",
              "bro_camaron_tempura",
              "bru_damasco_serrano",
              "emp_mechada_queso",
              "gre_pastelera_ave",
              "qui_espinaca_queso",
            ],
          },
          mediterranea: false,
          hotSides: [...HOT_SIDES],
          coldSides: [...COLD_SIDES],
          mesonCampestre: false,
          desserts: {
            enabled: true,
            unitsPerPax: 3,
            selectedItems: [
              "Leche asada",
              "Tiramisú siciliano",
              "Brownie con helado",
            ],
          },
          coffeeStation: true,
          drinks: {
            mode: "barra_completa",
            mocktails: true,
            selectedSpirits: ["Pisco", "Gin"],
            notes: "Recepción con Pisco sour, Ramazzotti, espumante y cervezas. Trasnoche con tinto de verano y 2 destilados.",
          },
          trasnoche: { enabled: false, items: [] },
          tableware: "vajilla_completa",
          diningFurniture: false,
        },
      }),
  },
  {
    id: "scarlet_100_barra",
    name: "Matrimonio Buffet 100 PAX (Con Barra)",
    tag: "Full + Trasnoche + Mobiliario",
    description: "Propuesta completa con cóctel 6 bocados, buffet, postres, café, trasnoche, mobiliario comedor y barra completa.",
    referenceLabel: "Ref. Scarlet Pino: $8.200.000",
    build: () =>
      makeBaseDoc({
        meta: {
          quoteId: "FDP-2027-100B",
          version: 1,
          status: "borrador",
          templateName: "Matrimonio Buffet 100 PAX (Con Barra)",
        },
        event: {
          clientName: "Scarlet Pino",
          eventTitle: "Matrimonio Scarlet Pino (Con Barra)",
          eventType: "matrimonio",
          date: "2027-12-18",
          timeRange: "Por confirmar",
          location: "Concepción",
          pax: 100,
          contactPhone: "",
          contactEmail: "",
          channel: "directo",
          season: "2026 - 2027",
          notes: "Comparativa versión con barra incluida.",
        },
        format: "buffet_asador",
        menu: {
          meatGramsPerPax: 450,
          meatFixedTotalKg: null,
          selectedCuts: [...DEFAULT_MEAT_CUTS],
          corderoCount: 0,
          cocktail: {
            enabled: true,
            mode: "per_pax",
            bocadosPerPax: 6,
            fixedTotalBocados: 600,
            selectedItems: [
              "cev_salmon",
              "bro_res_molida",
              "bru_peras_camembert",
              "emp_macha_queso",
              "rol_serrano_pistacho",
              "sar_camaron_ajillo",
            ],
          },
          mediterranea: false,
          hotSides: [...HOT_SIDES],
          coldSides: [...COLD_SIDES],
          mesonCampestre: false,
          desserts: {
            enabled: true,
            unitsPerPax: 3,
            selectedItems: [
              "Leche asada",
              "Crème brûlée",
              "Panna cotta de frutos rojos",
            ],
          },
          coffeeStation: true,
          drinks: {
            mode: "barra_completa",
            mocktails: false,
            selectedSpirits: ["Pisco", "Whisky"],
            notes: "Pisco sour, Ramazzotti o Aperol, espumante, cervezas y tinto de verano.",
          },
          trasnoche: {
            enabled: true,
            items: [
              "Tapaditos enjundiosos (lomo de cerdo ahumado, pollo o res)",
              "Cucuruchos de papas fritas",
              "Consomé reponedor (ave, mariscos o vegetales)",
            ],
          },
          tableware: "vajilla_completa",
          diningFurniture: true,
        },
      }),
  },
  {
    id: "scarlet_100_sin_barra",
    name: "Matrimonio Buffet 100 PAX (Sin Barra)",
    tag: "Bebidas cliente + Barman",
    description: "Igual a Scarlet Pino con barra, pero con bebestibles aportados por el cliente (incluye barman y mueble barra).",
    referenceLabel: "Ref. Scarlet Pino: $7.650.000",
    build: () => {
      const doc = QUOTE_PRESETS.find((p) => p.id === "scarlet_100_barra")!.build();
      doc.meta.quoteId = "FDP-2027-100SB";
      doc.meta.templateName = "Matrimonio Buffet 100 PAX (Sin Barra)";
      doc.event.eventTitle = "Matrimonio Scarlet Pino (Sin Barra)";
      doc.event.notes = "Bebestibles de aperitivo y barra proveídos por el cliente.";
      doc.menu.drinks.mode = "solo_servicio";
      doc.menu.drinks.notes = "Bebestibles aportados por el cliente. Incluye mobiliario de barra y barman.";
      return doc;
    },
  },
  {
    id: "cumple_daniela_40",
    name: "Cumpleaños Cóctel + Piqueo 40 PAX",
    tag: "Calce exacto",
    description: "6 bocados por persona + Piqueo Parrilla Enjaulada y Mesón Campestre, bebidas del cliente.",
    referenceLabel: "Ref. Daniela Ramírez: $2.250.000 exacto",
    build: () =>
      makeBaseDoc({
        meta: {
          quoteId: "FDP-2026-040",
          version: 1,
          status: "borrador",
          templateName: "Cumpleaños Cóctel + Piqueo 40 PAX",
        },
        event: {
          clientName: "Daniela Ramírez",
          eventTitle: "Cumpleaños Daniela Ramírez",
          eventType: "cumpleanos",
          date: "2026-12-19",
          timeRange: "18:00 a 22:00 hrs",
          location: "Santa Juana",
          pax: 40,
          contactPhone: "",
          contactEmail: "",
          channel: "directo",
          season: "2026 - 2027",
          notes: "Aperitivo proveído por el cliente. Desechables ecológicos.",
        },
        format: "piqueo_parrilla",
        menu: {
          meatGramsPerPax: 450,
          meatFixedTotalKg: null,
          selectedCuts: [...DEFAULT_MEAT_CUTS],
          corderoCount: 0,
          cocktail: {
            enabled: true,
            mode: "per_pax",
            bocadosPerPax: 6,
            fixedTotalBocados: 240,
            selectedItems: [
              "cev_reineta",
              "bro_pollo_bbq",
              "cro_papa_espinaca",
              "bru_cherry_albahaca",
              "emp_cebolla_choclo",
              "rol_pepino_salmon",
            ],
          },
          mediterranea: false,
          hotSides: [],
          coldSides: [],
          mesonCampestre: true,
          desserts: { enabled: false, unitsPerPax: 3, selectedItems: [] },
          coffeeStation: false,
          drinks: {
            mode: "cliente",
            mocktails: false,
            selectedSpirits: [],
            notes: "Aperitivo y bebestibles proveídos por el cliente.",
          },
          trasnoche: { enabled: false, items: [] },
          tableware: "desechables",
          diningFurniture: false,
        },
      }),
  },
  {
    id: "cumple_leo_30",
    name: "Cumpleaños Piqueo 30 PAX",
    tag: "Evento íntimo",
    description: "Solo Piqueo Parrilla Enjaulada (450 g/PAX) + Mesón Campestre 'Con Todo' y desechables ecológicos.",
    referenceLabel: "Ref. Leo Vizcarra: $1.550.000",
    build: () =>
      makeBaseDoc({
        meta: {
          quoteId: "FDP-2026-030",
          version: 1,
          status: "borrador",
          templateName: "Cumpleaños Piqueo 30 PAX",
        },
        event: {
          clientName: "Leo Vizcarra",
          eventTitle: "Cumpleaños Leo Vizcarra - Piqueo Parrilla",
          eventType: "cumpleanos",
          date: "2026-11-08",
          timeRange: "3 a 4 horas de servicio",
          location: "Yungay",
          pax: 30,
          contactPhone: "",
          contactEmail: "",
          channel: "directo",
          season: "2026 - 2027",
          notes: "Formato ágil con factor de escala para evento íntimo.",
        },
        format: "piqueo_parrilla",
        menu: {
          meatGramsPerPax: 450,
          meatFixedTotalKg: null,
          selectedCuts: [...DEFAULT_MEAT_CUTS],
          corderoCount: 0,
          cocktail: {
            enabled: false,
            mode: "per_pax",
            bocadosPerPax: 6,
            fixedTotalBocados: 180,
            selectedItems: [],
          },
          mediterranea: false,
          hotSides: [],
          coldSides: [],
          mesonCampestre: true,
          desserts: { enabled: false, unitsPerPax: 3, selectedItems: [] },
          coffeeStation: false,
          drinks: {
            mode: "cliente",
            mocktails: false,
            selectedSpirits: [],
            notes: "",
          },
          trasnoche: { enabled: false, items: [] },
          tableware: "desechables",
          diningFurniture: false,
        },
      }),
  },
  {
    id: "coctel_malon_100",
    name: "Cóctel Malón Unitario 100 PAX",
    tag: "800 bocados",
    description: "Venta por bocado unitario ($2.375 c/u). Recomendado 8 bocados por persona (~75 min).",
    referenceLabel: "Ref. Josefa & Camila: $1.900.000",
    build: () =>
      makeBaseDoc({
        meta: {
          quoteId: "FDP-2027-MALON",
          version: 1,
          status: "borrador",
          templateName: "Cóctel Malón Unitario 100 PAX",
        },
        event: {
          clientName: "Josefa & Camila",
          eventTitle: "Cóctel Malón - Anexo Bocados",
          eventType: "matrimonio",
          date: "2027-01-30",
          timeRange: "75 min aprox.",
          location: "Puente 7, Camino Florida",
          pax: 100,
          contactPhone: "",
          contactEmail: "",
          channel: "directo",
          season: "2026 - 2027",
          notes: "Pedido mínimo 500 bocados, mínimo 40 unidades por variedad.",
        },
        format: "coctel_malon",
        menu: {
          meatGramsPerPax: 0,
          meatFixedTotalKg: null,
          selectedCuts: [],
          corderoCount: 0,
          cocktail: {
            enabled: true,
            mode: "fixed_total",
            bocadosPerPax: 8,
            fixedTotalBocados: 800,
            selectedItems: [
              "cev_salmon",
              "bro_camaron_tempura",
              "cro_salmon_rescoldo",
              "bru_damasco_serrano",
              "emp_mechada_queso",
              "rol_arroz_camaron",
              "taq_birria_res",
              "gre_chupe_macha",
            ],
          },
          mediterranea: false,
          hotSides: [],
          coldSides: [],
          mesonCampestre: false,
          desserts: { enabled: false, unitsPerPax: 3, selectedItems: [] },
          coffeeStation: false,
          drinks: {
            mode: "cliente",
            mocktails: false,
            selectedSpirits: [],
            notes: "",
          },
          trasnoche: { enabled: false, items: [] },
          tableware: "desechables",
          diningFurniture: false,
        },
      }),
  },
];

export function createBlankQuote(): QuoteDocumentV1 {
  const today = new Date();
  const future = new Date(today.getFullYear(), today.getMonth() + 4, 15);
  const dateStr = future.toISOString().slice(0, 10);

  return makeBaseDoc({
    meta: {
      quoteId: `FDP-${today.getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
      version: 1,
      status: "borrador",
    },
    event: {
      clientName: "",
      eventTitle: "",
      eventType: "otro",
      date: dateStr,
      timeRange: "Por confirmar",
      location: "",
      pax: 50,
      contactPhone: "",
      contactEmail: "",
      channel: "directo",
      season: "2026 - 2027",
      notes: "",
      customFields: [],
    },
    format: "libre",
    menu: {
      meatGramsPerPax: 450,
      meatFixedTotalKg: null,
      selectedCuts: [],
      corderoCount: 0,
      cocktail: {
        enabled: false,
        mode: "per_pax",
        bocadosPerPax: 6,
        fixedTotalBocados: 300,
        selectedItems: [],
        customItems: [],
      },
      mediterranea: false,
      hotSides: [],
      coldSides: [],
      mesonCampestre: false,
      desserts: { enabled: false, unitsPerPax: 3, selectedItems: [] },
      coffeeStation: false,
      drinks: {
        mode: "cliente",
        mocktails: false,
        selectedSpirits: [],
        notes: "",
      },
      trasnoche: { enabled: false, items: [] },
      tableware: "desechables",
      diningFurniture: false,
    },
  });
}
