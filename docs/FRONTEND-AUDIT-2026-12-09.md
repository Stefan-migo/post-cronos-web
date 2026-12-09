# Auditoría del frontend — 9 de diciembre de 2026

El frontend arranca y permite revisar la estructura acordada. La composición oscura, la tipografía y las tarjetas mantienen una dirección consistente. Requiere ajustes de interacción y una segunda pasada visual con fotografías y casco definitivos antes de considerarlo terminado.

## Alcance y método

- Servidor Next.js en `http://127.0.0.1:3000`, `CONTENT_SOURCE=local`, sin activar fixtures ni conectar servicios externos.
- Revisión visual en Microsoft Edge: escritorio (ventana de 1920 × 1032, incluido navegador) y emulación iPhone 16 Pro Max de 440 × 956 CSS px.
- Recorrido por inicio, muestra/salas, Escuadrona, newsletter y contacto. Giro de tarjeta probado por clic y conservación de tamaño comprobada en ambas vistas.
- Inspección de componentes de hero, navegación, tarjetas y galería para explicar los comportamientos observados y señalar riesgos pendientes.
- Sin cambios al código de la aplicación. No se enviaron formularios ni correos, ni se verificaron integraciones, accesibilidad completa, dispositivos físicos o métricas de rendimiento.

## Correcciones prioritarias

### F-01 · La luz no sigue continuamente al casco y la marca · prioridad alta

Evidencia de código: `src/components/hero/hero-scene.tsx:53`. La función `measure` actualiza las coordenadas del haz al montar o redimensionar; la traslación del casco usa otro bucle y no actualiza el haz. Las animaciones CSS tampoco cambian el tamaño observado por `ResizeObserver`.

Consecuencia: la escena no mantiene de forma fiable la unión del haz con el visor ni su destino en la marca durante flotación y repulsión. Incumple una interacción central del concepto aprobado.

Acción: coordinar posiciones y luz desde una misma fuente de movimiento, incluyendo las transformaciones de flotación. Evitar re-renderizar toda la escena innecesariamente en cada frame. Pausar el trabajo cuando no sea visible y respetar movimiento reducido.

Aceptación: en escritorio y móvil, seguir visualmente el origen del haz durante varios ciclos y al desplazar el mouse; debe permanecer unido al visor y apuntar a la marca después de resize.

### F-02 · El menú móvil permanece abierto tras navegar · prioridad media

Reproducido visualmente: abrir Menú → La muestra. La página desplaza correctamente al ancla, pero el desplegable tapa el destino. También permanece abierto al entrar a Newsletter y Contacto.

Referencia: `src/components/layout/site-header.tsx:45`. El `details` no se cierra al seleccionar enlaces ni al cambiar de ruta.

Acción: cerrar tras selección, contemplar Escape y gestionar foco coherente con la navegación. Conservar el comportamiento accesible del botón de apertura.

Aceptación: al navegar por enlace interno o página, el destino queda despejado y el menú se puede reabrir con toque y teclado.

### F-03 · Notas de desarrollo dentro del contenido público · prioridad media

Observado en muestra: el aviso «Datos a confirmar» muestra `docs/content-models.md`, `visitInfo` y explicaciones destinadas al equipo. Escuadrona y el archivo vacío también explican reglas internas del sistema.

Referencias: `src/app/page.tsx:127`, `src/app/escuadrona/page.tsx` y componente de listado de ediciones.

Acción: mantener trazabilidad y pendientes en documentación o en un modo de revisión explícito. Para visitantes, redactar estados editoriales breves. Si fecha/sede no están confirmadas, su presentación debe reflejarlo en el propio dato o permanecer oculta.

Aceptación: ninguna ruta pública muestra paths, nombres de campos o explicaciones de implementación. Los pendientes siguen visibles para quienes revisan mediante un mecanismo separado.

### F-04 · La cara frontal sigue disponible al abrir el reverso · prioridad media, inspección de código

Referencia: `src/components/team/team-card.tsx:76`. El reverso usa `aria-hidden` e `inert` cuando está cerrado, pero el botón frontal permanece en el árbol accesible y el recorrido de foco cuando está girado. `backface-visibility` solo modifica su representación visual.

Acción: hacer inactiva la cara oculta y gestionar el foco al abrir/cerrar, incluyendo el cierre por Escape y al abrir otra tarjeta.

Aceptación pendiente de prueba específica: Tab nunca enfoca la cara invisible; al cerrar se recupera un foco visible apropiado. Revisar también con lector de pantalla.

### F-05 · Galería con etiqueta ARIA sin destino y movimiento diferente de la referencia · prioridad media/baja, inspección de código

Referencia: `src/components/gallery/process-gallery.tsx:32`. En estados de una o varias fotos, `aria-labelledby="process-title"` apunta a un ID ausente en el encabezado compartido. El estado vacío sí lo define.

Además, el cambio de `active` reemplaza las tres figuras, en lugar de trasladar una pista continua. No acredita todavía el efecto fluido del Flex Carousel acordado.

Acción: corregir el ID y verificar la transición con imágenes reales o fixtures identificadas. Si se conserva una adaptación simplificada, acordarla visualmente. No se evaluó el estado con fotografías en esta sesión porque la galería local está vacía.

## Ajustes de dirección visual

| Área | Observación | Siguiente ajuste |
|---|---|---|
| Hero | Se reconoce el concepto, pero el casco dibujado y las estrellas dispersas se alejan del material de referencia | Integrar casco recortado, textura espacial y halo más envolvente; revisar de nuevo la composición |
| Hero escritorio | Marca arriba y mensaje/acciones muy abajo, con una gran zona central vacía; la escena supera el área visible inicial por la altura adicional del header | Revisar altura disponible, balance de la escena y visibilidad de acciones en pantallas menos altas |
| Símbolo del hero | Contorno muy dominante por tamaño, con tratamiento distinto del símbolo lleno de la referencia | Validar con la diseñadora el recurso y la opacidad finales |
| Salas | Tres tarjetas solo textuales; falta la dimensión visual del recorrido | Incorporar imágenes aprobadas y plano; el markup actual no renderiza las imágenes de las salas |
| Salas | Se muestran slugs técnicos como `LA-TIENDA-DE-LOS-DESEOS` junto a nombres ya visibles | Retirar esa duplicación y mantener número/nombre editorial |
| Escuadrona | Masonry de tres columnas y flip estable comprobados; iniciales ocupan el lugar de los retratos | Repetir auditoría con retratos, nombres largos y statements cercanos al límite |
| Escuadrona móvil | Una columna, tarjetas con altura limitada; navegación larga para 17 perfiles | Evaluar ritmo con fotografías antes de decidir si reducir altura o cambiar densidad |
| Hora French | La ausencia de retrato deja un gran bloque vacío | Incorporar imagen aprobada o condensar temporalmente la composición |
| Formularios | Campos y botones se adaptan a 440 px sin desbordes visibles en las vistas recorridas | Validar mensajes de error, estados de carga y éxito cuando las integraciones estén listas |

## Aspectos que funcionan en la revisión

- Rutas principales y navegación entre ellas operativas.
- Jerarquía tipográfica y espaciado consistentes en las vistas recorridas.
- Anclas de muestra/contacto desplazan al contenido con separación del header.
- Masonry con distintas proporciones; giro conserva tamaño y no reordena columnas.
- Formulario de suscripción y contacto legibles en móvil.
- Ausencia de contenido no aprobado identificada mediante placeholders; falta ajustar su presentación pública.

## Límites de la evidencia

Verificación automatizada adicional: `npm run typecheck` terminó correctamente; `npm test` pasó sus 62 pruebas en 8 archivos. Estas pruebas no sustituyen la revisión visual ni acreditan las interacciones pendientes señaladas arriba. No se ejecutó build de producción ni auditoría de dependencias en esta revisión del frontend.

El navegador mostró un aviso de hidratación con atributos `bis_skin_checked` añadidos al DOM y una integración de extensión. Es compatible con interferencia de extensiones; no se atribuye como defecto de la aplicación sin reproducirlo en un perfil limpio.

No se verificaron por navegador las ediciones individuales, la galería con fotos, la preferencia de movimiento reducido, el teclado completo, los envíos reales ni la integración HandCode. El estado vacío del newsletter no permite evaluar su diseño editorial final.

## Orden sugerido de corrección

1. Luz coordinada con el movimiento, cierre del menú y foco de las tarjetas.
2. Separación de notas internas y contenido público; corrección ARIA de la galería.
3. Recursos reales del hero, salas, Hora French y equipo.
4. Auditoría visual con contenido representativo, galería y ediciones; luego revisión de accesibilidad y rendimiento con evidencia específica.
