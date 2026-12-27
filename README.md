# SISTEMA · app de rutina y hábitos

La app está en la carpeta `app/`. Es una página web instalable en el celular (PWA): no necesita servidor ni base de datos, y cada cliente guarda sus datos en su propio teléfono.

| Archivo | Para qué es |
|---|---|
| `app/index.html` | La app: Hoy, Entreno (con Armar adentro), Hábitos (el Sistema) y Finanzas, más el Resumen (semana, mes y año) |
| `app/planes.html` | Página de venta corta, para el link de la bio y para los vendedores |
| `app/vendedores.html` | Página para vendedores: sacan su link, copian textos listos, bajan el video y calculan cuánto ganan |
| `app/guia-vendedores.html` | Guía para vendedores: perfil, dónde buscar clientes, mensajes en frío, cierre, objeciones y seguimiento, listos para copiar |
| `app/ranking.html` | Ranking público de vendedores (este mes e histórico), para motivarlos |
| `app/rutinas-base.js` | Las 6 rutinas base con sus links (las arma `rutinas/generar.py`) |
| `app/gracias.html` | Adonde vuelve el cliente después de pagar: le muestra su código (cobro automático) |
| `app/ventas.html` | **Mi negocio**: clientes con su vencimiento, ventas, vendedores con lo que les debés, y para cargar ventas a mano (pide la clave `CLAVE_VENTAS`) |
| `netlify/` | Las funciones del cobro automático (Mercado Pago y Hotmart) |
| `app/promo.mp4` | El video promocional en versión liviana (lo usan la página de venta y los vendedores) |
| `app/config.js` | **Lo único que hace falta tocar**: marca, precios, links de pago, comisión, prueba gratis. Después de cambiarlo, corré `python3 app/sincronizar-config.py` (deja una copia de respaldo adentro de la app, por si `config.js` no se sube) |
| `app/img/` | Capturas que usa la página de venta |

## Publicar en Netlify

Lo mejor es **conectar este repositorio a Netlify** (pasos en `COBRO-AUTOMATICO.md`): cada cambio se publica solo y funcionan el cobro automático y Hotmart.
También podés subir la carpeta `app/` a mano (*Deploys* → arrastrás la carpeta), pero así el cobro automático no anda.

- App: `https://brian-ponce.netlify.app/`
- Página de venta: `https://brian-ponce.netlify.app/planes.html`
- Vendedores: `https://brian-ponce.netlify.app/vendedores.html`

**Importante:** subí siempre la carpeta `app` completa. Si falta algún archivo (por ejemplo `config.js`), algo deja de andar.

## Clientes y vendedores de otros países

Si la persona está fuera de Argentina (según la zona horaria de su celular), la página de venta y la de vendedores muestran los precios en dólares (`internacional` en `config.js`: US$19 / US$49 / US$89). Como todavía no hay link de cobro internacional, el botón abre WhatsApp para coordinar el pago por PayPal, USDT o Zinli. Cuando tengas un link (PayPal, Hotmart, etc.), pegalo en `pago` de cada plan internacional. Con `?pais=ar` o `?pais=int` en el link se fuerza una u otra versión.

## Cobro automático

Con el token de Mercado Pago cargado en Netlify, el cliente paga y **recibe su código al instante**, la venta queda con su vendedor y los reembolsos dan de baja el código solos. También funciona con Hotmart para vender afuera. Cómo activarlo: **[COBRO-AUTOMATICO.md](COBRO-AUTOMATICO.md)**. Hasta que lo actives, todo sigue funcionando como abajo.

## Cobrar (sin cobro automático)

Los links de Mercado Pago ya están cargados en `config.js`:

| Plan | Precio en la app | Link |
|---|---|---|
| Para siempre (pago único, desde el 08/11) | $70.000 | cobro automático (`/api/pagar`) |

Los precios coinciden con lo que cobra cada link. Si cambiás un precio en Mercado Pago, cambialo también en `config.js`.

Cuando alguien paga, te escribe por WhatsApp. Generás el código en el panel y se lo mandás.

## Vender con vendedores

1. El vendedor entra a `vendedores.html`, pone su nombre y saca su link (`planes.html?ref=su-nombre`), con textos listos para WhatsApp e Instagram y el video para bajar.
2. Su cliente entra por ese link, paga con Mercado Pago y te manda el comprobante con el botón de la página. El mensaje ya dice **"Me recomendó: su-nombre"**.
3. Vos generás el código en el panel, con ese nombre en **Lo trajo**, y se lo mandás al cliente.
4. Comisión: **43% de cada venta** (`recomendados.comision`). Sin `recomendados.renovacion`, quien ya era cliente también deja el 43%.
5. Para controlar todo (ventas, comprobantes, códigos, a quién pagar y cuánto) usá el tablero privado **Vendedores SISTEMA**: https://claude.ai/artifact/Lq4khHvoPukjcEGxbhPzah. Genera los mismos códigos que el panel de la app.

## Panel de códigos

Entrá a **https://brian-ponce.netlify.app/panel**, escribí la clave de Mi negocio (variable `CLAVE_VENTAS` de Netlify) donde dice XXXX-XXXX y tocá **Entrar**. Si te la olvidaste: Netlify → Project configuration → Environment variables → `CLAVE_VENTAS`.
También sirve escribir la clave en la pantalla "Tu acceso" de la app. Si ya estás adentro como admin: Entreno → Respaldo y ajustes → **Generar código de cliente**.

- **Acceso**: 3 meses, 1 año o para siempre (también 1 y 6 meses).
- **Lo trajo**: quién recomendó al cliente. 43% de cada venta. Si ya era cliente (plan viejo), el panel sabe quién lo trajo y la comisión es para esa persona.
- **Comisiones a pagar**: cuánto le debés a cada recomendador. "Ya las pagué" las pone en cero.

Los códigos y los recomendadores quedan guardados en el teléfono donde los generás. Usá siempre el mismo.

## Rutinas base

Hay 6 rutinas listas (principiante, ganar músculo, bajar grasa, en casa, glúteos y avanzado): **Mi negocio → Clientes → Mandar rutina**, elegís una y se abre el WhatsApp del cliente con el link. Detalle de cada una en `rutinas/RUTINAS-BASE.md`. Todas llegan con el ciclo de 5 semanas prendido y, las de gimnasio, con la variante en casa de cada ejercicio (tabla `CASA` en `rutinas/generar.py`). Para cambiarlas, editá `rutinas/generar.py` y corré `python3 rutinas/generar.py`.

## Armar una rutina con IA

**Mi negocio → Rutinas → Armar una rutina con IA** (o Clientes → Mandar rutina → **0**, que ya pone el nombre y el WhatsApp): objetivo, días (de lunes a viernes), minutos, dónde entrena, nivel, molestias y notas. En 30 segundos a 2 minutos aparece la rutina para revisar, con la variante de casa de cada ejercicio, el ciclo de 5 semanas y "RIR mínimo 2" el día antes de un deporte. Se manda con **Mandar por WhatsApp** o **Copiar mensaje**.

- Usa la **IA de Netlify** (AI Gateway): no hay cuenta ni clave de IA que crear, se paga con los créditos del mes (180 créditos por dólar). Cada rutina sale entre 10 y 20 créditos.
- **Tope:** 400 créditos de IA por ciclo, para todo lo de IA (rutinas y preguntas de alumnos; del 13 al 12; se cambia con la variable `IA_TOPE_CREDITOS`). Al llegar, deja de armar hasta el 13. El contador está en la misma pestaña. Si los créditos de Netlify se terminan, se pausan todos los sitios: por eso el tope.
- Cómo está hecho: `netlify/functions/rutina-ia-background.mjs` (arma la rutina en segundo plano, hasta 15 min), `netlify/functions/rutina-ia.mjs` (`/api/rutina-ia`: cómo va el pedido y cuánto se gastó) y `netlify/lib/rutina-ia.mjs` (el pedido a la IA, los modelos a probar en orden, el paso al formato de la app y el link). La tabla de casa, el descanso y la movilidad salen de `rutinas/generar.py` (`netlify/lib/rutinas-datos.mjs`, generado).

## Preguntale a Brian (dudas con IA)

En la app, Hoy → tarjeta **Tu entrenador** → **Preguntar** (o en el modo entrenamiento, **¿Dudas con este ejercicio?**). El alumno escribe su duda y la IA de Netlify responde en unos segundos con la forma de entrenar de Brian, la rutina del alumno, sus últimos pesos, su objetivo y la semana del ciclo. Avisa que es IA, no diagnostica, y ante un dolor o algo de salud manda al médico; para cambios grandes, al WhatsApp de Brian (el botón está debajo).

- **Cupos:** 3 preguntas por día y 40 por mes por alumno (`config.js → preguntas`; `activo: false` lo apaga y queda solo el WhatsApp). Si la IA falla, la pregunta no cuenta.
- **Créditos:** cada respuesta sale unos 3 créditos (Sonnet); pasada la mitad del tope del mes usa Haiku, que rinde el triple. Comparte el tope de 400 con las rutinas y siempre deja 60 libres para que Brian arme rutinas. El contador de Mi negocio → Rutinas muestra también las preguntas.
- **Privacidad:** el servidor revisa el código de acceso, no guarda la pregunta, y la respuesta se borra apenas la app la lee. Lo preguntado queda solo en el teléfono del alumno.
- **Brian puede probarlo** entrando a la app como admin: la primera vez pide la clave de Mi negocio.
- Cómo está hecho: `netlify/functions/coach-background.mjs`, `netlify/functions/coach.mjs` (`/api/coach`) y `netlify/lib/coach.mjs` (las reglas que sigue la IA).

## Rutina personalizada por link

1. Entrá a la app como admin y armá o editá la rutina del cliente (pestaña Entreno → tocá un ejercicio → Editar, o "+ Agregar ejercicio").
2. Entreno → **Respaldo y ajustes** → poné el nombre del cliente → **Mandar esta rutina por WhatsApp**.
3. El cliente abre el link y toca **Cargar mi rutina**. Lo que ya tenía anotado de los ejercicios que se repiten se mantiene.
4. Si el link se abre en el navegador y no en la app (pasa en iPhone con la app en la pantalla de inicio), el cliente lo copia y lo pega en Entreno → Respaldo y ajustes → **Cargar la rutina del link**.

## Ciclo, casa, tarde y molestias

- **Ciclo de 5 semanas:** Respaldo y ajustes → *Ciclo de 5 semanas* → en qué semana estás. Cada día muestra la semana y cada ejercicio su RIR (grandes 3-2-2-1, chicos 2-1-1-fallo en la última); la semana 5 es de descarga: la mitad de las series y el mismo peso. Si dos semanas no subís nada, elegí directamente la 5.
- **Gimnasio / En casa:** si los ejercicios tienen variante de casa (Editar → *Variante en casa*), arriba del día aparece el botón (y también en Hoy, abajo de la fila del entreno). Cambia todos los ejercicios del día y cada lugar guarda su propio historial. La rutina de entrada y las 6 rutinas base ya traen las variantes.
- **A la tarde:** un bloque con `tarde` en la rutina (por ejemplo, la pulseada en casa) va en su propia sección y con su botón de modo entrenamiento. No hace falta para cerrar el día.
- **¿Te molestó algo?:** al anotar (o en el modo entrenamiento) se marca Nada, Poco, Bastante o Mucho. Con Bastante o Mucho, la próxima vez la app propone un 20% menos de peso o la variante de casa.

## Prueba gratis y recomendados

- `acceso.prueba`: **hoy está en 0 (sin prueba gratis)**. Si algún día la querés, poné los días; con `pruebaPorWhatsApp: true` la activan con la palabra `palabraPrueba` que les pasás por WhatsApp.
- `recomendados.comision` (cada venta). `recomendados.renovacion` es opcional: si no está, quien ya era cliente deja el mismo %.
- Cada cliente tiene su link en Hoy → *Recomendá y ganá* (`?ref=nombre`). Quien entra por ese link y compra te escribe con "Me recomendó: nombre" en el mensaje.

## Qué tiene la app

- **Hoy**: entrenamiento del día, misiones, nutrición (calorías, proteína y agua según su cuerpo, con contador de proteína), semana, peso, medidas, logros e historial.
- **Entreno**: rutina por día, registro serie por serie, cronómetro de descanso (sigue aunque se cierre la app y mantiene la pantalla prendida), calculadora de discos y récords.
- **Sistema**: hábitos con experiencia, niveles, rachas con multiplicador y análisis de fugas.
- **Avisos**: fin del descanso, hora de entrenar, racha en peligro (21 h) y control del domingo. Llegan mientras la app está abierta o en segundo plano reciente: el navegador no deja mandar avisos con la app cerrada del todo sin un servidor.

## Usarla con otra marca (para otros entrenadores)

1. Copiá la carpeta `app/`.
2. En `config.js` cambiá `producto`, `marca`, `tel`, `whatsapp`, `acento`, `sitio`, y **sobre todo `secreto` y `admin`**, para que los códigos de una marca no sirvan en la otra.
3. Reemplazá los íconos (`icono-*.png`, `apple-touch-icon.png`) y el nombre en `manifest.webmanifest`.
4. La rutina base está en `index.html`, en el bloque `<script type="application/json" id="rt-data">`.
5. Publicala en otro sitio de Netlify.

## Los cuatro pilares y el resumen

La app trabaja cuatro pilares: **Entreno**, **Hábitos**, **Nutrición** y **Finanzas**.

- **Tu día** (arriba de todo en Hoy): una lista con lo de hoy (entreno o descanso, proteína, agua, cuentas que vencen, gastos y, si toca, pesarse) y abajo **cada hábito del día con su hora, que se tacha con un toque** (la pestaña Hábitos se recarga sola para mostrarlo). Con el 80% del día cumplido suma a la racha 🔥. Al pie, una línea para activar los avisos de hábitos.
- **Hoy corto**: el progreso (peso, medidas, logros, historial) va plegado en "Tu progreso". **Finanzas** igual: arriba cuánto te queda libre, los botones − Gasto / + Ingreso y las cuentas del mes; ahorro, movimientos, hábitos de plata y el año van plegados con un resumen de una línea.
- **Botón Anotar** (abajo a la derecha en Hoy y Finanzas): anotar un gasto o ingreso, proteína (con alimentos comunes), agua o peso en dos segundos.
- **Finanzas** es opcional: en el arranque se pregunta "¿Ordenamos también tu plata?" (viene gratis con el plan). Si dice que no, la pestaña y todo lo de plata no aparecen; se activa después desde el pie de Hoy, y se oculta desde el pie de Finanzas. Quien ya usaba la app la sigue viendo.
- **Finanzas** (pestaña propia): cuánto te queda libre en el mes (lo que entró, menos lo gastado, menos lo que falta pagar). **Cuentas del mes**: fijas (alquiler, luz, internet), en cuotas (cuota 4 de 12) o de una vez, con su vencimiento; se pagan con un toque y quedan como gasto. Si algo vence hoy o ya venció, aparece en Tu día. Además: gastos por categoría, presupuesto para el día a día, metas de ahorro, hábitos de plata y el año mes por mes.
- **Rangos**: el puntaje semanal (0 a 100, promedio de los pilares) da un rango: Hierro, Bronce, Acero, Oro, Diamante y Leyenda.
- **Récords**: la app detecta sola cuando un ejercicio supera su mejor marca y arma una imagen para compartir.
- **Resumen** (Hoy → *Ver mi resumen semanal*, por semana, mes o año): puntaje y rango, gráficos por pilar, comparación con el período anterior, *lo que dicen tus datos* (patrones como "la proteína se te cae el finde") y un objetivo para lo que viene.
  - **Para historias**: imagen 1080×1920 con rango y la marca. No muestra montos de plata.
  - **Retar a un amigo**: manda el puntaje con el link de recomendación del cliente (`planes.html?ref=...`), así cada reto puede ser una venta.
  - El resumen es para el alumno: no se le manda al entrenador.
- **Cierre de semana**: domingos y lunes aparece arriba una tarjeta para ver cómo cerró la semana.

Todo queda guardado en el teléfono del cliente, como el resto.

## Avisos de hábitos (notificaciones push)

Solo para los hábitos diarios del Sistema: nada de rutina ni de plata. El cliente los activa desde Hoy (tarjeta **Avisos de hábitos**).

- **A la hora de cada misión**: usa el horario que cada hábito tiene en Sistema. Si a esa hora todavía no está hecho, llega "⚡ Hora de: Leer".
- **Repaso de la noche** (por defecto 21:30, se puede cambiar o apagar): si falta alguna misión, llega "Te faltan 2 de 5 misiones · Falta: Leer y Meditar".
- Si ya cumplió, no llega nada. Tocar el aviso abre la app en Sistema.
- En iPhone funciona solo con la app agregada a la pantalla de inicio (iOS 16.4 o más nuevo). En Android anda siempre.

Costo en Netlify: la función corre cada 15 minutos (96 veces por día, siempre igual), y en cada corrida lee solo a quienes tienen un aviso en ese cuarto de hora (cada horario queda indexado como `t:<minuto UTC>:<cliente>`). O sea, el gasto crece con los avisos que salen, no con la cantidad de clientes. La app solo le escribe al servidor cuando cambia algo de sus hábitos.

Cómo funciona: la app le cuenta al servidor qué misiones tiene hoy y cuáles hizo (`netlify/functions/push.mjs`, en `/api/push`), y cada 15 minutos `netlify/functions/push-habitos.mjs` revisa a quién le toca un aviso. No hace falta configurar nada: las claves de los avisos se crean solas la primera vez y quedan en Netlify Blobs. Si alguien deja de abrir la app 60 días, se da de baja solo.

**Respaldo en el teléfono:** si la app quedó abierta o en segundo plano, ella misma avisa a la hora del hábito (misma etiqueta que el servidor, así no se duplica) y le cuenta al servidor que ese aviso ya salió.

**Si no llegan:** en Hoy (línea de avisos o tarjeta Avisos de hábitos) tocá **Probar**. La app prueba paso a paso y dice dónde falla: permiso del navegador, si el teléfono muestra avisos, si el servidor responde (si dice 404, las funciones de Netlify no están publicadas) si el envío salió, si la revisión automática de cada 15 minutos está corriendo (y cuándo fue la última), los próximos avisos de hoy y el último aviso automático que salió. El remitente de los avisos es la dirección del sitio (se puede cambiar con la variable `AVISOS_CONTACTO` en Netlify, por ejemplo `mailto:tu@mail.com`).

## Modo entrenamiento

Cada día de la rutina tiene arriba **▶ Empezar entrenamiento** (también desde Tu día, botón Entrenar). Abre una pantalla por ejercicio: nombre grande, series y descanso, cuánto levantar hoy, la última vez, y cada serie con +/− de repes y kilos y un ✓. Al tocar ✓ se guarda la serie, arranca el descanso (con aviso y sonido) y cuando se completan las series pasa solo al siguiente ejercicio. En las superseries pasa de la A a la B sin descanso y después vuelve a la A. Al final: series, kilos, minutos y récords para compartir.

## Cuánto levantar hoy

Cada ejercicio muestra en la lista lo que conviene hacer hoy según la última vez ("▲ Hoy: 47,5 kg × 6 repes · subí de peso"). Usa doble progresión con el rango de repes de la rutina: primero se suma una repe con el mismo peso; cuando todas las series llegan al tope del rango, se sube el peso (1 kg si es menos de 10, 2 kg hasta 30, 2,5 kg hasta 80 y 5 kg arriba de eso) y se vuelve al piso del rango. Al anotar, los campos vienen con ese peso y esas repes, y "Usar lo sugerido" los completa.

## Primera vez: el arranque

Alguien nuevo no ve la app llena de tarjetas: entra a un arranque de pantalla completa, una pregunta por pantalla (nombre → cómo se usa en 3 líneas → objetivo, sexo, edad, altura y peso → elegir hábitos con su horario → instalar la app y activar los avisos). Al terminar, Tu día ya tiene proteína y agua calculadas y la pestaña Hábitos ya tiene sus hábitos. En Hoy, las tarjetas de progreso (semana, peso, medidas, logros, historial, plata) aparecen recién cuando tienen algo para mostrar.

## Página de diagnóstico de closer (El Que Cierra Gana, no es de SISTEMA)

`/diagnostico` (carpeta `app/diagnostico/`): 3 preguntas + nombre y WhatsApp. Cada envío se guarda con `netlify/functions/diagnostico.mjs` (`/api/diagnostico`, Blobs store `diagnosticos`) y la persona sigue al WhatsApp de la academia (11 5458-9256) con sus respuestas escritas. Origen con `?o=` (ig, grupo-fb, grupo-wa, skool...). Se leen en Mi negocio → **Diagnósticos** (misma clave `CLAVE_VENTAS`, solo al abrir la pestaña). El service worker de la app no cachea nada de `/diagnostico`.
