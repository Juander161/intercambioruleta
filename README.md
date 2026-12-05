# 🎁 Intercambio Ruleta

PWA en español para sortear un intercambio de regalos entre amigos que están en distintos lugares. Cada quien abre **su propio enlace**, gira una ruleta (o escoge un papelito) y solo ve a quién le regala.

- Nadie se saca a sí mismo y nadie recibe dos regalos (el sorteo forma un solo círculo: A → B → C → … → A).
- Funciona gratis en GitHub Pages. Opcionalmente se conecta a Firebase (gratis) para que la ruleta y los sobres muestren solo a las personas que siguen disponibles y para que el organizador vea quién ya giró.
- Instalable en Android, iPhone y escritorio; funciona sin conexión una vez abierta.

## Cómo se usa

1. El organizador abre la página, escribe el nombre del intercambio, el monto, la fecha y los participantes.
2. Pulsa **Hacer el sorteo**. La app no muestra los resultados; solo genera un enlace personal para cada persona.
3. Manda a cada quien su enlace (botón de WhatsApp o Copiar).
4. Cada persona abre su enlace, gira la ruleta y descubre a quién le regala. Si lo vuelve a abrir, ve el mismo resultado.

> Si el organizador también participa, debe abrir **solo su enlace**: los enlaces de los demás revelan su resultado.

## Personas disponibles en vivo (Firebase, opcional)

Con esto, cada vez que alguien gira, su resultado desaparece de la ruleta y de los sobres de los demás ("Quedan 4 personas disponibles"), y el organizador ve quién ya giró. En la base de datos **solo** se guarda qué nombres ya salieron y quién ya giró, nunca quién le regala a quién.

1. Entra a https://console.firebase.google.com, crea un proyecto (plan gratuito Spark, sin tarjeta).
2. En el menú: **Build → Realtime Database → Create database** → elige ubicación → **Start in locked mode**.
3. En la pestaña **Rules**, pega el contenido de [`database.rules.json`](database.rules.json) y pulsa **Publish**.
4. Copia la URL de la base de datos (algo como `https://tu-proyecto-default-rtdb.firebaseio.com`) y pégala en `firebaseUrl` dentro de [`config.js`](config.js).

El sorteo se hace completo al momento de crear el intercambio, así que aunque varios giren al mismo tiempo nunca hay choques ni alguien se queda sin opción válida al final.

Sin Firebase la app funciona igual, pero la ruleta muestra a todos los demás participantes.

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
