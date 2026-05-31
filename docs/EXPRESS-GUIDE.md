# Express Guide — Cómo Funciona el Backend

Esta guía explica cómo está construido el backend del e-commerce con Express + Prisma + MySQL. Está pensada para alguien que está aprendiendo Express y quiere entender un proyecto real.

---

## Índice

1. [Estructura del proyecto](#1-estructura-del-proyecto)
2. [Entry point: index.js](#2-entry-point-indexjs)
3. [Configuración con variables de entorno](#3-configuración-con-variables-de-entorno)
4. [Rutas (routes)](#4-rutas-routes)
5. [Controladores (controllers)](#5-controladores-controllers)
6. [Modelo de datos con Prisma](#6-modelo-de-datos-con-prisma)
7. [Servicios (services)](#7-servicios-services)
8. [Middleware](#8-middleware)
9. [Validación con Zod](#9-validación-con-zod)
10. [Autenticación JWT](#10-autenticación-jwt)
11. [Sistema de pagos intercambiable](#11-sistema-de-pagos-intercambiable)
12. [Sistema de almacenamiento intercambiable](#12-sistema-de-almacenamiento-intercambiable)
13. [Carrito: guest + logged + fusión](#13-carrito-guest--logged--fusión)
14. [Subida de archivos con Multer](#14-subida-de-archivos-con-multer)
15. [Emails asíncronos con Bull + Redis](#15-emails-asíncronos-con-bull--redis)
16. [Manejo de errores centralizado](#16-manejo-de-errores-centralizado)
17. [Logging con Winston](#17-logging-con-winston)
18. [Caché con Redis](#18-caché-con-redis)
19. [Diagrama de flujo de una petición](#19-diagrama-de-flujo-de-una-petición)

---

## 1. Estructura del proyecto

```
backend/
├── prisma/
│   ├── schema.prisma           # MODELO DE DATOS (tablas, relaciones, enums)
│   ├── seed.js                 # Datos de prueba
│   └── migrations/             # Historial de cambios en la BD
├── src/
│   ├── index.js                # ENTRY POINT: configura Express
│   ├── config/
│   │   └── index.js            # Variables de entorno centralizadas
│   ├── controllers/            # Lógica de cada endpoint
│   ├── middleware/              # Funciones que se ejecutan ANTES del controller
│   ├── routes/                 # Definición de rutas
│   ├── services/               # Lógica de negocio (no HTTP)
│   │   ├── payments/           # Drivers de pago (Strategy Pattern)
│   │   └── storage/            # Drivers de almacenamiento (Strategy Pattern)
│   ├── validators/             # Schemas Zod para validar datos de entrada
│   └── utils/                  # Utilidades (AppError, helpers)
└── uploads/                    # Archivos subidos (en disco local)
```

---

## 2. Entry point: index.js

```js
const express = require('express')
const app = express()

// 1. Middleware global (se ejecuta en TODAS las peticiones)
app.use(helmet())
app.use(cors({ origin: config.frontendUrl, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// 2. Inyectar Prisma en cada request
app.use((req, res, next) => {
  req.prisma = prisma
  req.config = config
  next()
})

// 3. Montar rutas
app.use('/api/auth', require('./routes/auth'))
app.use('/api/products', require('./routes/products'))
app.use('/api/cart', require('./routes/cart'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/admin', require('./routes/admin'))
// ... más rutas

// 4. Health check
app.get('/api/health', async (req, res) => {
  try {
    await req.prisma.$queryRaw`SELECT 1`
    res.json({ status: 'ok', database: 'connected' })
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

// 5. Error handler (SIEMPRE al final)
app.use(errorHandler)

// 6. Iniciar servidor
app.listen(port, () => console.log(`Server on port ${port}`))
```

### Conceptos clave para aprender Express:

**`app.use()`** — Monta middleware. Se ejecuta en orden. Todo lo que pones antes de las rutas afecta a todas las peticiones.

**Middleware chain**: Cada middleware recibe `(req, res, next)`. Puede modificar `req` o `res`, y debe llamar a `next()` para pasar al siguiente. Si no llama a `next()`, la petición se queda colgada.

**Orden importa**: `helmet()` primero (seguridad), luego CORS, luego body parsers (json, urlencoded), luego nuestras rutas, y FINALMENTE el error handler.

---

## 3. Configuración con variables de entorno

### config/index.js

```js
const config = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 4000,

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-jwt-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    prefix: process.env.REDIS_PREFIX || 'ecommerce:',
  },

  mail: {
    host: process.env.MAIL_HOST || 'localhost',
    port: parseInt(process.env.MAIL_PORT) || 1025,
    // Mailpit usa localhost:1025 sin auth
  },

  upload: {
    driver: process.env.UPLOAD_DRIVER || 'local',
    maxFileSize: 500 * 1024 * 1024, // 500 MB
  },

  payment: {
    defaultDriver: process.env.PAYMENT_DRIVER || 'manual',
  },
}
```

**`process.env.X`** — Así se leen variables de entorno en Node.js. El archivo `.env` se carga automáticamente con `dotenv`.

---

## 4. Rutas (routes)

Las rutas son archivos que definen qué controller maneja cada URL y método HTTP:

### routes/products.js

```js
const { Router } = require('express')
const router = Router()

// Públicas
router.get('/', productController.index)
router.get('/featured', productController.featured)
router.get('/type/:type', productController.byType)
router.get('/:id', validateId(), productController.show)

// Protegidas (solo vendor/admin)
router.post('/', authenticate, authorizeVendor, productController.store)
router.put('/:id', authenticate, authorizeVendor, validateId(), productController.update)
router.delete('/:id', authenticate, authorizeVendor, validateId(), productController.remove)

module.exports = router
```

### Conceptos clave:

**`Router()`** — Crea un mini-enrutador que luego se monta en index.js con `app.use('/api/products', router)`.

**Middleware en ruta**: cada ruta puede tener middleware específico. Por ejemplo:
- `authenticate` — verifica el JWT
- `authorizeVendor` — solo ADMIN o VENDOR
- `validateId()` — verifica que el parámetro :id sea numérico
- `upload.single('file')` — procesa subida de archivo

**Orden de rutas**: Express empareja rutas en orden. Pon las rutas específicas ANTES que las rutas con parámetros:
```js
// ✅ BIEN
router.get('/featured', ...)   // específica primero
router.get('/:id', ...)         // genérica después

// ❌ MAL
router.get('/:id', ...)         // "featured" también es un :id
router.get('/featured', ...)    // NUNCA se ejecuta
```

### Todas las rutas del proyecto:

| Archivo | Prefix | Endpoints |
|---------|--------|-----------|
| `routes/auth.js` | `/api/auth` | register, login, me, profile, request-vendor |
| `routes/categories.js` | `/api/categories` | CRUD categorías |
| `routes/productTypes.js` | `/api/product-types` | CRUD tipos de producto |
| `routes/products.js` | `/api/products` | CRUD + upload + featured |
| `routes/cart.js` | `/api/cart` | CRUD carrito + merge |
| `routes/orders.js` | `/api/orders` | checkout, confirm, refund |
| `routes/downloads.js` | `/api/downloads` | descarga de archivos |
| `routes/reviews.js` | `/api/reviews` | reseñas + moderación |
| `routes/coupons.js` | `/api/coupons` | CRUD + validar cupón |
| `routes/payouts.js` | `/api/payouts` | pagos a vendedores |
| `routes/notifications.js` | `/api/notifications` | notificaciones in-app |
| `routes/paymentGateways.js` | `/api/payment-gateways` | config pagos |
| `routes/vendors.js` | `/api/vendors` | store, productos, ventas |
| `routes/admin.js` | `/api/admin` | dashboard, usuarios, órdenes |
| `routes/productFiles.js` | `/api/product-files` | archivos extra |

---

## 5. Controladores (controllers)

Los controladores son funciones que reciben `(req, res, next)` y contienen la lógica de cada endpoint.

### Ejemplo: AuthController.js

```js
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { registerSchema } = require('../validators/auth')

async function register(req, res, next) {
  try {
    // 1. Validar datos de entrada
    const data = registerSchema.parse(req.body)

    // 2. Verificar duplicados
    const exists = await req.prisma.user.findUnique({
      where: { email: data.email }
    })
    if (exists) throw new AppError(409, 'Email already registered')

    // 3. Hash de contraseña
    const hashedPassword = await bcrypt.hash(data.password, 12)

    // 4. Crear usuario en BD
    const user = await req.prisma.user.create({
      data: { ...data, password: hashedPassword }
    })

    // 5. Generar JWT
    const token = jwt.sign(
      { id: user.id, role: user.role },
      req.config.jwt.secret,
      { expiresIn: req.config.jwt.expiresIn }
    )

    // 6. Fusionar carrito guest si existe
    const CartService = require('../services/CartService')
    const cartService = new CartService(req.prisma)
    await cartService.mergeGuestCart(req.sessionId, user.id)

    // 7. Responder
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } })

  } catch (err) {
    next(err) // Pasar al error handler centralizado
  }
}
```

### Patrón que se repite en todos los controllers:

```
try {
  1. Validar entrada (Zod)
  2. Lógica de negocio
  3. Responder con res.json() o res.status().json()
} catch (err) {
  next(err)  ← IMPORTANTE: siempre pasar errores al error handler
}
```

### ¿Por qué `req.prisma`?

En index.js inyectamos Prisma en cada request:

```js
app.use((req, res, next) => {
  req.prisma = prisma  // Así disponible en todos los controllers
  req.config = config
  next()
})
```

Esto evita tener que importar Prisma en cada archivo y hace el código más testeable.

---

## 6. Modelo de datos con Prisma

Prisma es un ORM (Object-Relational Mapping). Te permite trabajar con la base de datos usando JavaScript en lugar de SQL.

### schema.prisma (15 modelos)

```prisma
model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String
  password  String
  role      Role     @default(CUSTOMER)  // ADMIN, VENDOR, CUSTOMER
  storeName String?  @map("store_name")
  storeSlug String?  @unique @map("store_slug")

  // Relaciones
  products  Product[]
  orders    Order[]
  cartItems CartItem[]

  @@map("users")
}

model Product {
  id          Int      @id @default(autoincrement())
  name        String
  price       Decimal  @db.Decimal(10, 2)
  status      ProductStatus @default(DRAFT)  // DRAFT, PUBLISHED, ARCHIVED
  vendorId    Int      @map("vendor_id")
  productTypeId Int    @map("product_type_id")

  // Relaciones
  vendor      User     @relation(fields: [vendorId], references: [id])
  productType ProductType @relation(fields: [productTypeId], references: [id])
  categories  ProductCategory[]

  @@map("products")
}
```

### Conceptos clave de Prisma:

**`@id @default(autoincrement())`** — Clave primaria auto-incremental (como en MySQL).

**`@unique`** — Campo único (índice único en BD).

**`@map("store_name")`** — Prisma usa camelCase por convención, pero la BD usa snake_case. `@map` conecta ambos.

**`@@map("users")`** — Nombre de la tabla en BD.

**Relaciones**: `vendor User @relation(...)` — Así se define que un producto pertenece a un usuario (vendedor).

### Operaciones típicas con Prisma:

```js
// Crear
await prisma.user.create({ data: { name, email, password } })

// Leer (findUnique requiere campo @unique)
await prisma.user.findUnique({ where: { email } })
await prisma.product.findMany({
  where: { status: 'PUBLISHED' },
  include: { productType: true, vendor: true },
  orderBy: { createdAt: 'desc' },
  take: 20,
  skip: 0,
})

// Actualizar
await prisma.user.update({
  where: { id: userId },
  data: { name: 'Nuevo nombre' },
})

// Eliminar (borrado físico)
await prisma.category.delete({ where: { id } })
```

### Migraciones

```bash
# Crear migración después de cambiar schema.prisma
npx prisma migrate dev --name descripcion

# Aplicar migraciones en producción
npx prisma migrate deploy

# Alternativa (más rápida, sin historial): sincronizar schema
npx prisma db push
```

---

## 7. Servicios (services)

Los servicios contienen la lógica de negocio pura, sin HTTP. No saben nada de `req`, `res`, o Express. Esto los hace reutilizables y testeables.

### CartService.js

```js
class CartService {
  constructor(prisma) {
    this.prisma = prisma
  }

  async getCart(sessionId, userId) {
    const where = userId ? { userId } : { sessionId }
    const items = await this.prisma.cartItem.findMany({
      where,
      include: { product: true },
    })
    // Calcular total
    const total = items.reduce((sum, item) =>
      sum + Number(item.product.price) * item.quantity, 0
    )
    return { items, count: items.length, total }
  }

  async addItem(sessionId, userId, productId, quantity) {
    // Verificar si el producto ya está en el carrito
    const where = userId
      ? { userId_productId: { userId, productId } }
      : { sessionId_productId: { sessionId, productId } }

    const existing = await this.prisma.cartItem.findUnique({ where })

    if (existing) {
      // Si ya existe, sumar cantidad
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
      })
    }

    // Si no existe, crear nuevo
    return this.prisma.cartItem.create({
      data: { sessionId, userId, productId, quantity },
    })
  }

  async mergeGuestCart(sessionId, userId) {
    const guestItems = await this.prisma.cartItem.findMany({
      where: { sessionId, userId: null },
    })

    for (const item of guestItems) {
      const existing = await this.prisma.cartItem.findUnique({
        where: { userId_productId: { userId, productId: item.productId } },
      })
      if (existing) {
        await this.prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + item.quantity },
        })
        await this.prisma.cartItem.delete({ where: { id: item.id } })
      } else {
        await this.prisma.cartItem.update({
          where: { id: item.id },
          data: { userId, sessionId: null },
        })
      }
    }
  }
}
```

### PurchaseService.js

```js
class PurchaseService {
  async createOrder(userId, cartItems, couponCode) {
    // Calcular subtotal, comisiones por vendor, descuento si hay cupón
    // Crear Order + OrderItems en una transacción
    // Devolver la orden creada
  }

  async completeOrder(orderId, paymentId, method, gateway) {
    // Marcar orden como COMPLETADA
    // Generar DownloadLinks para cada item
    // Incrementar totalSales de cada producto
    // Enviar email de confirmación (asíncrono)
  }

  async requestRefund(orderId, userId, reason) {
    // Validar ventana de 30 días
    // Desactivar download links
    // Marcar refundRequestedAt
  }

  async approveRefund(orderId) {
    // Desactivar links
    // Decrementar totalSales
    // Cambiar status a REFUNDED
    // Enviar email
  }
}
```

### ¿Por qué clases?

Los servicios se instancian con `new CartService(req.prisma)`. Esto permite:
- Inyectar dependencias (Prisma, config)
- Usar el servicio en controllers y tests
- Tener múltiples instancias con diferentes configs

---

## 8. Middleware

Los middleware son funciones que se ejecutan **entre** que llega la petición y se ejecuta el controlador.

### auth.js

```js
const jwt = require('jsonwebtoken')

// Verifica que el usuario tenga un JWT válido
function authenticate(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }

  try {
    const token = header.split(' ')[1]
    const decoded = jwt.verify(token, req.config.jwt.secret)
    req.userId = decoded.id
    req.userRole = decoded.role
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

// Verifica que el role esté en la lista permitida
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({ error: 'Forbidden' })
    }
    next()
  }
}

// No falla si no hay token (para carrito guest)
function optionalAuth(req, res, next) {
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.split(' ')[1], req.config.jwt.secret)
      req.userId = decoded.id
      req.userRole = decoded.role
    } catch {}
  }
  next()
}
```

### errorHandler.js

```js
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500

  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map(e => ({ field: e.path.join('.'), message: e.message })),
    })
  }

  if (err.code === 'P2002') { // Prisma unique constraint
    return res.status(409).json({ error: 'Resource already exists' })
  }

  logger.error(err.message, { statusCode, stack: err.stack })
  res.status(statusCode).json({ error: err.message || 'Internal server error' })
}
```

### upload.js (Multer)

```js
const multer = require('multer')
const os = require('os')

const storage = multer.diskStorage({
  destination: os.tmpdir() + '/ecommerce-uploads',
  filename: (req, file, cb) => {
    cb(null, uuidv4() + path.extname(file.originalname))
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.mp4', '.zip', '.mp3', '.exe', ...]
    const ext = path.extname(file.originalname).toLowerCase()
    if (allowed.includes(ext)) return cb(null, true)
    cb(new Error('File type not allowed'))
  },
})
```

---

## 9. Validación con Zod

Zod valida los datos que llegan del frontend ANTES de usarlos.

### validators/product.js

```js
const { z } = require('zod')

const productSchema = z.object({
  name: z.string().min(2).max(255),
  description: z.string().optional(),
  price: z.coerce.number().positive('Price must be positive'),
  productTypeId: z.coerce.number().int().positive(),
  categoryIds: z.array(z.number().int().positive()).optional(),
  downloadLimit: z.coerce.number().int().min(0).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  featured: z.preprocess(
    (v) => (v === undefined ? undefined : v === 'true' || v === true),
    z.boolean().optional()
  ),
})
```

### Uso en el controller:

```js
const data = productSchema.parse(req.body)
// Si falla, lanza ZodError → el errorHandler lo captura y devuelve 400
```

### ¿Por qué `z.coerce.number()`?

HTML envía todo como strings, incluso los números. `z.coerce.number()` convierte automáticamente `"29.99"` → `29.99`. Sin esto, `z.number()` fallaría porque recibe un string.

### ¿Por qué `z.preprocess()` para booleanos?

Los checkboxes de HTML solo envían el valor si están marcados. `z.preprocess()` permite que `undefined` pase como `undefined` (campo opcional no enviado), mientras que `"true"` o `true` se convierten a booleano.

---

## 10. Autenticación JWT

### Flujo completo:

```
1. POST /api/auth/register
   ├── bcrypt.hash(password, 12) → hash
   └── jwt.sign({ id, role }, secret, { expiresIn: '7d' }) → token

2. Cliente guarda token en localStorage

3. Cada petición incluye:
   Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

4. Backend verifica:
   jwt.verify(token, secret) → { id: 1, role: 'CUSTOMER' }
   req.userId = decoded.id ✓
```

### bcrypt y las rounds (12)

```js
const hash = await bcrypt.hash(password, 12)
```

El número 12 es el "costo" (salt rounds). Más alto = más seguro pero más lento. 12 es el estándar actual. Cada round duplica el tiempo: 10 (~80ms), 12 (~320ms), 14 (~1.2s).

### Estructura del JWT:

```json
{
  "id": 1,
  "role": "CUSTOMER",
  "iat": 1680000000,
  "exp": 1680604800
}
```

- `iat` (issued at): cuándo se emitió
- `exp` (expiration): cuándo expira (7 días después por defecto)

---

## 11. Sistema de pagos intercambiable

Usa el patrón **Strategy**: una interfaz común y múltiples implementaciones.

### La interfaz (PaymentGateway.js):

```js
class PaymentGateway {
  async charge(order) { throw new Error('Not implemented') }
  async refund(order) { throw new Error('Not implemented') }
  async processWebhook(payload, headers) { throw new Error('Not implemented') }
  get name() { throw new Error('Not implemented') }
}
```

### La fábrica (payments/index.js):

```js
const drivers = {
  manual: ManualDriver,
  stripe: StripeDriver,
  mercadopago: MercadoPagoDriver,
}

function getPaymentDriver(driverName, config) {
  const Driver = drivers[driverName]
  if (!Driver) throw new AppError(400, `Unknown driver: ${driverName}`)
  return new Driver(config)
}

async function getActiveDriver(prisma) {
  const gateway = await prisma.paymentGateway.findFirst({
    where: { isActive: true },
    orderBy: { position: 'asc' },
  })
  return getPaymentDriver(gateway.driver, gateway.config)
}
```

### Uso en el controller:

```js
const driver = await getActiveDriver(req.prisma)
const result = await driver.charge(order)
```

### Drivers disponibles:

| Driver | Cómo funciona | ¿Requiere API key? |
|--------|---------------|-------------------|
| **ManualDriver** | Simula pago exitoso, admin marca como pagado | No |
| **StripeDriver** | Crea PaymentIntent, redirige a Stripe | Sí |
| **MercadoPagoDriver** | Crea Preference, redirige a MP | Sí |

---

## 12. Sistema de almacenamiento intercambiable

Mismo patrón que pagos: interfaz + drivers.

### StorageDriver.js:

```js
class StorageDriver {
  async save(file, path) { throw new Error('Not implemented') }
  async delete(path) { throw new Error('Not implemented') }
  getUrl(path) { throw new Error('Not implemented') }
  getLocalPath(path) { throw new Error('Not implemented') }
}
```

### LocalDriver.js:

```js
class LocalDriver extends StorageDriver {
  async save(file, relativePath) {
    const fullPath = path.join(__dirname, '../../uploads', relativePath)
    await fs.mkdir(path.dirname(fullPath), { recursive: true })
    await fs.copyFile(file.path, fullPath)
    await fs.unlink(file.path) // Borrar archivo temporal
    return relativePath
  }
}
```

### S3Driver.js:

```js
class S3Driver extends StorageDriver {
  async save(file, relativePath) {
    const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
    const client = new S3Client({ region: this.config.region })
    await client.send(new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: relativePath,
      Body: fs.createReadStream(file.path),
    }))
    await fs.unlink(file.path)
    return relativePath
  }
}
```

---

## 13. Carrito: guest + logged + fusión

### Dos modos:

| Usuario | Identificador en BD | ¿Qué campo se usa? |
|---------|-------------------|-------------------|
| No logueado (guest) | `sessionId` | Header `x-session-id` |
| Logueado | `userId` | JWT token |

### Esquema en Prisma:

```prisma
model CartItem {
  id        Int
  sessionId String?  // NULL si el usuario está logueado
  userId    Int?     // NULL si es guest
  productId Int
  quantity  Int

  @@unique([userId, productId])    // Un item por producto por usuario
  @@unique([sessionId, productId]) // Un item por producto por sesión guest
}
```

### Fusión al hacer login:

```
1. Usuario guest añade Producto A y Producto B al carrito
2. Usuario decide registrarse
3. Backend ejecuta mergeGuestCart(sessionId, userId):
   ├── ¿El usuario ya tiene Producto A? → suma cantidades
   ├── ¿El usuario ya tiene Producto B? → crea nuevo item
   └── Elimina los items guest
4. Usuario ve su carrito fusionado
```

---

## 14. Subida de archivos con Multer

Multer es middleware de Express que procesa `multipart/form-data` (subida de archivos).

### Configuración:

```js
const storage = multer.diskStorage({
  destination: os.tmpdir() + '/ecommerce-uploads',  // Carpeta temporal
  filename: (req, file, cb) => {
    cb(null, uuidv4() + path.extname(file.originalname))
  },
})
```

### Flujo de subida:

```
1. Frontend envía FormData con el archivo
2. Multer recibe el archivo y lo guarda en /tmp/ecommerce-uploads/
3. El controller lo mueve al destino final (LocalDriver o S3Driver)
   ├── LocalDriver: copia a /backend/uploads/ y borra temporal
   └── S3Driver: sube a S3 y borra temporal
4. Se guarda la ruta en la BD (product.filePath)
```

### ¿Por qué temporal → destino final?

Multer deja el archivo en `/tmp`. Luego el StorageDriver lo mueve a su ubicación definitiva. Esto permite cambiar el driver (local/S3) sin tocar Multer.

---

## 15. Emails asíncronos con Bull + Redis

Los emails no se envían directamente. Se encolan en Redis y un worker los procesa en segundo plano. Esto evita que el usuario espere a que el email se envíe.

### queue.js:

```js
const Bull = require('bull')
const { sendEmail } = require('./email')

const emailQueue = new Bull('email', { redis: { host: 'localhost', port: 6379 } })

emailQueue.process(async (job) => {
  await sendEmail(job.data)
})

async function queueEmail(mailData) {
  await emailQueue.add(mailData, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  })
}
```

### Uso en PurchaseService:

```js
const { queueEmail } = require('./queue')
const { orderConfirmationEmail } = require('./email')

// Después de completar la orden:
await queueEmail(orderConfirmationEmail(user, order, downloadLinks))
// El usuario recibe respuesta inmediata, el email se envía en segundo plano
```

---

## 16. Manejo de errores centralizado

### AppError.js (clase custom):

```js
class AppError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.statusCode = statusCode
  }
}
```

### Uso:

```js
// En cualquier controller o service:
if (!user) throw new AppError(404, 'User not found')
if (email.exists) throw new AppError(409, 'Email already registered')
```

### errorHandler.js captura todo:

```js
function errorHandler(err, req, res, next) {
  // ZodError → 400
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map(e => ({ field: e.path.join('.'), message: e.message })),
    })
  }

  // AppError → statusCode del error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message })
  }

  // Prisma unique constraint → 409
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Resource already exists' })
  }

  // JWT errors → 401
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }

  // Error desconocido → 500
  logger.error(err.message, { statusCode: 500, stack: err.stack })
  res.status(500).json({ error: 'Internal server error' })
}
```

### ¿Por qué es importante?

- **No más try/catch en cada ruta**: solo `throw new AppError(...)`
- **Mensajes consistentes**: todos los errores tienen el mismo formato
- **Logs apropiados**: errores 500 se loggean como error, errores 4xx como warn

---

## 17. Logging con Winston

Winston reemplaza a `console.log`/`console.error`:

```js
const winston = require('winston')

const logger = winston.createLogger({
  level: config.env === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      return `${level}: ${message} ${JSON.stringify(meta)}`
    })
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({ format: winston.format.colorize() }),
  ],
})
```

### Uso:

```js
logger.info('Server running on port 4000')
logger.error('Database connection failed', { error: err.message })
logger.warn('Rate limit exceeded', { ip: req.ip })
```

### Niveles de log:

| Nivel | Cuándo usarlo |
|-------|--------------|
| `error` | Errores 500, fallos de BD, excepciones |
| `warn` | Errores 4xx, rate limiting, advertencias |
| `info` | Inicio de servidor, eventos importantes |
| `debug` | Información de desarrollo (no en producción) |

---

## 18. Caché con Redis

### cache.js:

```js
const Redis = require('ioredis')

class Cache {
  constructor(config) {
    this.client = new Redis(config.redis.url)
    this.prefix = config.redis.prefix
  }

  async get(key) {
    const data = await this.client.get(this.prefix + key)
    return data ? JSON.parse(data) : null
  }

  async set(key, value, ttl = 300) {
    await this.client.set(
      this.prefix + key,
      JSON.stringify(value),
      'EX',
      ttl
    )
  }

  async del(key) {
    await this.client.del(this.prefix + key)
  }

  async delPattern(pattern) {
    const keys = await this.client.keys(this.prefix + pattern)
    if (keys.length) await this.client.del(keys)
  }
}
```

### Uso en ProductController:

```js
async function featured(req, res, next) {
  try {
    // 1. Intentar obtener de caché
    const cached = await cache.get('products:featured')
    if (cached) return res.json(cached)

    // 2. Si no está en caché, consultar BD
    const products = await prisma.product.findMany({
      where: { featured: true, status: 'PUBLISHED' },
      take: 8,
    })

    // 3. Guardar en caché por 10 minutos
    await cache.set('products:featured', products, 600)

    res.json(products)
  } catch (err) {
    next(err)
  }
}
```

### ¿Qué se cachea?

- **Productos destacados** (10 min)
- **Listados de productos** con filtros simples (5 min)
- Los **writes** (crear/editar producto) invalidan la caché automáticamente

---

## 19. Diagrama de flujo de una petición

Así es como viaja una petición a través del backend:

```
CLIENTE (React)
    │
    │  GET /api/products/featured
    │  Headers: Authorization: Bearer <token>
    │           x-session-id: sess_abc123
    ▼
EXPRESS SERVER (index.js)
    │
    ├── 1. helmet() → headers de seguridad
    ├── 2. cors() →permite origen del frontend
    ├── 3. express.json() → parsea body a JSON
    ├── 4. Rate limiter → máximo 100 req/15min
    ├── 5. Session middleware → req.sessionId = "sess_abc123"
    ├── 6. Inject Prisma → req.prisma, req.config
    │
    ├── 7. ¿Coincide con /api/products/featured? → SÍ
    │      ↓
    │      app.use('/api/products', productsRouter)
    │      ↓
    │      router.get('/featured', controller.featured)
    │
    ├── 8. Controller: ProductController.featured()
    │      ├── ¿Está en caché? → SÍ → devuelve caché
    │      ├── NO → consultar BD con Prisma
    │      ├── Guardar en caché
    │      └── res.json(products)
    │
    └── 9. Si hay error → errorHandler()
           ├── ZodError → 400
           ├── AppError(404) → 404
           └── Otro → 500 + logger.error()
```

### Flujo de checkout (el más complejo):

```
1. POST /api/orders/checkout
   ├── authenticate → verificar JWT
   ├── CartController.getCart() → obtener items
   ├── PurchaseService.createOrder():
   │   ├── Calcular subtotal (precio × cantidad)
   │   ├── Calcular comisión por vendor (5% de cada item)
   │   ├── ¿Hay cupón? Aplicar descuento
   │   └── Crear Order + OrderItems (transacción)
   └── Devolver order

2. POST /api/orders/:id/confirm
   ├── authenticate → verificar JWT
   ├── getActiveDriver() → ManualDriver / StripeDriver
   ├── driver.charge(order) → procesar pago
   ├── PurchaseService.completeOrder():
   │   ├── Marcar COMPLETED
   │   ├── Generar DownloadLinks (UUID token, 1 año, 5 descargas)
   │   ├── Incrementar totalSales
   │   ├── Vaciar carrito
   │   └── queueEmail(confirmación)
   └── Devolver order + links

3. Usuario ve sus descargas en /my-account/purchases
```

---

## Resumen de tecnologías usadas

| Tecnología | ¿Para qué? |
|------------|------------|
| **Express 4** | Framework web (rutas, middleware, controllers) |
| **Prisma** | ORM (conectar con MySQL, migraciones) |
| **MySQL 8** | Base de datos relacional |
| **JWT** | Autenticación stateless |
| **bcryptjs** | Hash de contraseñas |
| **Zod** | Validación de datos de entrada |
| **Multer** | Subida de archivos |
| **Bull + Redis** | Cola de trabajos asíncronos (emails) |
| **ioredis** | Cliente Redis (caché) |
| **Winston** | Logging |
| **Nodemailer** | Envío de emails |
| **Docker** | Contenedores (MySQL, Redis, Mailpit) |

---

## Comandos útiles para desarrollo

```bash
# Iniciar backend
cd backend && npm run dev

# Crear migración
npx prisma migrate dev --name descripcion

# Ver BD en el navegador
npx prisma studio

# Regenerar cliente Prisma
npx prisma generate

# Sembrar datos de prueba
npx prisma db seed

# Logs en tiempo real
tail -f logs/combined.log

# Ver cola de emails (Bull Board)
# Abrir http://localhost:4000/admin/queues
```

---

## Para aprender más

1. **Express docs**: https://expressjs.com/
2. **Prisma docs**: https://www.prisma.io/docs
3. **JWT**: https://jwt.io/introduction
4. **Zod**: https://zod.dev/
5. **Bull**: https://github.com/OptimalBits/bull
6. **Winston**: https://github.com/winstonjs/winston
