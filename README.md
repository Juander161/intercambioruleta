# 🎁 Intercambio Ruleta

PWA en español para sortear un intercambio de regalos entre amigos que están en distintos lugares. Cada quien abre **su propio enlace**, gira una ruleta (o escoge un papelito) y solo ve a quién le regala.

- Nadie se saca a sí mismo y nadie recibe dos regalos (el sorteo forma un solo círculo: A → B → C → … → A).
- Sin servidor ni base de datos: funciona gratis en GitHub Pages.
- Instalable en Android, iPhone y escritorio; funciona sin conexión una vez abierta.

## Cómo se usa

1. El organizador abre la página, escribe el nombre del intercambio, el monto, la fecha y los participantes.
2. Pulsa **Hacer el sorteo**. La app no muestra los resultados; solo genera un enlace personal para cada persona.
3. Manda a cada quien su enlace (botón de WhatsApp o Copiar).
4. Cada persona abre su enlace, gira la ruleta y descubre a quién le regala. Si lo vuelve a abrir, ve el mismo resultado.

> Si el organizador también participa, debe abrir **solo su enlace**: los enlaces de los demás revelan su resultado.

## Publicar en GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. En un par de minutos queda en `https://juander161.github.io/intercambioruleta/`.

## Archivos

- `index.html`, `styles.css`, `app.js`: la app (sin dependencias ni compilación).
- `manifest.webmanifest`, `sw.js`, `icons/`: lo necesario para que sea instalable y funcione sin conexión.

## Probar localmente

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```
