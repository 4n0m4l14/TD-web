# Cybermath: Neon Defense 🌌📐

**Cybermath: Neon Defense** es un juego de Tower Defense con temática cyberpunk/retro-neón, desarrollado usando **HTML5 Canvas**, **Vanilla CSS** y **JavaScript (con Web Audio API)**. El objetivo del juego es defender tu matriz de datos central del colapso ante las constantes oleadas de intrusiones de figuras geométricas invasoras utilizando torretas basadas en operadores matemáticos.

---

## 🚀 Cómo Jugar Localmente

Dado que el juego está desarrollado únicamente con tecnologías del lado del cliente, puedes ejecutarlo de las siguientes maneras:

1. **Directo en el navegador:**
   Abre el archivo [index.html](./index.html) directamente en cualquier navegador moderno.

2. **Servidor local (Recomendado para evitar restricciones de audio del navegador):**
   Puedes iniciar un servidor web simple desde la terminal en el directorio del proyecto:
   * **Con Python:**
     ```bash
     python3 -m http.server 8000
     ```
   * **Con Node.js (`http-server`):**
     ```bash
     npx http-server -p 8000
     ```
   Luego accede a `http://localhost:8000` en tu navegador.

---

## 🛠️ Estructura del Proyecto

* **[index.html](./index.html):** Define la estructura de paneles (estadísticas superiores, lienzo principal de juego, tienda lateral, árbol de habilidades y menús modales).
* **[style.css](./style.css):** Contiene los estilos visuales del juego, animaciones de barrido CRT, resplandores de neón y diseño cyberpunk adaptativo.
* **[game.js](./game.js):** El motor principal del juego. Administra el bucle de renderizado, la física de proyectiles, la generación de oleadas de enemigos, el sintetizador procedural de efectos de sonido y la lógica de construcción.

---

## ⚔️ Armamento Matemático (Torretas)

Cada torreta realiza operaciones únicas sobre los enemigos en su rango:

* **➕ Suma (Rosa):** Láser rápido de alta velocidad que inflige daño continuo progresivo.
* **➖ Resta (Amarillo):** Dispara ralentizadores algorítmicos que merman la velocidad de los enemigos.
* **✖️ Multiplicar (Cyan):** Emite ondas de pulso de área concéntrica dañando a múltiples objetivos a la vez.
* **➗ Dividir (Verde):** Dispara un rayo electromagnético lineal que corta el 25% de la salud actual de los objetivos.
* **⚡ Potencia (Púrpura):** Lanza ráfagas devastadoras de daño concentrado en área (explosiones cuadráticas).
* **🌀 Raíz (Naranja):** Ralentiza de forma masiva en área a los enemigos a su alrededor.
* **🟰 Igualdad (Plata):** Enlaza enemigos cercanos para que compartan el 30% del daño recibido.

---

## 🎮 Mecánicas Especiales

1. **Matriz de Habilidades Permanentes:** Invierte los puntos de habilidad (SP) obtenidos al subir de nivel para piratear los límites del juego de forma permanente:
   * Amplificación de Daño.
   * Aumento del Espectro (Rango).
   * Aceleración de Cadencia.
   * Fricción Algorítmica (Efectos de Ralentización).
   * Criptominado de Kills (Más Nano-Oro obtenido).
   
2. **Prioridad Individual:** Puedes ajustar individualmente la prioridad de fuego de cada torreta haciendo clic sobre ella en la pantalla:
   * **Primero:** Ataca al invasor más avanzado en el camino.
   * **Último:** Ataca al invasor más rezagado.
   * **Más Fuerte:** Prioriza enemigos con mayor HP.
   * **Más Débil:** Prioriza enemigos fáciles de destruir.

3. **Nomenclatura de Ingeniería:** El marcador de Nano-Oro formatea automáticamente los números superiores a `9999` (ej. `10k`, `10.5k`, `1.2M`) para evitar que el texto salte de línea en la cabecera.

4. **Barra de Vida de Jefes:** Los jefes (rondas múltiplos de 5) muestran una barra de vida interactiva que se degrada dinámicamente de verde a rojo según la salud restante.

5. **Zonas Prohibidas (No-Build Zones):** Los niveles más avanzados del juego contienen sectores delimitados con advertencias rojas y diagonales donde no está permitido construir torretas.

6. **Fin del Juego:** Si tus vidas caen a `0`, la interfaz colapsará mostrando el modal de sistema infectado que te obligará a reiniciar el núcleo completo para continuar jugando.

---

## 🗺️ Listado de Niveles (Mapas)

* **Suma Lineal:** Un trayecto simple ideal para calibrar tus defensas.
* **Espiral Logarítmica:** Un embudo cerrado que te permite optimizar el alcance de tus ataques de área.
* **Fractal Bifurcado:** Un trazado complejo con cruces críticos.
* **Matriz Cuántica:** Incorpora un gran bloque prohibido de 4x2 celdas en el centro.
* **Anillo de Singularidad:** Un bucle masivo que rodea dos islas de zonas de restricción.
* **Caos Asintótico:** Tres curvas en zigzag cerradas divididas por muros prohibidos.
