# Aviario de Pulgas

Aplicación web interactiva construida con **HTML, CSS y JavaScript puro** (sin dependencias, sin servidor backend y sin claves de API). Al alimentar a las pulgas, evolucionan de nivel y, al alcanzar el **Nivel 5**, despliegan alas para volar libremente por el aviario.

## Características

- **Alimentación interactiva:** Haz clic directamente sobre una pulga para alimentarla, usa **Alimentar a Todas** o haz clic en cualquier punto del aviario para dejar caer comida y ver cómo acuden a comerla.
- **Sistema de evolución (Niveles 1 a 5+):** Cada etapa aumenta su tamaño, cambia su aspecto y acumula progreso de alimentación.
- **Vuelo en el Nivel 5:** Al llegar al **Nivel 5**, a la pulga le aparecen alas animadas y comienza a volar en el espacio aéreo del aviario.
- **Persistencia local:** Guarda automáticamente el progreso en `localStorage` sin requerir bases de datos ni cuentas.

## Cómo publicar en GitHub Pages

1. Descomprime el archivo `.zip` en tu computadora.
2. Crea un nuevo repositorio en **GitHub** (por ejemplo, `aviario-de-pulgas`).
3. Sube los archivos `index.html`, `styles.css`, `app.js` y `README.md` a la rama principal (`main`).
4. En GitHub, ve a **Settings → Pages**.
5. En **Build and deployment → Branch**, selecciona la rama `main` y la carpeta `/ (root)`, luego haz clic en **Save**.
6. En unos minutos tu app estará disponible en `https://<tu-usuario>.github.io/aviario-de-pulgas/`.
