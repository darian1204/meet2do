-- Datos de prueba: planta de moldeo por inyeccion, juntas de arranque de turno.
-- Equipo ficticio: org_demo. Cambiarlo por el org_id real de Clerk para verlo en el dashboard.
-- Se carga despues de las migraciones. Borra y recrea solo los datos de org_demo.

delete from public.juntas where equipo_id = 'org_demo';
delete from public.integrantes where equipo_id = 'org_demo';

insert into public.integrantes (equipo_id, nombre, rol) values
  ('org_demo', 'Ana',    'Supervisora turno A'),
  ('org_demo', 'Luis',   'Tecnico de mantenimiento'),
  ('org_demo', 'Carla',  'Ingeniera de calidad'),
  ('org_demo', 'Pedro',  'Supervisor turno B'),
  ('org_demo', 'Sofia',  'Almacen / materiales'),
  ('org_demo', 'Jorge',  'Seguridad e higiene');

-- Junta 1: hace 2 dias, turno A
with j as (
  insert into public.juntas (equipo_id, titulo, fuente, estado, turno, area, transcripcion, resumen, creado_por, creado_en)
  values (
    'org_demo', 'Arranque turno A - Moldeo', 'audio', 'lista', 'A', 'Moldeo',
    'Ana: Buenos dias. Ayer la maquina 4 tuvo 40 minutos de downtime por el molde. Luis, revisas el molde antes de las 10?
Luis: Si, yo lo reviso. Tambien falta resina para la linea 3.
Ana: Sofia que surta la resina hoy. Carla, el scrap de la linea 3 subio a 4 por ciento.
Carla: Lo reviso con el primer articulo.',
    'La maquina 4 tuvo 40 minutos de paro por el molde. Falta resina en la linea 3 y el scrap subio a 4%. Se asigno revision del molde, surtido de resina y analisis de scrap.',
    'user_demo', now() - interval '2 days'
  )
  returning id
)
insert into public.pendientes (junta_id, equipo_id, descripcion, responsable, fecha_limite, categoria, prioridad, linea, maquina, estado)
select id, 'org_demo', d, r, f, c, pr, l, m, e from j,
  (values
    ('Revisar el molde de la maquina 4',          'Luis',  current_date - 2, 'mantenimiento', 'alta',  'Linea 3', 'Maquina 4', 'cerrado'),
    ('Surtir resina a la linea 3',                'Sofia', current_date - 2, 'materiales',    'alta',  'Linea 3', null,        'cerrado'),
    ('Analizar scrap de 4% con primer articulo',  'Carla', current_date - 1, 'calidad',       'media', 'Linea 3', null,        'abierto')
  ) as p(d, r, f, c, pr, l, m, e);

-- Junta 2: ayer, turno B
with j as (
  insert into public.juntas (equipo_id, titulo, fuente, estado, turno, area, transcripcion, resumen, creado_por, creado_en)
  values (
    'org_demo', 'Arranque turno B - Moldeo', 'audio', 'lista', 'B', 'Moldeo',
    'Pedro: La maquina 4 otra vez se paro, ahora por temperatura. Que Luis la vea manana temprano.
Pedro: Y hay aceite en el pasillo de la prensa 2, que Jorge lo reporte hoy.',
    'La maquina 4 volvio a pararse, ahora por temperatura. Se detecto aceite en el pasillo de la prensa 2 (riesgo de seguridad).',
    'user_demo', now() - interval '1 day'
  )
  returning id
)
insert into public.pendientes (junta_id, equipo_id, descripcion, responsable, fecha_limite, categoria, prioridad, linea, maquina, estado)
select id, 'org_demo', d, r, f, c, pr, l, m, e from j,
  (values
    ('Revisar temperatura de la maquina 4',                  'Luis',  current_date,     'mantenimiento', 'alta', 'Linea 3', 'Maquina 4', 'abierto'),
    ('Reportar y limpiar aceite en pasillo de la prensa 2',  'Jorge', current_date - 1, 'seguridad',     'alta', null,      'Prensa 2',  'abierto')
  ) as p(d, r, f, c, pr, l, m, e);

-- Junta 3: hoy, turno A
with j as (
  insert into public.juntas (equipo_id, titulo, fuente, estado, turno, area, transcripcion, resumen, creado_por, creado_en)
  values (
    'org_demo', 'Arranque turno A - Moldeo', 'audio', 'lista', 'A', 'Moldeo',
    'Ana: La maquina 4 sigue con rebaba en las piezas. Carla, pon en cuarentena el lote de ayer.
Carla: Va. Y que Roberto de ingenieria revise los parametros de la 4.',
    'La maquina 4 sigue produciendo piezas con rebaba. Se pone en cuarentena el lote de ayer y se pide a ingenieria revisar parametros.',
    'user_demo', now() - interval '1 hour'
  )
  returning id
)
insert into public.pendientes (junta_id, equipo_id, descripcion, responsable, fecha_limite, categoria, prioridad, linea, maquina, estado)
select id, 'org_demo', d, r, f, c, pr, l, m, e from j,
  (values
    ('Poner en cuarentena el lote de ayer de la maquina 4', 'Carla',   current_date,     'calidad',    'alta',  'Linea 3', 'Maquina 4', 'abierto'),
    ('Revisar parametros de proceso de la maquina 4',       'Roberto', current_date + 1, 'produccion', 'media', 'Linea 3', 'Maquina 4', 'abierto')
  ) as p(d, r, f, c, pr, l, m, e);

-- Junta en proceso (para ver el estado en el dashboard)
insert into public.juntas (equipo_id, titulo, fuente, estado, turno, area, creado_por)
values ('org_demo', 'Arranque turno C - Ensamble', 'audio', 'transcribiendo', 'C', 'Ensamble', 'user_demo');
