# Central · Remisería

Webapp simple para que el operador/telefonista gestione pedidos y choferes.
Sin backend, sin cuentas: todo se guarda en el navegador (localStorage).

## Funciones

- **Cargar pedidos**: cliente, teléfono, dirección y observaciones.
- **Asignar chofer** a cada pedido desde un desplegable con los disponibles.
- **Finalizar viaje**: libera al chofer automáticamente y archiva el pedido en el historial del día.
- **Lista de choferes** con estado (disponible / en viaje).
- **Historial diario** que se limpia solo al cambiar de día.
- **Exportar respaldo** en JSON por si querés guardar los datos.

## Cómo usarla

1. Cargá los choferes de tu remisería en la columna derecha.
2. Cuando entre un llamado, completá el pedido en la columna izquierda y apretá `Enter`.
3. Elegí un chofer disponible en el desplegable del pedido → `Asignar`.
4. Cuando el viaje termine, apretá `Finalizar` — el chofer queda libre otra vez.

> ⚠️ **Los datos viven en el navegador donde abrís la app.**
> Si borrás los datos del navegador o cambiás de computadora, se pierden.
> Usá el botón *"Exportar respaldo"* de vez en cuando.

## Cómo desplegarla en Netlify desde GitHub

### 1. Subir el proyecto a GitHub

```bash
# Desde esta carpeta
git init
git add .
git commit -m "Central remisería — primera versión"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```

### 2. Conectar con Netlify

1. Entrá a [app.netlify.com](https://app.netlify.com) e iniciá sesión.
2. Click en **"Add new site" → "Import an existing project"**.
3. Elegí **GitHub** y autorizá acceso al repositorio que creaste.
4. En la configuración de build, dejá todo **vacío o por defecto**:
   - Build command: *(vacío)*
   - Publish directory: `.`
5. Click en **"Deploy site"**.

En ~30 segundos vas a tener una URL tipo `https://tu-app.netlify.app`.
Cada vez que pushes cambios a `main`, Netlify los despliega solo.

### (Opcional) Dominio personalizado

En Netlify → *Domain settings* podés conectar un dominio propio, por ejemplo `central.turemis.com.ar`.

## Estructura del proyecto

```
remiseria-app/
├── index.html       → estructura
├── styles.css       → estilos y diseño
├── app.js           → lógica (pedidos, choferes, storage)
├── netlify.toml     → configuración de Netlify
├── .gitignore
└── README.md
```

No hay build ni dependencias: son archivos estáticos que podés abrir directamente haciendo doble click en `index.html` para probar en local.

## Ideas para seguir

Cuando necesites más, algunas extensiones naturales:
- Estado del viaje (pendiente / en curso / finalizado).
- Tarifa y cálculo de totales del día.
- Historial de clientes frecuentes.
- Backend real (ej. Supabase) para acceder desde varios dispositivos.
- Login para el operador.
