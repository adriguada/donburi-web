# Donburi Web App

Este proyecto es una aplicación web para un restaurante de ramen: Donburi Ramen Bar.
A continuación se describe la arquitectura y análisis de requisitos y alcance del proyecto.

## Arquitectura
### Aplicación Web (React.js)
La aplicación web será un proyecto React.js, que servirá una aplicación adaptada para dispositivos móviles, tablets y PCs normales. Estará servida con Cloudflare Workers (static assets)
El dominio de la web (<dominio-cloudflare>) es donburi-ramen-bar.com, conectado al Worker como dominio propio. El acceso por HTTP redirigirá a HTTPS. La dirección workers.dev del Worker se mantiene activa.
Existirán dos páginas principales en esta web: 
- https://<dominio-cloudflare>: la página principal en la que se mostrará la carta
- https://<dominio-cloudflare>/admin/: la página del administrador para editar la web

### API
El backend que consumirá el cliente web será un sencillo CRUD de datos en Cloudflare, utilizando Cloudflare Workers.
Estos serán los endpoints principales para este proyecto:
- GET       https://<dominio-cloudflare>/api/menu          -> obtener la carta en formato JSON (solo los platos activos)
- GET       https://<dominio-cloudflare>/api/section       -> obtener la carta completa, con los platos desactivados (solo administrador)
- POST      https://<dominio-cloudflare>/api/dish          -> añadir un nuevo plato al menú
- PUT       https://<dominio-cloudflare>/api/dish/:id      -> modificar un plato del menú
- DELETE    https://<dominio-cloudflare>/api/dish/:id      -> eliminar un plato del menú
- PUT       https://<dominio-cloudflare>/api/dish/order    -> ordenar los platos de una sección
- POST      https://<dominio-cloudflare>/api/section       -> añadir una sección al menú
- PUT       https://<dominio-cloudflare>/api/section/:id   -> modificar una sección del menú
- DELETE    https://<dominio-cloudflare>/api/section/:id   -> eliminar una sección del menú
- PUT       https://<dominio-cloudflare>/api/section/order -> ordenar las secciones del menú

### Almacenamiento
El backend de almacenamiento será el servicio Cloudflare D1. No se guardarán imágenes de platos ni de ningún otro tipo, todo el almacenamiento persistido será texto o numérico.

### Tests
El proyecto contará con una batería de tests local para probar los Workers y el almacenamiento en local, así como el cliente React.

### Modelo de datos
Se describen las entidades del dominio de la aplicación:

| Entidad | Descripción | Campos |
| Section | Sección de la carta/menú (Entrantes, Principal, Postres, Bebidas, etc) | id, title, title_ja (opcional: título en japonés, p. ej. ラーメン), order (entero: posición de la sección en la carta) |
| Dish | Plato/Bebida/Postre del menú (Tonkotsu Ramen, HighBall, Tiramisú, etc) | id, section_id, name, description (optional), price, spiciness (entero de 0 a 3: número de guindillas), order (entero: posición del plato dentro de su sección), active (booleano: activo o desactivado; activo por defecto), is_new (booleano: marcado como nuevo; no por defecto), allergens (texto: lista de los alérgenos del plato; ninguno por defecto) |

## Análisis de requisitos funcionales
CL1. El sistema mostrará la carta/menú del restaurante
    CL1.1. El sistema mostrará el logo del restaurante
    CL1.2. El sistema mostrará las secciones de la carta (entrantes, salteados, ramen, postres, bebidas, etc)
        CL1.2.1. El sistema mostrará los platos o items de su sección (Ramen de cerdo, salteado yakisoba, Brownie, etc)
        CL1.2.2. El sistema mostrará junto a cada plato tantos iconos de guindilla como indique su nivel de picante (de 0 a 3; ninguno si es 0)
        CL1.2.3. El sistema mostrará nombre, descripción y precio para todos los items de la sección
        CL1.2.4. El sistema permitirá al cliente minimizar o ampliar una sección de la carta
        CL1.2.5. El sistema mostrará el mensaje "Work In Progress..." en una sección vacía
        CL1.2.6. El sistema mostrará el título de cada sección centrado y, debajo, su título en japonés (si la sección lo tiene)
        CL1.2.7. El sistema mostrará solo los platos activos; los platos desactivados no aparecerán en la carta
        CL1.2.8. El sistema no mostrará una sección si todos sus platos están desactivados (una sección que no tiene ningún plato se muestra según CL1.2.5)
        CL1.2.9. El sistema mostrará una etiqueta "¡NUEVO!" a la derecha del título de los platos marcados como nuevos
        CL1.2.10. El sistema mostrará debajo de cada plato los símbolos de los alérgenos que contenga, solo de los que el cliente haya seleccionado (CL1.7)
    CL1.3. El sistema mostrará información de contacto y dirección al final de la carta
        CL1.3.1. El sistema mostrará la dirección del restaurante
        CL1.3.2. El sistema mostrará el enlace a la cuenta de Instagram del restaurante
        CL1.3.3. El sistema mostrará el número de teléfono del restaurante, con prefijo internacional (+34), como enlace para llamar
        CL1.3.4. El sistema mostrará un enlace al WhatsApp del restaurante, cuyo número es distinto del teléfono
        CL1.3.5. El sistema mostrará al final de la carta un aviso de copyright con el símbolo ©, el año y el nombre del restaurante (p. ej. "© 2026 Donburi Ramen Bar")
    CL1.4. El sistema permitirá al cliente cambiar el idioma de la carta
        CL1.4.1. El cliente podrá cambiar el idioma a Español, Inglés, Alemán, Francés y Portugués
        CL1.4.2. El botón para cambiar el idioma será visible en la parte superior de la web
    CL1.5. El sistema mostrará una carta vacía con el mensaje en el centro de la pantalla "Work In Progress..."
    CL1.7. El sistema permitirá al cliente indicar sus alergias para ver qué platos las contienen
        CL1.7.1. Al bajar hacia la carta, aparecerá arriba a la derecha un pequeño botón "Alérgenos" (no se mostrará si la carta está vacía)
        CL1.7.2. Al pulsar el botón se abrirá un menú desplegable con el texto "Indique los alérgenos que desea visualizar" y los 15 alérgenos con sus símbolos y nombres: gluten, crustáceos, huevos, pescado, cacahuetes, soja, lácteos, frutos de cáscara, apio, mostaza, sésamo, sulfitos, moluscos, altramuces y setas
        CL1.7.3. El cliente podrá seleccionar varias alergias, y la carta mostrará sus símbolos en los platos que las contengan. Si no hay ninguna seleccionada, no se mostrará ningún símbolo en los platos. El filtro no ocultará ningún plato
        CL1.7.4. El botón mostrará entre paréntesis el número de alergias seleccionadas (p. ej. "Alérgenos (2)"), o ninguno si no hay
    CL1.8. Al compartir el enlace de la web (p. ej. por WhatsApp), la previsualización mostrará el nombre del restaurante y su logo (el del panel de administración)
    CL1.9. La carta podrá aparecer en los resultados de los buscadores (p. ej. Google)
        CL1.9.1. La web tendrá un fichero robots.txt que permita rastrear la carta (incluidos los datos que carga, /api/menu), excluya el panel de administración e indique la dirección del sitemap
        CL1.9.2. La web tendrá un sitemap (sitemap.xml) con la dirección de la carta
        CL1.9.3. La página indicará como dirección canónica https://donburi-ramen-bar.com/, para que la dirección de workers.dev no se indexe como una copia
        CL1.9.4. El título de la página será el nombre del restaurante, "Donburi Ramen Bar", y la descripción indicará el nombre, que es un ramen bar japonés y que está en Gijón
        CL1.9.5. La página incluirá datos estructurados de restaurante (schema.org Restaurant) con el nombre, la dirección, el teléfono, el tipo de cocina, la carta y el Instagram, legibles sin ejecutar la aplicación
        CL1.9.6. Los resultados de búsqueda podrán mostrar el nombre del restaurante como nombre del sitio (datos estructurados schema.org WebSite) y el icono de la web (favicon), que los buscadores podrán rastrear. El icono será el dibujo del logo (el cuenco con los palillos y el kanji 丼 en su rojo original), sin las letras "DONBURI RAMEN", sobre un círculo de color pergamino para que se vea también sobre fondos oscuros, en formato cuadrado
AD1. El sistema permitirá al administrador modificar la web de la carta
    AD1.1. El sistema permitirá al administrador gestionar las secciones de la carta
        AD1.1.1. El sistema permitirá al administrador añadir una nueva sección
            AD1.1.1.1. El sistema requerirá al administrador un nombre para crear la nueva sección
                AD1.1.1.1.1. El nombre de la sección no debe existir todavía en la carta
            AD1.1.1.2. El sistema permitirá al administrador indicar, de forma opcional, el nombre de la sección en japonés
        AD1.1.2. El sistema permitirá al administrador editar una sección
            AD1.1.2.1. El administrador podrá editar el nombre de la sección
            AD1.1.2.2. El administrador podrá gestionar los platos/items de la sección
                AD1.1.2.2.1. El administrador podrá añadir un nuevo plato/item a la sección
                    AD1.1.2.2.1.1. El plato/item no debe tener el mismo nombre ("name") que otro de la misma sección
                    AD1.1.2.2.1.2. El sistema le requerirá al administrador los siguientes campos para añadir el plato/item
                        AD1.1.2.2.1.2.1. Name
                        AD1.1.2.2.1.2.2. Description (optional)
                        AD1.1.2.2.1.2.3. Price
                        AD1.1.2.2.1.2.4. Spiciness: nivel de picante (0, 1, 2 o 3 guindillas)
                        AD1.1.2.2.1.2.5. Is_new (optional): marcado como nuevo (AD1.1.2.2.6)
                        AD1.1.2.2.1.2.6. Allergens (optional): alérgenos (AD1.1.2.2.7)
                AD1.1.2.2.2. El administrador podrá modificar un plato/item de la sección   
                    AD1.1.2.2.2.1. El sistema permitirá modificar los siguientes campos de un plato/item
                        AD1.1.2.2.2.1.1. Name
                        AD1.1.2.2.2.1.2. Description (optional)
                        AD1.1.2.2.2.1.3. Price
                        AD1.1.2.2.2.1.4. Spiciness: nivel de picante (0, 1, 2 o 3 guindillas)
                AD1.1.2.2.3. El administrador podrá eliminar un plato/item de la sección   
                AD1.1.2.2.4. El administrador podrá ordenar los platos/items dentro de su sección
                    AD1.1.2.2.4.1. El administrador podrá arrastrar los platos/items para ordenarlos, igual que las secciones
                AD1.1.2.2.5. El administrador podrá activar y desactivar un plato/item
                    AD1.1.2.2.5.1. El estado se cambiará con un botón deslizable en cada plato/item del panel de administración
                    AD1.1.2.2.5.2. El panel de administración mostrará todos los platos/items, e indicará cuáles están desactivados
                AD1.1.2.2.6. El administrador podrá marcar y desmarcar un plato/item como nuevo, con un botón que estará solo en los menús de creación y de edición del plato/item
                AD1.1.2.2.7. El administrador podrá añadir y quitar alérgenos a un plato/item
                    AD1.1.2.2.7.1. El botón "+ Añadir alérgenos", que estará solo en los menús de creación y de edición del plato/item, desplegará un menú con todos los alérgenos y sus símbolos
                    AD1.1.2.2.7.2. Al pulsar un alérgeno del menú, se añadirá al plato/item; al pulsarlo de nuevo, se quitará. Los cambios se aplicarán al crear el plato/item o al guardar la edición
                    AD1.1.2.2.7.3. El panel de administración mostrará los símbolos de los alérgenos añadidos debajo del plato/item
            AD1.1.2.3. El administrador podrá editar el nombre en japonés de la sección
        AD1.1.3. El sistema permitirá al administrador eliminar una sección
            AD1.1.3.1. El sistema requerirá confirmación al administrador para eliminar la sección
            AD1.1.3.2. El sistema eliminará todos los platos asociados a la sección
        AD1.1.4. El sistema permitirá al administrador ordenar las secciones en la carta
            AD1.1.4.1. El administrador podrá arrastrar las secciones para ordenarlas
    AD1.2. El sistema requerirá al administrador autenticarse con Cloudflare Access
        AD1.2.1. El sistema rechazará las peticiones que modifican la carta (crear, editar, borrar y ordenar) si proceden de otra web o si su contenido no se envía como JSON, para que una web externa no pueda modificar la carta aprovechando la sesión iniciada del administrador (CSRF)

## Plan de pruebas
### Pruebas de integración con Selenium
| ID   | Descripción | Resultado esperado |
| PIC1 | El cliente accede a la página principal y visualiza una carta vacía | Se muestra el mensaje de carta vacía |
| PIC2 | El cliente accede a la página principal y visualiza una carta con dos secciones: una con tres platos y otra vacía | Se muestra la sección con tres platos y la sección vacía con el mensaje de sección vacía |
| PIC3 | El cliente accede a la página principal y accede al enlace de Instagram | La página redirige al perfil de Instagram del restaurante |
| PIC4 | El cliente visualiza una carta con platos que contienen alérgenos, sin marcar ninguno en el filtro | No se muestra ningún icono de alérgeno en los platos |
| PIC5 | El cliente baja a la carta, pulsa el botón "Alérgenos" y selecciona varias alergias; después las deselecciona | El botón aparece arriba a la derecha al bajar a la carta. Al principio no se muestra ningún símbolo en los platos. Al seleccionar alergias, sus símbolos aparecen en los platos que las contienen, y todos los platos siguen mostrándose. El botón indica cuántas alergias hay seleccionadas. Al deseleccionarlas, los símbolos desaparecen |
| PIC6 | El cliente marca el alérgeno Gluten en el filtro | Aparece el icono de Gluten en todos los platos que lo contienen, y solo en ellos. No aparecen otros iconos ni se oculta ningún plato |
| PIC7 | Un buscador lee la página principal, robots.txt y sitemap.xml sin ejecutar la aplicación | robots.txt permite rastrear la carta y /api/menu, excluye /admin e indica el sitemap; el sitemap contiene la dirección de la carta; la página tiene la dirección canónica, el título "Donburi Ramen Bar" y la descripción con el nombre, "ramen" y "Gijón", los datos estructurados del restaurante coinciden con los datos de contacto de la web y el nombre del sitio es el del restaurante; el favicon está enlazado y no lleva la cabecera que impide indexarlo, a diferencia del resto de imágenes |
| PIA1 | El administrador añade una sección nueva a la carta | La sección se añade correctamente y se visualiza con el mensaje de sección vacía |
| PIA2 | El administrador intenta añadir una sección con nombre existente | Se muestra un mensaje de error que explica que la sección ya existe |
| PIA3 | El administrador elimina una sección existente con platos | La sección se borra y todos los platos que contenía también. Ya no se visualizan en la carta ni la sección ni los platos |
| PIA4 | El administrador modifica una sección existente con platos para editar el título | La sección se visualiza en la carta con el nuevo título y conserva los platos que tenía |
| PIA5 | El administrador elimina un plato existente de una sección, añade uno nuevo y edita el nombre de otro | La sección se visualiza en la carta con todos los cambios |
| PIA6 | El administrador intenta editar el nombre de un plato y pone un nombre que ya existe | La aplicación informa con un error y el mensaje que dice que el plato/item ya existe y la carta no recibe ninguna actualización |
| PIA7 | El administrador intenta añadir un plato con un nombre que ya existe | La aplicación informa con un error y el mensaje que dice que el plato/item ya existe y la carta no recibe ninguna actualización |
| PIA8 | El administrador edita un plato de una sección y le asigna un nivel de picante de 2 | El plato en la carta se visualiza con dos iconos de guindilla al lado |
| PIA9 | El administrador arrastra un plato de una sección con tres platos para cambiar su orden | La sección se visualiza en la carta con los platos en el nuevo orden, que se mantiene al recargar la página, y el resto de secciones no cambia |
| PIA10 | Una sección tiene platos activos y platos desactivados | En la carta solo se muestran los platos activos de la sección. En el panel se ven todos |
| PIA11 | El administrador marca un plato como desactivado y después lo vuelve a marcar como activo | Al desactivarlo, el plato deja de mostrarse en la carta. Al activarlo, vuelve a mostrarse |
| PIA12 | El administrador marca todos los platos de una sección como desactivados | En la carta no se muestran ni la sección ni ninguno de sus platos. El resto de secciones no cambia |
| PIA13 | El administrador marca un plato como nuevo en su menú de edición y después lo desmarca | Al marcarlo, la etiqueta "¡NUEVO!" aparece en la carta a la derecha del título de ese plato. Al desmarcarlo, desaparece. El botón del panel es azul al marcarlo y marrón grisáceo al desmarcarlo |
| PIA14 | El administrador añade dos alérgenos a un plato con el botón "Añadir alérgenos" de su menú de edición y después quita uno | Los símbolos aparecen debajo del plato en el panel y, al seleccionar esos alérgenos en el filtro, en la carta. Al quitar uno, deja de mostrarse. El resto de platos no cambia |
| PIA15 | El administrador crea un plato marcado como nuevo y con dos alérgenos desde el menú de creación | El plato se visualiza en la carta con la etiqueta "¡NUEVO!", y el panel muestra sus alérgenos. Al marcar uno de ellos en el filtro de la carta, aparece su icono en el plato. El resto de platos no cambia |
| PIA16 | Mientras el administrador tiene la sesión iniciada, una web externa intenta crear una sección y un plato enviando un formulario, y crear, editar y borrar mediante peticiones de JavaScript | Todas las peticiones se rechazan y la carta no cambia |

## Diseño de interfaz
Los botones de editar y borrar secciones y platos serán símbolos de lápiz y papelera, respectivamente.
Los botones para arrastrar secciones y platos no tendrán borde, y los de los platos serán más pequeños que los de las secciones.
La etiqueta de plato nuevo será un rectángulo azul pequeño, con las esquinas redondeadas y el texto "¡NUEVO!" en blanco.
El botón para marcar un plato como nuevo será el contorno de un rectángulo con las esquinas redondeadas y el texto "NUEVO" en el interior: azul si el plato está marcado como nuevo y marrón grisáceo claro si no lo está. Estará en los menús de creación y de edición del plato. El botón deslizante para activar o desactivar el plato estará a la izquierda del botón de editar.
Los símbolos de alérgenos serán dibujos propios de línea fina dentro de un círculo, uno por cada alérgeno, con todas sus líneas (el círculo y el dibujo interior) de un color pastel distinto para cada uno, sin relleno. En la carta serán algo más pequeños que en el panel de administración.
Las secciones se mostrarán centradas: el título de la sección y, debajo, su título en japonés (con caracteres japoneses).
La minimización de las secciones se hará pulsando en un icono '-', y la expansión de las secciones con un icono '+' localizado arriba a la izquierda de la sección, sin estar dentro de un círculo o figura
Al minimizar o maximizar una sección, habrá una transición suave
Habrá una separación amplia entre secciones, a ambos lados de la línea que las divide
La tipografía para la carta será Shippori Mincho
Para facilitar la lectura, los nombres y precios de los platos irán en negrita, y las descripciones en un marrón oscuro y con trazo grueso
Para facilitar la lectura, las secciones y los platos se mostrarán sobre un fondo de color pergamino, decorado con flores de cerezo dibujadas en línea fina (fine line) de color rojo pastel claro, dispersas y sutiles para no dificultar la lectura; el patrón de ondas (seigaiha), con ondas grandes y suaves, quedará en la portada y, en pantallas anchas, en los márgenes alrededor de la carta. El fondo de la carta tendrá las cuatro esquinas algo redondeadas y una pequeña separación con el pie de página.
Los enlaces de WhatsApp e Instagram serán los iconos de las aplicaciones correspondientes.
Los precios estarán separados del plato por una línea continua fina tipo _
El logo del restaurante se desvanecerá hacia arriba al deslizar para bajar por la página, y volverá a aparecer con una transición al deslizar para subir por la página. Al subir por la página, el tamaño del header será más reducido y el logo no tendrá el texto de la parte inferior.
Al abrir la carta, aparecerán el header y la ilustración, dividida en dos partes: el pulpo con el cuenco, centrado y ampliado al máximo posible sin tapar el texto "Carta" ni llegar al marco del header, y las letras japonesas pegadas a la derecha del dibujo, lo más grandes posible sin pisar el dibujo ni el header. En la parte de abajo habrá una flecha tipo > (no ->) que apunte hacia abajo y haga una pequeña animación de movimiento, indicando que hay que bajar por la web para llegar a la carta. Encima de la flecha pondrá "Carta"

## Protección de la propiedad intelectual
La ilustración del pulpo y los logotipos del restaurante están protegidos por derechos de autor.
- Las dos partes de la ilustración (el pulpo con el cuenco y las letras japonesas) se publicarán como imágenes WebP a la resolución necesaria para la pantalla, no en formato vectorial, para que la copia descargable no sirva para imprimirla a gran tamaño. El original vectorial no se publicará en la web ni en el repositorio.
- La imagen de la previsualización al compartir el enlace (CL1.8) será un JPG de 1200×630 píxeles con el logo sobre fondo pergamino, con los mismos metadatos de copyright y la misma cabecera que el resto de imágenes.
- Las imágenes publicadas llevarán incrustados metadatos de copyright (XMP: titular, derechos reservados y condiciones de uso).
- La web indicará a los buscadores que no indexen el pulpo ni los logotipos: etiqueta `noimageindex` en la página y cabecera `X-Robots-Tag: noindex, noimageindex` en los archivos de imagen, salvo el icono de la web (favicon), que los buscadores deben poder rastrear para mostrarlo (CL1.9.6) y que, por tanto, podrá aparecer en sus resultados.
- El aviso de copyright del pie de página se describe en CL1.3.5.
