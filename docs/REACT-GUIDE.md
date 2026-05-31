# React Guide — Cómo Funciona el Frontend

Esta guía explica cómo está construido el frontend del e-commerce para que puedas aprender React viendo un proyecto real. Está organizada por conceptos: ve de arriba a abajo si eres principiante.

---

## Índice

1. [Estructura del proyecto](#1-estructura-del-proyecto)
2. [Entry point: main.jsx](#2-entry-point-mainjsx)
3. [El Router y las rutas (App.jsx)](#3-el-router-y-las-rutas-appjsx)
4. [Layout: Navbar + Footer + Breadcrumbs](#4-layout-navbar--footer--breadcrumbs)
5. [Estado global con Zustand](#5-estado-global-con-zustand)
6. [Peticiones al backend con Axios](#6-peticiones-al-backend-con-axios)
7. [Páginas y componentes](#7-páginas-y-componentes)
8. [Protección de rutas](#8-protección-de-rutas)
9. [Formularios y validación con Zod](#9-formularios-y-validación-con-zod)
10. [Gestión del carrito (guest + logged)](#10-gestión-del-carrito-guest--logged)
11. [Loading states con Skeleton](#11-loading-states-con-skeleton)
12. [Optimistic updates en el carrito](#12-optimistic-updates-en-el-carrito)
13. [Flujo: Guest → Login → Checkout](#13-flujo-guest--login--checkout)

---

## 1. Estructura del proyecto

```
frontend/src/
├── main.jsx                  # Entry point (monta React en el DOM)
├── App.jsx                   # Router con todas las rutas
├── index.css                 # Estilos globales (Tailwind)
├── components/
│   ├── layout/               # Componentes de layout (Navbar, Footer, etc.)
│   └── ui/                   # Componentes reutilizables (Skeleton, ErrorBoundary, etc.)
├── pages/
│   ├── auth/                 # Login, Register
│   ├── catalog/              # Home, Catalog, ProductDetail, etc.
│   ├── cart/                 # Carrito de compra
│   ├── checkout/             # Checkout
│   ├── dashboard/            # Perfil del usuario, compras
│   ├── vendor/               # Panel del vendedor
│   └── admin/                # Panel del admin
├── services/
│   └── api.js                # Cliente Axios (conecta con el backend)
├── store/
│   ├── authStore.js          # Estado global de autenticación
│   └── cartStore.js          # Estado global del carrito
└── utils/
    ├── helpers.js            # Funciones de utilidad
    └── validators.js         # Esquemas Zod para formularios
```

### ¿Qué es cada carpeta?

- **components/**: Piezas de UI reutilizables. `layout/` son partes que aparecen en todas las páginas (navbar, footer). `ui/` son componentes pequeños como skeletons, modales, error boundaries.
- **pages/**: Una carpeta por sección de la app. Cada archivo es una página completa (ruta).
- **services/**: Conexión con el backend. Solo hay un archivo: el cliente Axios configurado.
- **store/**: Estado global con Zustand. Reemplaza a Redux pero es mucho más simple.
- **utils/**: Funciones helper que no son componentes ni stores.

---

## 2. Entry point: main.jsx

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
// ...

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
```

### Conceptos clave para aprender:

**`ReactDOM.createRoot()`** — En React 18, así se monta la app en el DOM. El `document.getElementById('root')` busca un `<div id="root">` en `index.html`.

**`<BrowserRouter>`** — Componente de React Router que sincroniza la UI con la URL del navegador. Sin esto, los links y rutas no funcionarían.

**`<React.StrictMode>`** — Componente de desarrollo que detecta problemas potenciales (renderiza dos veces en dev para encontrar efectos secundarios). No afecta producción.

---

## 3. El Router y las rutas (App.jsx)

```jsx
import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import HomePage from './pages/catalog/HomePage'
// ...

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/catalog/:id" element={<ProductPage />} />
        <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
        {/* ... más rutas ... */}
      </Route>
    </Routes>
  )
}
```

### Conceptos clave:

**`<Routes>`** y **`<Route>`** — El sistema de enrutamiento de React Router. Cada `<Route>` asocia un path con un componente.

**Rutas anidadas** — La ruta con `element={<Layout />}` es un layout padre. Sus rutas hijas se renderizan dentro del Layout. Esto es útil para que el Navbar y Footer aparezcan en todas las páginas.

**Parámetros de URL** — `path="/catalog/:id"` captura el `:id` de la URL. Se accede con `useParams()` dentro del componente.

**`<ProtectedRoute>`** — No es de React Router, es un componente custom que creamos. Revisa si el usuario está autenticado antes de mostrar la página. Si no lo está, redirige a `/login`.

### Rutas protegidas vs públicas:

| Tipo | Condición | Ejemplo |
|------|-----------|---------|
| Públicas | Cualquiera puede verlas | `/`, `/catalog`, `/login` |
| Autenticadas | Solo usuarios logueados | `/checkout`, `/my-account` |
| Vendor/Admin | Solo ciertos roles | `/vendor/products`, `/admin/users` |
| Admin only | Solo ADMIN | `/admin` y sus sub-rutas |

---

## 4. Layout: Navbar + Footer + Breadcrumbs

El componente `Layout.jsx` usa el patrón de **Outle**t de React Router:

```jsx
import { Outlet } from 'react-router-dom'

export default function Layout() {
  return (
    <div>
      <Navbar />
      <Breadcrumbs />
      <main>
        <Outlet />  {/* Aquí se renderiza la página hija */}
      </main>
      <Footer />
    </div>
  )
}
```

**`<Outlet />`** es como un placeholder. Cuando estás en `/catalog`, `<Outlet />` renderiza `<CatalogPage />`. Cuando navegas a `/cart`, renderiza `<CartPage />`. El Layout persiste (Navbar no se re-renderiza completa).

### Navbar (Navbar.jsx)

El navbar contiene:
- **Logo** de la tienda
- **Links de navegación**: Catalog, Admin (si eres admin), Vendor (si eres vendor)
- **Carrito**: ícono con badge que muestra el conteo desde `cartStore`
- **Dropdown de usuario**: se muestra cuando el usuario está autenticado
- **Menú hamburguesa**: para móviles, toggle con estado local `isOpen`

Usa `useAuthStore` y `useCartStore` para saber si mostrar opciones de admin/vendor y el badge del carrito.

---

## 5. Estado global con Zustand

Zustand es una librería de estado global más simple que Redux. Así funciona:

### authStore.js

```js
import { create } from 'zustand'
import api from '../services/api'

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token') || null,

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('token', data.token)
    set({ user: data.user, token: data.token })
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null })
  },

  isAuthenticated: () => !!get().token,
}))

export default useAuthStore
```

### ¿Cómo se usa?

```jsx
import useAuthStore from './store/authStore'

function MiComponente() {
  const user = useAuthStore((s) => s.user)
  const login = useAuthStore((s) => s.login)
  const logout = useAuthStore((s) => s.logout)

  // login('email@test.com', 'password123')
  // logout()
}
```

### Conceptos clave:

- **`create()`** recibe una función que devuelve el estado inicial + métodos
- **`set()`** actualiza el estado (como `setState` pero global)
- **`get()`** lee el estado actual dentro de métodos
- **Selector**: `useAuthStore((s) => s.user)` solo se re-renderiza cuando `user` cambia
- El **token JWT** se persiste en `localStorage` para que sobreviva al cerrar el navegador

### cartStore.js — Optimistic updates

El carrito usa **optimistic updates**: cuando cambias la cantidad, la UI se actualiza INMEDIATAMENTE antes de que el backend confirme. Si el backend falla, se revierte al estado anterior:

```js
updateQuantity: async (itemId, quantity) => {
  const prev = get().items
  // 1. Actualiza la UI inmediatamente
  set({
    items: updatedItems,
    count: newCount,
    total: newTotal,
  })
  try {
    // 2. Manda la petición al backend
    await api.put(`/cart/${itemId}`, { quantity })
  } catch {
    // 3. Si falla, revierte al estado anterior
    set({ items: prev, count: prevCount, total: prevTotal })
  }
}
```

---

## 6. Peticiones al backend con Axios

### services/api.js

```js
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Interceptor: añade token JWT a cada petición
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  // También añade sessionId para carrito guest
  const sessionId = localStorage.getItem('sessionId')
  if (sessionId) config.headers['x-session-id'] = sessionId
  return config
})

// Interceptor: si el backend responde 401, redirige al login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
```

### Conceptos clave:

- **`axios.create()`** crea una instancia de Axios con configuración base
- **Interceptors**: funciones que se ejecutan en cada request/response. Útiles para añadir headers automáticos o manejar errores globales
- **`baseURL: '/api'`**: todas las peticiones van a `/api/...`. En desarrollo, Vite redirige esto al backend gracias a su proxy configurado en `vite.config.js`
- El **sessionId** para el carrito guest se envía como header `x-session-id`

### Uso típico en una página:

```jsx
import { useState, useEffect } from 'react'
import api from '../../services/api'

function MiPagina() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/products')
      .then((res) => setData(res.data.products))
      .catch(() => toast.error('Error al cargar'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <SkeletonTable rows={4} cols={4} />
  // ... renderizar data
}
```

---

## 7. Páginas y componentes

### Anatomía de una página típica:

```jsx
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonDetail } from '../../components/ui/Skeleton'

export default function ProductPage() {
  // 1. Hooks de estado y parámetros
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  // 2. useEffect para cargar datos
  useEffect(() => {
    api.get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .finally(() => setLoading(false))
  }, [id])

  // 3. Handlers para acciones
  const handleAddToCart = async () => {
    try {
      await api.post('/cart', { productId: product.id })
      toast.success('Added to cart!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed')
    }
  }

  // 4. Loading state
  if (loading) return <SkeletonDetail />

  // 5. JSX (lo que se ve)
  return (
    <div>
      <h1>{product.name}</h1>
      <p>{formatCurrency(product.price)}</p>
      <button onClick={handleAddToCart}>Add to Cart</button>
    </div>
  )
}
```

### Patrón que se repite en todas las páginas:

1. **Estado**: `useState` para datos, loading, errores
2. **Carga**: `useEffect` para fetch inicial (con `[]` si es al montar, o con `[id]` si depende de params)
3. **Loading**: mostrar skeleton mientras carga
4. **Empty state**: qué mostrar si no hay datos
5. **Error**: manejo con try/catch + toast

### Páginas del proyecto (20 en total):

| Carpeta | Páginas | ¿Qué hacen? |
|---------|---------|-------------|
| `auth/` | LoginPage, RegisterPage | Formularios de autenticación |
| `catalog/` | HomePage, CatalogPage, ProductPage, TypePage, VendorPublicPage | Catálogo público, detalle de producto, tienda del vendor |
| `cart/` | CartPage | Ver/editar carrito |
| `checkout/` | CheckoutPage | Procesar compra |
| `dashboard/` | DashboardPage, PurchasesPage | Perfil del usuario y sus compras |
| `vendor/` | VendorProductsPage, VendorSalesPage, VendorStorePage, VendorPayoutsPage | Panel del vendedor |
| `admin/` | AdminDashboardPage, AdminUsersPage, AdminOrdersPage, AdminCategoriesPage, AdminPayoutsPage | Panel de administración |

---

## 8. Protección de rutas

```jsx
function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}
```

### Cómo se usa en App.jsx:

```jsx
<Route path="/checkout" element={
  <ProtectedRoute><CheckoutPage /></ProtectedRoute>
} />

<Route path="/vendor/products" element={
  <ProtectedRoute roles={['VENDOR', 'ADMIN']}><VendorProductsPage /></ProtectedRoute>
} />

<Route path="/admin" element={
  <ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>
} />
```

### Flujo de autenticación:

1. Usuario hace login → backend devuelve JWT
2. El token se guarda en `localStorage`
3. `authStore` actualiza `user` y `token`
4. En cada request, el interceptor de Axios añade `Authorization: Bearer <token>`
5. Si el token expira, el backend devuelve 401 → interceptor redirige a `/login`

---

## 9. Formularios y validación con Zod

### utils/validators.js

```js
import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8('Mínimo 8 caracteres'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'Mínimo 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  passwordConfirmation: z.string(),
}).refine((data) => data.password === data.passwordConfirmation, {
  message: 'Las contraseñas no coinciden',
  path: ['passwordConfirmation'],
})
```

### Uso en LoginPage.jsx:

```jsx
import { loginSchema } from '../../utils/validators'

function LoginPage() {
  const [errors, setErrors] = useState({})

  const handleSubmit = async (e) => {
    e.preventDefault()
    const formData = { email, password }

    // Validar con Zod
    const result = loginSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors = {}
      result.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    // Si pasa validación, enviar al backend
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al iniciar sesión')
    }
  }
}
```

### ¿Por qué Zod?

- **Type-safe**: infiere tipos automáticamente
- **`safeParse()`** no lanza excepción, devuelve `{ success, data, error }`
- **Mensajes de error**: personalizables
- Se usa TANTO en frontend (UX inmediato) como en backend (seguridad). Los schemas existen separados en cada lado

---

## 10. Gestión del carrito (guest + logged)

### ¿Cómo funciona?

1. **Usuario no logueado (guest)**:
   - Al visitar el sitio, `helpers.js` genera un `sessionId` único (16 bytes aleatorios)
   - Se guarda en `localStorage` como `sessionId`
   - Cada petición al backend incluye `x-session-id: sess_abc123...`
   - El backend asocia los items del carrito a ese `sessionId`

2. **Usuario se loguea**:
   - El backend llama a `CartService.mergeGuestCart(sessionId, userId)`
   - Toma todos los items del guest y los asigna al usuario
   - Si el usuario ya tenía el mismo producto, suma cantidades
   - Elimina los items guest

3. **Usuario logueado**:
   - El carrito se asocia a `userId`
   - El `sessionId` ya no es necesario

### En el frontend:

```js
// helpers.js
export function generateSessionId() {
  let sessionId = localStorage.getItem('sessionId')
  if (!sessionId) {
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)  // <-- más seguro que Math.random()
    sessionId = 'sess_' + Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem('sessionId', sessionId)
  }
  return sessionId
}
```

El `cartStore` siempre llama a `generateSessionId()` antes de cualquier operación, así el sessionId siempre existe.

---

## 11. Loading states con Skeleton

En lugar de mostrar "Cargando..." o un spinner, mostramos **skeletons** que imitan la forma del contenido real:

### components/ui/Skeleton.jsx

```jsx
export function SkeletonLine() {
  return <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse space-y-3 p-4 border rounded-xl">
      <div className="h-40 bg-gray-200 rounded-lg" />
      <div className="h-4 bg-gray-200 rounded w-3/4" />
      <div className="h-4 bg-gray-200 rounded w-1/2" />
    </div>
  )
}

export function SkeletonTable({ rows = 3, cols = 4 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-8 bg-gray-200 rounded flex-1 animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  )
}
```

**`animate-pulse`** es una clase de Tailwind que hace un fade animation. Da la sensación de que la página "está cobrando vida".

---

## 12. Optimistic updates en el carrito

El carrito usa un patrón llamado **optimistic update** para que la UI se sienta instantánea:

```
Usuario hace clic en "-"
  ↓
1. UI actualiza el estado LOCAL (instantáneo)
  ↓
2. Se envía PUT /cart/:id al backend
  ↓
  ├── Éxito → no hacer nada (ya tenemos el estado correcto)
  └── Error → REVERTIR al estado anterior
```

```js
// En cartStore.js
updateQuantity: async (itemId, quantity) => {
  const prev = get().items          // Guardar estado anterior
  const prevCount = get().count
  const prevTotal = get().total

  // Calcular nuevo estado
  const updated = prev.map((item) =>
    item.id === itemId ? { ...item, quantity } : item
  )
  set({ items: updated, count: newCount, total: newTotal })

  try {
    await api.put(`/cart/${itemId}`, { quantity })
  } catch {
    // Revertir al estado anterior
    set({ items: prev, count: prevCount, total: prevTotal })
  }
}
```

---

## 13. Flujo: Guest → Login → Checkout

Este es el flujo más importante del frontend. Así funciona paso a paso:

```
1. Guest navega por el catálogo
   ├── Se genera sessionId automáticamente
   └── Añade productos al carrito (se guardan con sessionId)

2. Guest hace clic en "Checkout"
   ├── ProtectedRoute detecta que NO hay token
   ├── Redirige a /login
   └── CheckoutPage muestra FastRegisterModal

3. Usuario se registra o inicia sesión
   ├── El backend llama a mergeGuestCart (fusión automática)
   ├── Se genera JWT
   └── Redirige a /checkout

4. Checkout
   ├── Muestra resumen del carrito
   ├── Input para cupón de descuento
   ├── Selección de método de pago
   └── Botón "Completar compra"
      └── POST /api/orders/checkout
         ├── Se crea la orden (status: PENDING)
         ├── Según el método de pago, se muestra:
         │   ├── Manual: instrucciones de transferencia
         │   ├── Stripe: redirect a stripe.com
         │   └── MercadoPago: redirect a MercadoPago
         └── Se redirige a /my-account/purchases
```

### FastRegisterModal

El modal `FastRegisterModal.jsx` tiene dos modos: **Register** y **Login** (toggle). Se muestra en la página de checkout si el usuario no está autenticado. Cuando el usuario se registra o inicia sesión:

1. `authStore.login()` o `authStore.register()` actualiza el estado
2. El modal se cierra automáticamente porque `isAuthenticated()` ahora es `true`
3. El checkout sigue disponible

---

## Resumen de tecnologías usadas

| Tecnología | ¿Para qué? |
|------------|------------|
| **React 18** | Framework de UI (componentes, hooks, JSX) |
| **Vite** | Build tool (rápido, HMR instantáneo) |
| **React Router v6** | Navegación (rutas, links, parámetros) |
| **Zustand** | Estado global (auth, carrito) |
| **Axios** | Peticiones HTTP al backend |
| **Tailwind CSS** | Estilos (utility-first, responsive) |
| **Zod** | Validación de formularios |
| **react-hot-toast** | Notificaciones toast |
| **lucide-react** | Iconos SVG |
| **Recharts** | Gráficos (ventas, dashboard) |

---

## Errores comunes y debugging

### "Cannot read property 'map' of undefined"

Causa: estás renderizando un array que todavía no se ha cargado. Solución:

```jsx
// ❌ MAL
return <div>{data.map(...)}</div>

// ✅ BIEN
if (!data) return <Skeleton />
return <div>{data.map(...)}</div>
```

### Infinite loop con useEffect

```jsx
// ❌ MAL: sin dependencias, se ejecuta siempre
useEffect(() => {
  setCount(count + 1)
})

// ✅ BIEN
useEffect(() => {
  fetchData()
}, [])  // Solo al montar
```

### El token no se actualiza después de login

```jsx
// ❌ MAL: leer de localStorage directamente en render
const token = localStorage.getItem('token')

// ✅ BIEN: usar el store (re-renderiza cuando cambia)
const token = useAuthStore((s) => s.token)
```

---

## Para aprender más

1. **React docs**: https://react.dev/learn
2. **React Router**: https://reactrouter.com/
3. **Zustand**: https://github.com/pmndrs/zustand
4. **Tailwind CSS**: https://tailwindcss.com/docs
5. **Axios**: https://axios-http.com/
6. **Zod**: https://zod.dev/
