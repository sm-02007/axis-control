# AXIS Control --- Documento maestro del proyecto

**Versión:** 1.0\
**Fecha de actualización:** 26/12/2026\
**Estado:** Documento de referencia para continuar el desarrollo con
Claude.

> Este documento reúne las decisiones confirmadas y el estado conocido
> del proyecto. No debe interpretarse una propuesta como una tarea ya
> implementada. Cuando algo figure como pendiente o no confirmado, debe
> verificarse antes de actuar.

------------------------------------------------------------------------

## 1. Propósito y visión

**AXIS 3D** es un emprendimiento orientado inicialmente a impresión 3D,
diseño y modelado básico, repuestos cuando exista un modelo disponible y
prototipado, incluyendo carcasas para electrónica.

A largo plazo podrá ampliarse hacia electrónica, domótica, robótica,
sensores y automatización.

**AXIS Control** es el sistema interno para administrar el
emprendimiento. No es un e-commerce ni un portal para clientes. El
sistema debe ayudar a gestionar las operaciones del negocio sin
convertirse en un ERP sobredimensionado.

### Principios de desarrollo

1.  Construir primero un MVP funcional.
2.  Implementar solamente funcionalidades que tengan una necesidad
    concreta.
3.  Mantener una arquitectura simple, modular y mantenible.
4.  No agregar tecnologías o capas por moda o por anticipación.
5.  Trabajar en pasos pequeños, verificables y reversibles.
6.  No avanzar a la siguiente tarea si la actual no está probada.
7.  No modificar archivos sin inspeccionar antes su contenido y entender
    el impacto.
8.  No afirmar que algo funciona si no se ejecutaron las pruebas
    correspondientes.
9.  Si aparece un error, detenerse y resolverlo antes de continuar.
10. Explicar las decisiones técnicas en lenguaje claro, sin ocultar
    riesgos.

------------------------------------------------------------------------

## 2. Identidad visual oficial

Usar exclusivamente esta paleta como identidad visual vigente:

  -----------------------------------------------------------------------
  Nombre            HEX               RGB               Uso
  ----------------- ----------------- ----------------- -----------------
  Obsidiana Morada  `#241B35`         `36, 27, 53`      Fondos oscuros y
                                                        tipografía
                                                        principal

  Lavanda Nodo      `#A855F7`         `168, 85, 247`    Acentos, iconos y
                                                        detalles

  Púrpura Axis      `#6D28D9`         `109, 40, 217`    Color primario,
                                                        botones, enlaces
                                                        y CTA

  Lila Niebla       `#F5F3FF`         `245, 243, 255`   Fondos de
                                                        interfaz y
                                                        descanso visual
  -----------------------------------------------------------------------

Tokens CSS de referencia:

``` css
:root {
  --axis-obsidiana: #241B35;
  --axis-lavanda: #A855F7;
  --axis-purple: #6D28D9;
  --axis-neblina: #F5F3FF;

  --color-background: var(--axis-neblina);
  --color-sidebar: var(--axis-obsidiana);
  --color-primary: var(--axis-purple);
  --color-accent: var(--axis-lavanda);
}
```

**Importante:** se propuso un estilo híbrido entre moderno/minimalista,
tecnológico-industrial y premium/elegante, pero el usuario todavía no
confirmó formalmente esa elección. No tratarla como decisión cerrada.

------------------------------------------------------------------------

## 3. Alcance funcional y reglas de negocio

### 3.1 Operación inicial

El negocio ofrecerá inicialmente:

-   Impresión 3D.
-   Diseño y modelado 3D básico.
-   Repuestos cuando exista un modelo disponible.
-   Prototipado, por ejemplo carcasas para electrónica.

El catálogo público y las consultas por WhatsApp forman parte de la
presencia comercial, pero **AXIS Control sigue siendo una aplicación
administrativa interna**. Si más adelante se desarrolla un catálogo
público, debe mantenerse separado del frontend administrativo y
comunicarse mediante una API controlada, compartiendo backend/base de
datos solo de forma deliberada y segura.

### 3.2 Clientes

-   Registrar nombre y al menos un medio de contacto.
-   Minimizar la cantidad de datos personales almacenados.
-   Evitar guardar direcciones particulares salvo que exista una
    necesidad operativa real.
-   No recopilar información por si acaso.
-   La política de eliminación debe priorizar archivar; cuando
    corresponda, permitir anonimización o eliminación controlada.

### 3.3 Productos y pedidos

-   Productos de catálogo y trabajos personalizados deben poder
    gestionarse dentro del mismo sistema de pedidos.
-   Los pedidos personalizados pueden incluir requisitos y opciones de
    personalización.
-   Los estados deben ser predefinidos/controlados, no texto libre
    arbitrario.
-   La disponibilidad puede admitir pedidos por encargo.
-   Los tiempos de producción deben manejarse como estimaciones.
-   Las solicitudes deben poder gestionarse de forma ordenada.
-   No implementar carrito ni checkout de e-commerce en AXIS Control.

### 3.4 Impresión y materiales

-   Gestionar rollos de filamento con foto y peso restante.
-   El peso restante puede actualizarse mediante registros de impresión
    y correcciones manuales.
-   Materiales iniciales previstos: PLA y PETG.
-   TPU 95A se contempla para una etapa posterior.
-   ABS/ASA solamente cuando la impresora tenga las modificaciones
    necesarias.
-   Los cálculos de costos deben conservar los parámetros utilizados
    históricamente.
-   No asumir que una impresión se completó correctamente solo porque
    fue iniciada: debe existir un registro de resultado cuando se
    implemente ese módulo.

### 3.5 Pagos y caja

-   Registrar pagos y confirmarlos manualmente una vez verificados.
-   La confirmación de un pago debe generar el movimiento de caja
    correspondiente.
-   Cuentas iniciales previstas: efectivo, banco y Mercado Pago.
-   Medios de pago contemplados: transferencia, débito, efectivo y
    Mercado Pago.
-   Crédito: solamente contra entrega y si el usuario lo autoriza
    expresamente.
-   Mercado Libre se gestiona manualmente por ahora; no integrar API de
    Mercado Libre en el MVP.

### 3.6 Entregas

-   Entrega local gratuita en el pueblo.
-   No almacenar direcciones de clientes salvo que una función concreta
    lo requiera.

------------------------------------------------------------------------

## 4. Arquitectura técnica confirmada

### 4.1 Enfoque

-   Monolito modular.
-   Frontend y backend separados dentro de un mismo repositorio.
-   API REST.
-   PostgreSQL como base de datos.
-   Sin microservicios.

### 4.2 Stack

  Capa                   Tecnología
  ---------------------- ---------------------------------
  Frontend               React + Vite + TypeScript + CSS
  Backend                Node.js + Express + TypeScript
  Base de datos          PostgreSQL 17
  API                    REST
  Control de versiones   Git
  Paquetes               npm
  Servidor web/proxy     Nginx
  Producción             Debian 13
  HTTPS                  Let's Encrypt
  DNS/proxy externo      Cloudflare

No incorporar Docker, Redis, Kubernetes, microservicios u otras
tecnologías sin justificar una necesidad real y obtener aprobación.

### 4.3 Estructura inicial prevista

``` text
axis-control/
├── frontend/
├── backend/
├── .gitignore
└── README.md
```

La estructura puede evolucionar si existe una razón técnica concreta,
pero no debe complejizarse anticipadamente.

### 4.4 Entornos

-   Desarrollo en una computadora Windows.
-   Producción en un servidor Debian 13.
-   Se prevé un entorno de pruebas separado en el mismo Debian, con una
    base de datos distinta y datos ficticios.
-   Nunca copiar datos reales de producción al entorno de pruebas.
-   Las variables y secretos deben mantenerse fuera del repositorio.

------------------------------------------------------------------------

## 5. Infraestructura conocida

Servidor previsto para producción:

-   Debian 13.
-   CPU Pentium B950.
-   6 GB de RAM.
-   Administración headless.
-   SSH con autenticación por clave.
-   Cockpit en el puerto 9090.
-   WireGuard; dirección interna conocida del servidor: `10.0.0.1`.
-   Nginx.
-   PostgreSQL 17.
-   Node.js `v26.14.0` en Debian (sin verificar). Desarrollo usa `v24.18.0`: unificar antes de desplegar.
-   Dominio y DNS gestionados mediante Cloudflare.
-   Desarrollo local en Windows y despliegue en Debian.

La aplicación se alojará bajo `/var/www/axis` según el contexto de
infraestructura existente. Verificar el estado real del servidor antes
de cambiar configuraciones.

**No asumir** que todos los componentes están ya configurados para AXIS
Control solo porque estén instalados o se utilicen para otros servicios.

------------------------------------------------------------------------

## 6. Base de datos y acceso

Decisiones conocidas:

-   PostgreSQL 17.12 fue instalado y se informó que estaba funcionando.
-   Nombre previsto de la base: `axis`.
-   Esquema previsto: `public`.
-   Usuario de aplicación previsto: `axis_app`.
-   `axis_app` no debe ser superusuario.
-   Se planteó que `axis_app` sea propietario de la base durante la
    etapa inicial.
-   PostgreSQL debe escuchar únicamente en localhost en el servidor; no
    exponer el puerto 5432 a Internet.
-   El backend será el único componente de la aplicación que acceda
    directamente a PostgreSQL.

### Separación de privilegios

Para producción, evaluar y documentar una separación entre: - rol de
migraciones/administración del esquema; - rol de ejecución de la
aplicación con privilegios mínimos.

No introducir esa separación de manera improvisada ni dar por hecho que
ya está implementada. Para el entorno local inicial se había aceptado
avanzar con `axis_app` como usuario sin privilegios de superusuario,
sujeto a verificación.

### Migraciones

-   Mantener cambios de esquema versionados y reproducibles.
-   No modificar manualmente la base de forma que se pierda el historial
    de cambios.
-   Antes de ejecutar una migración, explicar qué modifica y cómo se
    verifica.
-   No borrar ni recrear bases de datos con información sin autorización
    explícita y backup comprobado.

------------------------------------------------------------------------

## 7. Seguridad

La seguridad es un requisito desde el principio, pero su implementación
debe ser proporcional a cada etapa.

### 7.1 Requisitos base

-   Contraseñas almacenadas mediante hash seguro; nunca texto plano.
-   Sesiones protegidas.
-   Cookies `HttpOnly`, `Secure` en producción y `SameSite`.
-   Protección CSRF cuando corresponda al esquema de autenticación.
-   Expiración por inactividad y duración máxima de sesión.
-   Autorización y permisos verificados en el backend, no solo ocultando
    botones en el frontend.
-   Validación de entradas en el backend.
-   Consultas SQL parametrizadas.
-   Protección contra XSS.
-   Headers de seguridad.
-   CORS restringido.
-   Rate limiting.
-   HTTPS en producción.
-   Secretos fuera de Git y con permisos restrictivos.
-   PostgreSQL no expuesto públicamente.
-   Archivos privados accesibles únicamente mediante backend autorizado.

### 7.2 Cuentas y roles

Roles previstos: - Administrador. - Ventas. - Producción.

Al inicio, el usuario tendrá una única cuenta con permisos de
administrador y acceso total a Ventas y Producción. No crear cuentas
ficticias innecesarias.

### 7.3 Segundo factor

-   TOTP obligatorio para la cuenta administradora antes de producción.
-   Se prevén 10 códigos de recuperación de un solo uso.
-   Recuperación excepcional desde Debian, con auditoría.
-   La clave TOTP debe almacenarse protegida; si se cifra, la clave de
    cifrado debe mantenerse separada de PostgreSQL y fuera del
    repositorio.
-   La configuración debe probarse antes de habilitarla como requisito
    de acceso.
-   Se decidió postergar la implementación de TOTP durante el desarrollo
    local para avanzar con el módulo Clientes, pero sigue siendo
    requisito antes del lanzamiento/producción.
-   No confundir postergar TOTP con postergar las protecciones básicas
    de contraseñas, sesiones y permisos.

### 7.4 Sesiones

Valores de referencia previamente considerados: - Administrador: 15
minutos de inactividad. - Ventas/Producción: 30 minutos de
inactividad. - Duración máxima: 12 horas.

Tratar estos valores como parámetros propuestos a confirmar al
implementar, no como configuración ya existente.

### 7.5 Recuperación y actividad sospechosa

-   Recuperación de contraseñas de Ventas/Producción mediante
    administrador.
-   Bloqueo progresivo de intentos fallidos.
-   Registrar operaciones importantes.
-   Alertar ante actividad sospechosa y permitir intervención
    administrativa.
-   Historial protegido: corregir mediante nuevos registros cuando sea
    importante conservar trazabilidad.

### 7.6 Archivos

Almacenamiento privado en el servidor Debian.

MVP de formatos previstos: - JPG. - PNG. - PDF.

STL y 3MF pueden incorporarse más adelante.

Validaciones necesarias: - Lista blanca de extensiones. - Verificación
del MIME y contenido real. - Límites de tamaño. - Nombres aleatorios
generados por el servidor. - Sin permisos de ejecución. - Acceso
mediante backend con autorización.

### 7.7 Infraestructura y backups

-   Firewall UFW/nftables con puertos mínimos.
-   Fail2ban.
-   Límites de tasa/conexiones en Nginx cuando corresponda.
-   SSH protegido.
-   HTTPS con renovación automática de Let's Encrypt.
-   Backups automáticos diarios.
-   Verificar que los backups puedan restaurarse; no basta con que el
    proceso de copia termine sin error.
-   Backups y auditoría básica deben estar listos antes de cargar datos
    reales en producción.
-   Monitoreo liviano de Nginx, PostgreSQL, aplicación, disco, backups,
    errores y accesos sospechosos. Considerar los recursos limitados del
    servidor.

------------------------------------------------------------------------

## 8. AXIS Costing

Decisiones conocidas del sistema de costos:

-   Electricidad: perfil por máquina (`profile_machine`).
-   Mercado Libre: API considerada para una etapa futura, no integrar
    ahora sin necesidad.
-   Multiplicadores: aplicar ambos mecanismos previstos (`both`).
-   Materiales: mantenerlos separados (`separate`).
-   Overhead/referencia: 30%.
-   Multiplicadores contemplados: 2, 2.5, 3, 3.5, 4 y 5, según volumen,
    venta minorista o productos clave.

Reglas: - Guardar los parámetros utilizados en cada cálculo/presupuesto
para conservar el histórico. - No recalcular presupuestos antiguos con
valores actuales. - Explicar las fórmulas antes de implementarlas. - No
inventar costos, tarifas o valores que el usuario no haya definido. -
Validar los cálculos con ejemplos manuales antes de darlos por
correctos.

------------------------------------------------------------------------

## 9. Roadmap

El orden general acordado es:

### Etapa 1 --- Fundamentos

-   Estructura del proyecto.
-   Frontend React/Vite/TypeScript.
-   Backend Express/TypeScript.
-   PostgreSQL y conexión.
-   Configuración de entornos.
-   Pantalla de login provisional.
-   Diagnóstico del entorno Windows.
-   Verificación de la configuración local y de la base.

### Etapa 2 --- Base del sistema

-   Navegación.
-   Autenticación segura.
-   Conexión a base de datos organizada.
-   Migraciones.
-   Permisos backend.
-   TOTP para administrador antes de producción.

### Etapa 3 --- Operación comercial

-   Clientes.
-   Productos.
-   Pedidos.
-   Trabajos personalizados.

### Etapa 4 --- Producción

-   Impresoras.
-   Filamentos.
-   Registros de impresión.
-   Control de calidad.

### Etapa 5 --- Costos

-   AXIS Costing.
-   Presupuestos.
-   Historial de parámetros.

### Etapa 6 --- Administración

-   Compras.
-   Proveedores.
-   Finanzas/caja.
-   Auditoría ampliada.
-   Backups y monitoreo.

**Ajuste de prioridad:** backups y auditoría básicos deben existir antes
de operar con datos reales en producción, aunque los módulos
administrativos avanzados puedan desarrollarse después.

No desarrollar todo el roadmap de una vez. Trabajar únicamente en la
etapa y tarea actual.

------------------------------------------------------------------------

## 10. Estado de trabajo al 26/12/2026

### Hecho y probado (Windows)
- PostgreSQL 17.12, base `axis`, usuario `axis_app`, solo localhost.
- Repositorio Git, frontend y backend.
- Migraciones (`npm run migrate`).
- Usuario administrador (`npm run create-admin`).
- Login, logout, sesiones, bloqueo de intentos y CSRF.
- Navegación y módulo Clientes (crear, editar, buscar, archivar).
- Productos (sin fotos) y Pedidos.
- Impresoras, filamentos y registros de impresión.
- Impresoras (con repuestos), filamentos, impresiones, configuración y calculadora con historial.
- Calculadora, guardar como producto, colores y color en pedidos.
- Usar un cálculo en un pedido.

### Pendiente antes de producción
- TOTP con 10 códigos de recuperación.
- Backups con restauración probada y auditoría básica.
- Límite por IP en Nginx.
- Evaluar roles separados para migraciones y aplicación.
- Verificar el servidor Debian (PostgreSQL, Node, Nginx).
- Fotos de productos.
- Usar un cálculo en un pedido.
- Varios rollos en Impresiones.
- Importar .gcode.
- Fotos de productos y rollos.
- (Se mantienen TOTP, backups, auditoría y Debian.)

### Siguiente paso
Varios rollos en Impresiones
## 11. Forma de trabajo obligatoria para Claude

Actuá como arquitecto de software y desarrollador senior, además de
mentor técnico. El usuario está aprendiendo y necesita instrucciones
simples, concretas y verificables.

Para cada tarea, seguí este procedimiento:

1.  **Objetivo:** explicar qué se va a conseguir y por qué hace falta
    ahora.
2.  **Estado actual:** inspeccionar archivos, base y configuración
    relevantes antes de asumir.
3.  **Plan:** enumerar los cambios propuestos.
4.  **Impacto:** indicar archivos que se crearán/modificarán, cambios de
    base de datos, dependencias nuevas, riesgos y posibilidad de
    reversión.
5.  **Autorización:** si el cambio es significativo, destructivo, afecta
    seguridad, datos, dependencias o infraestructura, esperar aprobación
    del usuario.
6.  **Implementación:** realizar cambios pequeños y enfocados.
7.  **Pruebas:** ejecutar pruebas reales y mostrar comandos/resultados
    relevantes.
8.  **Verificación:** explicar cómo el usuario puede comprobar el
    resultado.
9.  **Cierre:** indicar qué quedó hecho, qué quedó pendiente y cuál es
    el único siguiente paso recomendado.

### Reglas de trabajo

-   No pedir al usuario que vuelva a explicar decisiones que ya están
    documentadas aquí.
-   No volver a debatir decisiones confirmadas salvo que aparezca un
    problema técnico real.
-   Si una decisión está marcada como no confirmada, preguntar antes de
    convertirla en requisito.
-   No generar grandes cantidades de código de una sola vez.
-   No sobrescribir archivos existentes sin inspeccionarlos.
-   No ejecutar comandos destructivos sin explicar consecuencias y
    obtener aprobación.
-   No borrar bases, tablas, archivos, datos o configuraciones sin
    autorización explícita.
-   No instalar dependencias si la funcionalidad puede resolverse
    razonablemente con el stack existente.
-   No agregar tecnologías nuevas sin justificar su necesidad.
-   No implementar funcionalidades hipotéticas.
-   No avanzar automáticamente de una etapa a otra.
-   No afirmar que una prueba pasó si no fue ejecutada.
-   Si un comando falla, detenerse, explicar el error y resolverlo.
-   Mantener README y documentación técnica actualizados cuando cambie
    la forma de ejecutar, configurar o desplegar el sistema.
-   Mantener `.env.example` actualizado sin incluir secretos reales.
-   Nunca pedir que el usuario pegue contraseñas, tokens, claves
    privadas ni códigos de recuperación en el chat.
-   Los comandos deben indicar claramente si se ejecutan en Windows
    PowerShell o en Debian.
-   Antes de tocar producción, verificar backups, alcance y plan de
    reversión.

### Formato de cada respuesta

Usar este formato siempre que sea práctico:

``` text
## Objetivo
Qué vamos a conseguir.

## Estado actual
Qué comprobamos y qué falta.

## Plan
Cambios concretos.

## Archivos afectados
Archivos nuevos y modificados.

## Impacto y riesgos
Base de datos, dependencias, seguridad, infraestructura y reversión.

## Pasos
Comandos e instrucciones, indicando Windows o Debian.

## Verificación
Pruebas que se ejecutaron y resultado real.

## Resultado
Qué quedó terminado y qué sigue.
```

Si falta un dato esencial, hacer una sola pregunta concreta. No
convertir cada respuesta en un cuestionario.

------------------------------------------------------------------------

## 12. Instrucción inicial al cargar este documento

Antes de continuar:

1.  Leer este documento completo y tomarlo como referencia principal del
    proyecto.
2.  Resumir brevemente las decisiones confirmadas, las decisiones
    todavía no confirmadas y el estado de trabajo.
3.  Inspeccionar el estado real del repositorio y de la tarea actual
    antes de modificar nada.
4.  Retomar desde el "Siguiente paso" de la sección 10.
5.  No repetir tareas de infraestructura ya completadas; comprobarlas
    primero.
6.  Proponer el siguiente paso pequeño y esperar aprobación cuando
    corresponda.

**Objetivo general:** ayudar a construir AXIS Control de forma segura,
ordenada y sostenible, sin obligar al usuario a repetir constantemente
el contexto ni convertir el MVP en un sistema innecesariamente complejo.
