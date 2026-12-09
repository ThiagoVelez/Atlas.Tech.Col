-- La función /api/contact inserta con la clave secreta (rol service_role). En los proyectos
-- nuevos de Supabase las tablas creadas por SQL no dan permisos a service_role de forma
-- automática, así que la inserción fallaba con "permission denied for table contact_messages".
-- Solo se concede insertar: el servidor no necesita leer, editar ni borrar mensajes.
grant insert on public.contact_messages to service_role;
