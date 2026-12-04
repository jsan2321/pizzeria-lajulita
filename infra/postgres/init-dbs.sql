-- ==============================================================================
-- Inicialización de las 4 bases de datos independientes (1 por microservicio)
-- ==============================================================================

CREATE DATABASE db_usuarios;
CREATE DATABASE db_catalogo;
CREATE DATABASE db_pedidos;
CREATE DATABASE db_notificaciones;

-- Habilitar extensión unaccent en db_catalogo para búsquedas sin tildes
\connect db_catalogo
CREATE EXTENSION IF NOT EXISTS unaccent;
