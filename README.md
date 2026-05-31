# Multi-Vendor Digital Products E-commerce

> **Stack:** React 18 + Express 4 + MySQL 8 + Redis + Docker
> **Roles:** Admin, Vendor, Customer (JWT middleware)
> **Pagos intercambiables:** Manual (offline), Stripe, MercadoPago

Plataforma multi-vendedor para productos digitales (PDFs, videos, cursos, software, licencias, ebooks, templates, audios). Panel admin y vendor custom en React.

---

## Inicio Rápido

```bash
# 1. Clonar e instalar dependencias
cd backend && npm install
cd ../frontend && npm install

# 2. Iniciar servicios (MySQL + Redis + Mailpit)
docker compose up -d mysql redis mailpit

# 3. Configurar BD y seed
cd ../backend
cp .env.example .env
npx prisma db push
npx prisma db seed

# 4. Iniciar backend (http://localhost:4000)
npm run dev

# 5. En otra terminal, iniciar frontend (http://localhost:5173)
cd ../frontend
npm run dev
```

---

## Cuentas Demo

| Rol | Email | Password |
|-----|-------|----------|
| Admin | admin@ecommerce.com | admin123 |
| Vendor | vendor@ecommerce.com | vendor123 |
| Customer | customer@ecommerce.com | customer123 |

---

## Arquitectura

```
e-commerce/
├── backend/                     # Express API (más abajo)
│   ├── prisma/schema.prisma     # 15 modelos + 4 enums
│   └── src/
│       ├── config/              # Variables de entorno
│       ├── controllers/         # 15 controladores
│       ├── middleware/          # Auth, error handler, upload
│       ├── routes/              # 15 archivos de rutas
│       ├── services/            # Lógica de negocio
│       │   ├── payments/        # Strategy pattern (3 drivers)
│       │   └── storage/         # Strategy pattern (2 drivers)
│       └── validators/          # Zod schemas
├── frontend/                    # React SPA (más abajo)
│   └── src/
│       ├── components/layout/   # Navbar, Footer, Breadcrumbs
│       ├── components/ui/       # Skeleton, ErrorBoundary, modales
│       ├── pages/               # 20 páginas en 7 secciones
│       ├── services/api.js      # Axios client
│       ├── store/               # Zustand (auth + cart)
│       └── utils/               # Helpers + validators
├── docs/                        # Guías de aprendizaje
│   ├── REACT-GUIDE.md           # Cómo funciona el frontend
│   └── EXPRESS-GUIDE.md         # Cómo funciona el backend
└── docker-compose.yml           # MySQL + Redis + Mailpit
```

---

## Routes principales

| Método | Endpoint | Acceso | Descripción |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Público | Registro de usuario |
| POST | `/api/auth/login` | Público | Inicio de sesión |
| GET | `/api/products` | Público | Catálogo (filtros, paginación) |
| GET | `/api/products/featured` | Público | Productos destacados |
| GET | `/api/cart` | Guest/Logged | Ver carrito |
| POST | `/api/orders/checkout` | Auth | Procesar compra |
| GET | `/api/orders/my-orders` | Auth | Mis compras |
| GET | `/api/admin/dashboard` | Admin | Stats del dashboard |
| PUT | `/api/admin/vendors/:id/approve` | Admin | Aprobar vendedor |

→ **Lista completa de endpoints** en `docs/EXPRESS-GUIDE.md` (sección de rutas).

---

## Funcionalidades clave

### Carrito con fusión (guest → logged)
El carrito funciona sin login usando un `sessionId`. Al registrarse, los items del guest se fusionan con los del usuario automáticamente (si hay duplicados, se suman cantidades).

### Pagos intercambiables (Strategy Pattern)
El sistema usa una interfaz `PaymentGateway` con drivers intercambiables:
- **ManualDriver** (default): offline, admin marca como pagado
- **StripeDriver**: pago con tarjeta
- **MercadoPagoDriver**: pago para Latinoamérica

El driver activo se configura desde el panel admin y se guarda en BD.

### Descargas seguras
Al completar una compra, se generan links únicos (UUID) que expiran a los 365 días y tienen un límite de descargas configurable por producto. Los links se pueden regenerar desde la biblioteca del usuario.

### Sistema de reembolsos
El cliente puede solicitar reembolso en los primeros 30 días. El admin lo aprueba o rechaza desde el panel. Al aprobar, se desactivan los links de descarga y se decrementan las ventas.

### Roles y permisos
- **Customer**: compra y descarga productos
- **Vendor**: gestiona productos, ve ventas y comisiones, recibe pagos
- **Admin**: dashboard global, aprueba vendors, gestiona categorías y órdenes

### Comisiones
Cada vendor tiene un `commission_rate` (0-100%) configurable por admin. Las comisiones se calculan automáticamente en cada compra.

---

## Tecnologías

| Frontend | Backend | Infraestructura |
|----------|---------|----------------|
| React 18 + Vite | Express 4 + Node 20 | Docker Compose |
| React Router 6 | Prisma ORM | MySQL 8 |
| Zustand | JWT + bcryptjs | Redis (caché + colas) |
| Tailwind CSS | Zod validators | Mailpit (emails dev) |
| Axios | Multer (uploads) | Bull (colas async) |
| lucide-react | Winston (logging) | Nodemailer |
| Recharts | Nodemailer | |

---

## Variables de entorno

```env
# Backend (.env)
DATABASE_URL=mysql://root:root@localhost:3307/ecommerce
JWT_SECRET=mi-secreto-super-seguro
JWT_EXPIRES_IN=7d
REDIS_URL=redis://localhost:6379
MAIL_HOST=localhost
MAIL_PORT=1025
UPLOAD_DRIVER=local
PAYMENT_DRIVER=manual
```

→ Ver `.env.example` para la configuración completa.

---
## Contribuciones
¡Bienvenidas! Para contribuir, por favor sigue estos pasos:
1. Fork este repositorio
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Haz commit de tus cambios (`git commit -m "Agrega nueva funcionalidad"`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request describiendo tu contribución.
