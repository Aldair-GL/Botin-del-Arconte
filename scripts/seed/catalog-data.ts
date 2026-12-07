// Todo lo de aquí es inventado: universos, personajes, editoriales y proveedores.
// Si algo se parece a algo real, es casualidad (y avisadme).

export const universes = [
  {
    slug: "cronicas-de-vellum",
    name: "Crónicas de Vellum",
    tagline: "Cartógrafos que dibujan el mundo antes de que exista.",
    description:
      "En Vellum lo que no está en el mapa no existe todavía. Los cartógrafos lo saben, y por eso nadie les presta una pluma.",
    accent: "#8c5a2b",
  },
  {
    slug: "mecha-kobo-omori",
    name: "Mecha Kōbō Ōmori",
    tagline: "Un taller de barrio que repara robots gigantes a plazos.",
    description:
      "La familia Ōmori lleva tres generaciones apretando tornillos del tamaño de un portal. El anime va de eso, y de pagar las facturas.",
    accent: "#3f6e8c",
  },
  {
    slug: "los-nueve-faros",
    name: "Los Nueve Faros",
    tagline: "Fareros que guían naves por la niebla estelar.",
    description:
      "Nueve torres, nueve fareros y una niebla que se come las rutas comerciales. Space opera con más termos de café que láseres.",
    accent: "#2b6b6b",
  },
  {
    slug: "bestiario-de-bolsillo",
    name: "Bestiario de Bolsillo",
    tagline: "Criaturas pequeñas, mordiscos grandes.",
    description:
      "Un juego de cartas sobre los bichos que viven en tu despensa, tu biblioteca y, si no tienes cuidado, tu mochila.",
    accent: "#5f7f35",
  },
  {
    slug: "neon-cantabrico",
    name: "Neón Cantábrico",
    tagline: "Ciberpunk con olor a salitre y orvallo.",
    description:
      "Un puerto del norte en 2091: implantes, sidra sintética y una lluvia fina que estropea todos los hologramas.",
    accent: "#8c3f6b",
  },
  {
    slug: "la-cocina-del-nigromante",
    name: "La Cocina del Nigromante",
    tagline: "Un nigromante jubilado que solo quiere hacer croquetas.",
    description:
      "Ha dejado lo de levantar ejércitos. Ahora levanta bechamel. Los esqueletos siguen viniendo a comer los domingos.",
    accent: "#a06a1f",
  },
] as const;

type CategorySeed = { slug: string; name: string; blurb: string; children: [string, string][] };

export const categories: CategorySeed[] = [
  {
    slug: "cartas",
    name: "Cartas coleccionables",
    blurb: "Sobres, cajas, mazos listos para jugar y esas cartas sueltas que te faltan.",
    children: [
      ["sobres", "Sobres"],
      ["cajas-de-sobres", "Cajas de sobres"],
      ["mazos-preconstruidos", "Mazos preconstruidos"],
      ["cartas-sueltas", "Cartas sueltas"],
    ],
  },
  {
    slug: "figuras",
    name: "Figuras",
    blurb: "A escala, cabezonas o para montar tú. Todas miran mejor desde una estantería.",
    children: [
      ["figuras-escala", "Figuras a escala"],
      ["figuras-chibi", "Figuras chibi"],
      ["maquetas", "Maquetas para montar"],
    ],
  },
  {
    slug: "merch-anime",
    name: "Merchandising anime",
    blurb: "Para llevar puesto, colgar en la pared o tomarte el café con dignidad.",
    children: [
      ["ropa", "Ropa"],
      ["posters-y-laminas", "Pósters y láminas"],
      ["hogar", "Tazas y hogar"],
    ],
  },
  {
    slug: "videojuegos",
    name: "Videojuegos",
    blurb: "Ediciones físicas, de coleccionista y bandas sonoras para poner de fondo.",
    children: [
      ["ediciones-coleccionista", "Ediciones de coleccionista"],
      ["bandas-sonoras", "Bandas sonoras"],
    ],
  },
  {
    slug: "juegos-de-mesa",
    name: "Juegos de mesa",
    blurb: "Para la tarde del domingo, para la cena con amigos o para perder amigos.",
    children: [
      ["estrategia", "Estrategia"],
      ["cooperativos", "Cooperativos"],
      ["party", "Party"],
    ],
  },
  {
    slug: "accesorios",
    name: "Accesorios",
    blurb: "Fundas, dados, tapetes y todo lo que protege a lo que de verdad importa.",
    children: [
      ["fundas", "Fundas"],
      ["dados", "Dados"],
      ["tapetes", "Tapetes"],
      ["cajas-y-carpetas", "Cajas y carpetas"],
    ],
  },
];

export const tags = [
  ["novedad", "Novedad"],
  ["preventa", "Preventa"],
  ["edicion-limitada", "Edición limitada"],
  ["para-regalar", "Para regalar"],
  ["para-novatos", "Para empezar"],
  ["cooperativo", "Cooperativo"],
  ["dos-jugadores", "Para dos"],
  ["rebajado", "Rebajado"],
  ["pintado-a-mano", "Pintado a mano"],
  ["hecho-cerca", "Hecho cerca"],
] as const;

export const suppliers = [
  { name: "Distribuciones Grifo Lento", leadDays: 21, notes: "Cartas y accesorios. Lentos pero nunca fallan." },
  { name: "Imprenta Tres Lunas", leadDays: 10, notes: "Láminas, pósters y juegos de mesa pequeños." },
  { name: "Taller de Resina Pizarra", leadDays: 45, notes: "Figuras. Si dicen 45 días, cuenta 60." },
  { name: "Editorial Mesa Redonda", leadDays: 14, notes: "Juegos de mesa y videojuegos en físico." },
] as const;

export const locations = [
  { code: "DESVAN", name: "Mostrador del desván", kind: "store", supplier: null },
  { code: "BOTICA", name: "La Botica del Dado (tienda hermana)", kind: "store", supplier: null },
  { code: "ALM-PUERTO", name: "Almacén del puerto", kind: "warehouse", supplier: null },
  { code: "PROV-GRIFO", name: "Distribuciones Grifo Lento", kind: "supplier", supplier: "Distribuciones Grifo Lento" },
  { code: "PROV-LUNAS", name: "Imprenta Tres Lunas", kind: "supplier", supplier: "Imprenta Tres Lunas" },
  { code: "PROV-PIZARRA", name: "Taller de Resina Pizarra", kind: "supplier", supplier: "Taller de Resina Pizarra" },
  { code: "PROV-MESA", name: "Editorial Mesa Redonda", kind: "supplier", supplier: "Editorial Mesa Redonda" },
] as const;

export type StockPlan =
  | "ok" // repartido entre tienda y almacén
  | "low" // quedan una o dos
  | "out" // agotado, pero viene de la tienda hermana o del almacén
  | "pre"; // aún no ha salido: solo reserva

type Rarity = "common" | "rare" | "epic";

export type ProductSeed = {
  name: string;
  category: string;
  universe: string | null;
  rarity: Rarity;
  summary: string;
  description: string;
  tags: string[];
  // [etiqueta, precio en euros, precio anterior]
  variants: [string, number, number?][];
  stock?: StockPlan;
  supplier: string;
};

const GRIFO = "PROV-GRIFO";
const LUNAS = "PROV-LUNAS";
const PIZARRA = "PROV-PIZARRA";
const MESA = "PROV-MESA";

export const products: ProductSeed[] = [
  // ── cartas ────────────────────────────────────────────────
  {
    name: "Sobre «Mareas de Tinta»",
    category: "sobres",
    universe: "cronicas-de-vellum",
    rarity: "common",
    summary: "10 cartas, una rara garantizada y olor a imprenta recién abierta.",
    description:
      "La tercera expansión de Vellum trae mapas que se inundan y cartógrafos que dibujan barcas a toda prisa. Cada sobre lleva al menos una carta rara; las foil van por libre.",
    tags: ["novedad"],
    variants: [["Sobre suelto", 4.5]],
    supplier: GRIFO,
  },
  {
    name: "Caja de 24 sobres «Mareas de Tinta»",
    category: "cajas-de-sobres",
    universe: "cronicas-de-vellum",
    rarity: "rare",
    summary: "La caja entera, para los que no se fían del azar o se fían demasiado.",
    description:
      "24 sobres precintados con su promo de caja: «La Carta Mojada», una cartógrafa que dibuja con agua. Estadísticamente salen dos foil por caja. Estadísticamente.",
    tags: ["novedad", "para-regalar"],
    variants: [["Caja precintada", 96, 108]],
    supplier: GRIFO,
  },
  {
    name: "Sobre «Bestias de la Alacena»",
    category: "sobres",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Ocho criaturas que viven detrás de los botes de garbanzos.",
    description:
      "La expansión de cocina del Bestiario: gorgojos con armadura, una polilla que solo come pan de molde y el temido Mimo de Despensa. 8 cartas por sobre.",
    tags: [],
    variants: [["Sobre suelto", 3.95]],
    supplier: GRIFO,
  },
  {
    name: "Caja de 36 sobres «Bestias de la Alacena»",
    category: "cajas-de-sobres",
    universe: "bestiario-de-bolsillo",
    rarity: "rare",
    summary: "36 sobres. Suficiente para montar un mazo y para que te sobren gorgojos.",
    description:
      "La caja completa de la expansión, con separadores de cartón dentro. Si abres las 36 en una tarde, no te juzgamos; solo ventila la habitación.",
    tags: ["para-regalar"],
    variants: [["Caja precintada", 129]],
    stock: "low",
    supplier: GRIFO,
  },
  {
    name: "Mazo preconstruido «El Cartógrafo Errante»",
    category: "mazos-preconstruidos",
    universe: "cronicas-de-vellum",
    rarity: "common",
    summary: "60 cartas listas para jugar y un folleto que no te hace sentir tonto.",
    description:
      "El mazo con el que recomendamos empezar en Vellum: explora, dibuja territorio y gana por tener el mapa más grande. Incluye guía rápida y tapete de papel.",
    tags: ["para-novatos"],
    variants: [["Mazo", 24.9]],
    supplier: GRIFO,
  },
  {
    name: "Mazo preconstruido «Enjambre de Polillas»",
    category: "mazos-preconstruidos",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Muchas polillas pequeñas. Muchísimas. Demasiadas, dirá tu rival.",
    description:
      "Estrategia de enjambre para el Bestiario: criaturas baratas que se multiplican cada turno. Fácil de aprender, muy pesado de tener enfrente.",
    tags: ["para-novatos", "dos-jugadores"],
    variants: [["Mazo", 22.5]],
    supplier: GRIFO,
  },
  {
    name: "Mazo preconstruido «Faro Siete: Señal de Socorro»",
    category: "mazos-preconstruidos",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "Defiende tu faro, rescata naves y aguanta hasta que se levante la niebla.",
    description:
      "El mazo defensivo del juego de cartas de Los Nueve Faros. Ganas sobreviviendo, que también es ganar. Incluye contador de niebla de cartón.",
    tags: ["dos-jugadores"],
    variants: [["Mazo", 26]],
    stock: "out",
    supplier: GRIFO,
  },
  {
    name: "Archivista de la Última Página",
    category: "cartas-sueltas",
    universe: "cronicas-de-vellum",
    rarity: "epic",
    summary: "La carta foil más buscada de Vellum. Sí, esa.",
    description:
      "Ilustración a sangre completa y acabado foil en capas. Cuando entra en juego, el mapa entero se archiva y se reescribe. Las tenemos revisadas una a una con lupa.",
    tags: ["edicion-limitada"],
    variants: [
      ["Foil · casi nueva", 45],
      ["Foil · jugada", 32],
    ],
    stock: "low",
    supplier: GRIFO,
  },
  {
    name: "Mimo de Despensa",
    category: "cartas-sueltas",
    universe: "bestiario-de-bolsillo",
    rarity: "rare",
    summary: "Parece un bote de lentejas. No lo es.",
    description:
      "La criatura sorpresa de «Bestias de la Alacena»: se juega boca abajo y muerde cuando menos te lo esperas. Imprescindible en mazos de trampa.",
    tags: [],
    variants: [
      ["Normal", 6.5],
      ["Foil", 18],
    ],
    supplier: GRIFO,
  },
  {
    name: "Farera Ilsa Montenegro",
    category: "cartas-sueltas",
    universe: "los-nueve-faros",
    rarity: "epic",
    summary: "La guardiana del Faro Tres, en foil de borde completo.",
    description:
      "La carta promocional del primer torneo de Los Nueve Faros. Ilsa no ha perdido una nave en veinte años y tu carpeta tampoco debería perderla a ella.",
    tags: ["edicion-limitada"],
    variants: [["Foil de borde completo", 79]],
    stock: "low",
    supplier: GRIFO,
  },
  {
    name: "Sobre «Interferencias»",
    category: "sobres",
    universe: "neon-cantabrico",
    rarity: "common",
    summary: "El primer juego de cartas de Neón Cantábrico. Todavía en la imprenta.",
    description:
      "Hackea, interfiere y escapa antes de que suba la marea. 12 cartas por sobre con una «glitch» garantizada. Resérvalo y te avisamos cuando llegue.",
    tags: ["preventa", "novedad"],
    variants: [["Sobre suelto", 4.2]],
    stock: "pre",
    supplier: GRIFO,
  },
  {
    name: "Caja de 24 sobres «Interferencias»",
    category: "cajas-de-sobres",
    universe: "neon-cantabrico",
    rarity: "rare",
    summary: "La caja de lanzamiento, con carta promocional exclusiva de preventa.",
    description:
      "Quien reserve la caja se lleva «Señal Muerta», una carta que solo existirá en esta tirada. Después ya no la imprimen más; eso dicen.",
    tags: ["preventa", "edicion-limitada"],
    variants: [["Caja precintada", 99]],
    stock: "pre",
    supplier: GRIFO,
  },

  // ── figuras ───────────────────────────────────────────────
  {
    name: "Ōmori-03 «Tetera», escala 1/7",
    category: "figuras-escala",
    universe: "mecha-kobo-omori",
    rarity: "epic",
    summary: "El robot más querido del taller, con su abolladura del capítulo 12.",
    description:
      "34 cm de resina pintada a mano, con la llave inglesa intercambiable y la tetera humeante en el hombro (el humo es de acetato). La edición taller trae piezas de recambio y una caja que imita una caja de herramientas.",
    tags: ["edicion-limitada", "pintado-a-mano"],
    variants: [
      ["Estándar", 189],
      ["Edición taller", 229],
    ],
    stock: "low",
    supplier: PIZARRA,
  },
  {
    name: "Nigromante con delantal",
    category: "figuras-chibi",
    universe: "la-cocina-del-nigromante",
    rarity: "common",
    summary: "9 cm de jubilado feliz con su cucharón.",
    description:
      "La figura cabezona del protagonista de La Cocina del Nigromante. El cucharón se puede cambiar por una calavera, para los días en que echa de menos lo de antes.",
    tags: ["para-regalar"],
    variants: [["Figura", 19.9]],
    supplier: PIZARRA,
  },
  {
    name: "Polilla Bibliotecaria",
    category: "figuras-chibi",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Lleva gafas, un libro y cero intención de devolverlo.",
    description:
      "Figura chibi de 8 cm con alas de acetato translúcido. Brilla un poco en la oscuridad, como su carta.",
    tags: [],
    variants: [["Figura", 17.5]],
    supplier: PIZARRA,
  },
  {
    name: "Farera Ilsa en la torre, escala 1/8",
    category: "figuras-escala",
    universe: "los-nueve-faros",
    rarity: "rare",
    summary: "Ilsa de guardia en lo alto del Faro Tres, con la lámpara encendida de verdad.",
    description:
      "La base es la propia torre y la lámpara lleva un LED que funciona con dos pilas de botón. Ahora mismo viene del almacén; reserva y te la guardamos.",
    tags: ["pintado-a-mano"],
    variants: [["Figura", 129]],
    stock: "out",
    supplier: PIZARRA,
  },
  {
    name: "Grúa de taller Ōmori (maqueta)",
    category: "maquetas",
    universe: "mecha-kobo-omori",
    rarity: "rare",
    summary: "180 piezas, sin pegamento y con instrucciones que sí se entienden.",
    description:
      "La grúa que levanta a Tetera en el opening. Las piezas encajan a presión. El set con pinturas trae seis botes y un pincel que no se deshace al primer uso.",
    tags: ["para-novatos"],
    variants: [
      ["Sin pintar", 54],
      ["Con set de pinturas", 69],
    ],
    supplier: MESA,
  },
  {
    name: "Lancha de niebla clase Gaviota (maqueta)",
    category: "maquetas",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "La nave de rescate de los fareros, en 1/144.",
    description:
      "120 piezas y calcomanías de las nueve torres para que elijas a qué faro pertenece la tuya. La niebla no viene incluida.",
    tags: [],
    variants: [["Maqueta", 42]],
    supplier: MESA,
  },
  {
    name: "Gata hacker de Cimadevilla",
    category: "figuras-chibi",
    universe: "neon-cantabrico",
    rarity: "common",
    summary: "Gafas de realidad aumentada, chubasquero y mala actitud.",
    description:
      "La mascota no oficial de Neón Cantábrico, en versión cabezona de 10 cm. El chubasquero es de vinilo de verdad y aguanta el orvallo de la estantería.",
    tags: ["novedad"],
    variants: [["Figura", 21]],
    supplier: PIZARRA,
  },
  {
    name: "El Cartógrafo con su mapa a medias, escala 1/7",
    category: "figuras-escala",
    universe: "cronicas-de-vellum",
    rarity: "epic",
    summary: "El mapa de la base está sin terminar a propósito: lo acabas tú.",
    description:
      "Figura de 30 cm con un mapa de pergamino real enrollado en la base y una pluma de metal. Sale a la venta en unas semanas; con la reserva te la apartamos de la primera tirada.",
    tags: ["preventa", "edicion-limitada", "pintado-a-mano"],
    variants: [["Figura", 159]],
    stock: "pre",
    supplier: PIZARRA,
  },
  {
    name: "Bestiario sorpresa (minifiguras)",
    category: "figuras-chibi",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Seis criaturas, una caja ciega y la ilusión de que no te salga repetida.",
    description:
      "Minifiguras de 4 cm. Hay una séptima secreta que no aparece en la caja. Si no quieres jugártela, el set completo trae las seis (la secreta no, eso sería trampa).",
    tags: ["para-regalar"],
    variants: [
      ["Caja ciega", 8.9],
      ["Set completo (6)", 49],
    ],
    supplier: PIZARRA,
  },

  // ── merchandising anime ───────────────────────────────────
  {
    name: "Camiseta «Reparamos lo que rompiste»",
    category: "ropa",
    universe: "mecha-kobo-omori",
    rarity: "common",
    summary: "El lema del taller Ōmori, en algodón orgánico color grasa de motor.",
    description:
      "Serigrafía a dos tintas sobre camiseta gris oscuro. Corte recto; si dudas entre dos tallas, coge la grande, que en el taller se suda.",
    tags: ["hecho-cerca"],
    variants: [
      ["Talla S", 22],
      ["Talla M", 22],
      ["Talla L", 22],
      ["Talla XL", 22],
    ],
    supplier: LUNAS,
  },
  {
    name: "Sudadera «Orvallo Neón»",
    category: "ropa",
    universe: "neon-cantabrico",
    rarity: "rare",
    summary: "Capucha generosa y un logotipo reflectante que se ve de noche.",
    description:
      "Sudadera de felpa gruesa con el logotipo de Neón Cantábrico en tinta reflectante. Pensada para el clima del norte, que es decir para todo el año.",
    tags: ["hecho-cerca"],
    variants: [
      ["Talla S", 44],
      ["Talla M", 44],
      ["Talla L", 44],
      ["Talla XL", 44],
    ],
    supplier: LUNAS,
  },
  {
    name: "Lámina «Croquetas al amanecer»",
    category: "posters-y-laminas",
    universe: "la-cocina-del-nigromante",
    rarity: "common",
    summary: "El nigromante, una sartén y siete esqueletos esperando turno.",
    description:
      "Impresión giclée en papel de algodón de 300 g. Viene enrollada en tubo de cartón, sin dobleces ni sustos.",
    tags: ["para-regalar"],
    variants: [
      ["A3", 15],
      ["A2", 24],
    ],
    supplier: LUNAS,
  },
  {
    name: "Póster «Plano del Faro Tres»",
    category: "posters-y-laminas",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "El plano técnico de la torre de Ilsa, con anotaciones a lápiz.",
    description:
      "Póster de 50×70 cm impreso en azul de plano. Las notas al margen son del propio guion de la serie; alguna tiene faltas de ortografía y las hemos dejado.",
    tags: [],
    variants: [["50×70 cm", 12]],
    supplier: LUNAS,
  },
  {
    name: "Taza «Llamada de socorro (es café)»",
    category: "hogar",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "350 ml de café para guardias largas.",
    description:
      "Taza de cerámica con el código de socorro de los fareros alrededor. Apta para lavavajillas; la dignidad de quien la usa a las 6 de la mañana, no tanto.",
    tags: ["para-regalar"],
    variants: [["Taza", 13.5]],
    supplier: LUNAS,
  },
  {
    name: "Termo «Aceite de robot»",
    category: "hogar",
    universe: "mecha-kobo-omori",
    rarity: "common",
    summary: "Mantiene el café caliente 8 horas. El aceite, no lo hemos probado.",
    description:
      "Termo de acero de 450 ml con la etiqueta de la lata de aceite que usa la abuela Ōmori. Cierre de rosca que no gotea en la mochila.",
    tags: [],
    variants: [["Termo", 18]],
    stock: "out",
    supplier: LUNAS,
  },
  {
    name: "Delantal «Nigromante de guardia»",
    category: "hogar",
    universe: "la-cocina-del-nigromante",
    rarity: "common",
    summary: "Para cocinar, para pintar miniaturas o para ambas cosas a la vez.",
    description:
      "Delantal de loneta con bolsillo para el cucharón (o para los pinceles). Bordado, no estampado, porque el nigromante tiene sus estándares.",
    tags: ["hecho-cerca"],
    variants: [["Talla única", 19]],
    supplier: LUNAS,
  },
  {
    name: "Bolsa de tela «Bolsillo del Bestiario»",
    category: "hogar",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Cabe un mazo, un tapete y la compra de la semana.",
    description:
      "Tote bag de algodón con un bolsillo interior del tamaño exacto de una caja de mazo. Casualidad, seguro.",
    tags: ["rebajado"],
    variants: [["Bolsa", 9, 11]],
    supplier: LUNAS,
  },

  // ── videojuegos ───────────────────────────────────────────
  {
    name: "Neón Cantábrico · Edición coleccionista",
    category: "ediciones-coleccionista",
    universe: "neon-cantabrico",
    rarity: "rare",
    summary: "El juego en físico, libro de arte, mapa de tela y un chubasquero en miniatura.",
    description:
      "Caja grande con el juego, un artbook de 96 páginas, el mapa de la ciudad impreso en tela y la banda sonora en código de descarga. La edición estándar trae solo el juego en caja, que tampoco está mal.",
    tags: ["edicion-limitada"],
    variants: [
      ["Edición coleccionista", 89],
      ["Edición estándar física", 49],
    ],
    supplier: MESA,
  },
  {
    name: "Los Nueve Faros: Bitácora · Edición coleccionista",
    category: "ediciones-coleccionista",
    universe: "los-nueve-faros",
    rarity: "epic",
    summary: "El videojuego de Los Nueve Faros, con una lámpara de faro que se enciende.",
    description:
      "Incluye el juego, una réplica de 20 cm de la lámpara del Faro Tres, el diario de guardia de Ilsa y nueve postales. Sale dentro de poco; esta tirada no se repetirá.",
    tags: ["preventa", "edicion-limitada"],
    variants: [["Edición coleccionista", 99]],
    stock: "pre",
    supplier: MESA,
  },
  {
    name: "La Cocina del Nigromante · Edición banquete",
    category: "ediciones-coleccionista",
    universe: "la-cocina-del-nigromante",
    rarity: "rare",
    summary: "El juego de cocina más tranquilo que vas a tener, con recetario incluido.",
    description:
      "Juego en caja, recetario ilustrado con 20 recetas reales (las croquetas funcionan, las hemos probado) y un salvamanteles de corcho con forma de calavera.",
    tags: ["para-regalar"],
    variants: [["Edición banquete", 69]],
    supplier: MESA,
  },
  {
    name: "Banda sonora de Neón Cantábrico (vinilo doble)",
    category: "bandas-sonoras",
    universe: "neon-cantabrico",
    rarity: "common",
    summary: "Sintetizadores, gaitas procesadas y lluvia de fondo. Suena mejor de lo que parece.",
    description:
      "Dos vinilos de 180 g con portada desplegable. La versión de color «niebla» es gris translúcido y, sinceramente, la más bonita.",
    tags: [],
    variants: [
      ["Vinilo negro", 34],
      ["Vinilo color niebla", 39],
    ],
    supplier: MESA,
  },
  {
    name: "Mecha Kōbō: Ruidos de taller (vinilo)",
    category: "bandas-sonoras",
    universe: "mecha-kobo-omori",
    rarity: "common",
    summary: "La banda sonora del anime. La cara B es entera de herramientas. En serio.",
    description:
      "Un vinilo de 12\" con los temas de la primera temporada. La cara B son 18 minutos de sonidos del taller grabados para la serie; hay gente que estudia con ellos.",
    tags: [],
    variants: [["Vinilo", 29]],
    stock: "low",
    supplier: MESA,
  },
  {
    name: "Canciones para hacer guardia (casete)",
    category: "bandas-sonoras",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "Las canciones que suenan en la radio del faro, en casete. Sí, en casete.",
    description:
      "Edición en cinta con código de descarga, por si ya no tienes dónde ponerla. Doce temas tranquilos para noches largas.",
    tags: ["rebajado"],
    variants: [["Casete", 10, 12]],
    supplier: MESA,
  },

  // ── juegos de mesa ────────────────────────────────────────
  {
    name: "Asedio al Desván",
    category: "estrategia",
    universe: null,
    rarity: "rare",
    summary: "De 2 a 4 personas peleándose por el trastero de la abuela.",
    description:
      "Juego de control de zonas en el que cada habitación del desván da puntos distintos. Partidas de una hora; las discusiones sobre el baúl de la esquina duran más.",
    tags: ["hecho-cerca"],
    variants: [["Juego base", 45]],
    supplier: MESA,
  },
  {
    name: "Faros en la Niebla",
    category: "cooperativos",
    universe: "los-nueve-faros",
    rarity: "common",
    summary: "Todos contra la niebla. Si se apaga un faro, perdéis todos.",
    description:
      "Cooperativo de 1 a 5 jugadores: coordinad las luces de las torres para que las naves lleguen a puerto. Tiene modo solitario para cuando nadie quiere jugar contigo.",
    tags: ["cooperativo", "para-novatos"],
    variants: [["Juego base", 39]],
    supplier: MESA,
  },
  {
    name: "Croquetas Malditas",
    category: "party",
    universe: "la-cocina-del-nigromante",
    rarity: "common",
    summary: "Una de las croquetas está maldita. Nadie sabe cuál. Buena suerte.",
    description:
      "Party de faroles para 3 a 8 personas y 20 minutos. Cabe en un bolsillo y hace que tu familia se mire distinto en Navidad.",
    tags: ["para-regalar", "para-novatos"],
    variants: [["Juego", 19.95]],
    supplier: LUNAS,
  },
  {
    name: "Cartógrafos del Fin del Mapa",
    category: "estrategia",
    universe: "cronicas-de-vellum",
    rarity: "rare",
    summary: "Dibuja el mundo con rotuladores borrables y que no te lo pisen.",
    description:
      "Juego de colocación de losetas y dibujo para 1 a 4 personas. La expansión «Tierras sin tinta» añade un quinto jugador y zonas del mapa que se borran solas.",
    tags: ["para-regalar"],
    variants: [
      ["Juego base", 54],
      ["Base + expansión «Tierras sin tinta»", 72],
    ],
    supplier: MESA,
  },
  {
    name: "Taller Ōmori: Turno de Noche",
    category: "cooperativos",
    universe: "mecha-kobo-omori",
    rarity: "common",
    summary: "Tenéis hasta el amanecer para reparar un robot del tamaño de un edificio.",
    description:
      "Cooperativo en tiempo real con reloj de arena: cada uno se ocupa de una parte del robot y nadie encuentra la llave del 14. De 2 a 4 jugadores.",
    tags: ["cooperativo"],
    variants: [["Juego base", 35]],
    stock: "out",
    supplier: MESA,
  },
  {
    name: "¿Quién se ha comido la carta?",
    category: "party",
    universe: null,
    rarity: "common",
    summary: "Juego de deducción rápido para gente que acusa sin pruebas.",
    description:
      "De 4 a 10 jugadores, partidas de 10 minutos. Alguien se ha comido la carta del centro de la mesa y hay que averiguar quién antes de que se coma otra.",
    tags: ["para-novatos"],
    variants: [["Juego", 14]],
    supplier: LUNAS,
  },
  {
    name: "Duelo de Polillas",
    category: "estrategia",
    universe: "bestiario-de-bolsillo",
    rarity: "common",
    summary: "Dos jugadores, una lámpara y muchas polillas con prisa.",
    description:
      "Juego de cartas para dos en el que gana quien acerque más polillas a la lámpara sin quemarlas. Quince minutos por partida, diez de ellas pensando.",
    tags: ["dos-jugadores"],
    variants: [["Juego", 16]],
    supplier: GRIFO,
  },

  // ── accesorios ────────────────────────────────────────────
  {
    name: "Fundas «Papel de estraza» (100 uds.)",
    category: "fundas",
    universe: null,
    rarity: "common",
    summary: "Fundas mates de color kraft. Se barajan bien y no brillan con el flexo.",
    description:
      "100 fundas con reverso mate color papel de estraza y frontal transparente sin reflejos. Elige tamaño estándar o pequeño según tu juego.",
    tags: [],
    variants: [
      ["Estándar (66×91 mm)", 8.5],
      ["Pequeñas (62×89 mm)", 8.5],
    ],
    supplier: GRIFO,
  },
  {
    name: "Fundas holográficas «Aurora de taller» (60 uds.)",
    category: "fundas",
    universe: null,
    rarity: "rare",
    summary: "Para las cartas que se merecen brillar. Las demás, a la estraza.",
    description:
      "Reverso holográfico que cambia de verde a violeta según la luz. Las vendemos en paquetes de 60, que es lo que suele tener un mazo con algo de vergüenza.",
    tags: ["edicion-limitada"],
    variants: [["Paquete de 60", 12]],
    supplier: GRIFO,
  },
  {
    name: "Set de dados «Cera de vela»",
    category: "dados",
    universe: null,
    rarity: "common",
    summary: "Siete dados de resina que parecen gotas de cera. No se derriten, tranquilo.",
    description:
      "Set completo (d4, d6, d8, dos d10, d12 y d20) con números pintados a mano. Cada set es un poco distinto porque la resina hace lo que quiere.",
    tags: ["pintado-a-mano", "hecho-cerca"],
    variants: [
      ["Ámbar", 14.9],
      ["Tinta", 14.9],
      ["Hueso", 14.9],
    ],
    supplier: GRIFO,
  },
  {
    name: "Dado de 20 caras «El Juez»",
    category: "dados",
    universe: null,
    rarity: "rare",
    summary: "Un d20 de 5 cm con peso de metal. Cuando cae, se oye.",
    description:
      "Dado de zinc con acabado de latón envejecido. Lo llamamos «El Juez» porque nadie discute lo que dice. Viene en caja de madera.",
    tags: ["para-regalar"],
    variants: [["Dado", 24]],
    stock: "low",
    supplier: GRIFO,
  },
  {
    name: "Tapete «Mesa del Cartógrafo»",
    category: "tapetes",
    universe: "cronicas-de-vellum",
    rarity: "common",
    summary: "60×35 cm de mapa sin terminar sobre caucho antideslizante.",
    description:
      "Tapete con base de caucho de 2 mm y bordes cosidos. El mapa tiene zonas en blanco para que tu mazo haga el resto.",
    tags: [],
    variants: [["60×35 cm", 29]],
    supplier: GRIFO,
  },
  {
    name: "Tapete «Muelle de Cimadevilla»",
    category: "tapetes",
    universe: "neon-cantabrico",
    rarity: "common",
    summary: "El puerto de Neón Cantábrico de noche, con los charcos reflejando los neones.",
    description:
      "Mismo formato que el resto de tapetes (60×35 cm, bordes cosidos). La ilustración es de la portada del juego, ampliada y sin texto encima.",
    tags: ["novedad"],
    variants: [["60×35 cm", 29]],
    supplier: GRIFO,
  },
  {
    name: "Carpeta «Herbario» de 9 bolsillos",
    category: "cajas-y-carpetas",
    universe: null,
    rarity: "common",
    summary: "360 cartas ordenadas como plantas prensadas.",
    description:
      "Carpeta con tapa de tela verde y 20 hojas de 9 bolsillos con carga lateral, para que no se caigan las cartas al darle la vuelta.",
    tags: ["para-regalar"],
    variants: [["Carpeta", 22]],
    supplier: GRIFO,
  },
  {
    name: "Caja de mazo de madera «Arca pequeña»",
    category: "cajas-y-carpetas",
    universe: null,
    rarity: "rare",
    summary: "Caja de nogal con cierre magnético. Cabe un mazo enfundado y los dados.",
    description:
      "La hace un carpintero que también juega, así que el hueco de los dados está donde tiene que estar. Cada caja tiene sus vetas y sus pequeñas manías.",
    tags: ["hecho-cerca", "para-regalar"],
    variants: [["Nogal", 38]],
    stock: "out",
    supplier: GRIFO,
  },
];

export const reviews: { product: string; author: string; rating: number; title: string; body: string }[] = [
  {
    product: "Mazo preconstruido «El Cartógrafo Errante»",
    author: "Lucía M.",
    rating: 5,
    title: "Perfecto para empezar",
    body: "Lo compré para jugar con mi hermano y en media hora ya sabíamos jugar. El folleto se entiende de verdad.",
  },
  {
    product: "Mazo preconstruido «El Cartógrafo Errante»",
    author: "Dani",
    rating: 4,
    title: "Bien, pero se queda corto",
    body: "Para empezar está genial. Al mes ya quieres cambiarle la mitad de las cartas, pero eso es bueno, supongo.",
  },
  {
    product: "Croquetas Malditas",
    author: "Ana P.",
    rating: 5,
    title: "Mi abuela hizo trampas",
    body: "Lo sacamos en Nochebuena y mi abuela ganó tres veces seguidas mintiendo con una cara de póker que no le conocíamos.",
  },
  {
    product: "Ōmori-03 «Tetera», escala 1/7",
    author: "Kenji R.",
    rating: 5,
    title: "La abolladura está",
    body: "Vienen hasta los arañazos del capítulo 12. La pintura es muy buena para el precio que tiene.",
  },
  {
    product: "Set de dados «Cera de vela»",
    author: "Marta",
    rating: 4,
    title: "Preciosos, el d4 cuesta leerlo",
    body: "El color ámbar es una pasada. El único pero es que los números del d4 son un poco pequeños.",
  },
  {
    product: "Faros en la Niebla",
    author: "Sergio",
    rating: 5,
    title: "Cooperativo de verdad",
    body: "No hay un jugador que lo decida todo, que es lo que me pasaba con otros cooperativos. El modo solitario también funciona.",
  },
  {
    product: "Taza «Llamada de socorro (es café)»",
    author: "Irene",
    rating: 3,
    title: "Bonita, algo pequeña",
    body: "El diseño me encanta, pero para mi ritmo de café se queda corta. Me compraré la segunda.",
  },
];
