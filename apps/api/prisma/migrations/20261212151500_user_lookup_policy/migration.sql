-- Dental AI — Migración 0003: permite la búsqueda acotada de usuarios por email.
-- Revisada a mano.
--
-- dentalia_find_user_id_by_email() es SECURITY DEFINER y se ejecuta con el rol propietario
-- (el que aplica las migraciones). Como "User" tiene FORCE ROW LEVEL SECURITY, ese rol
-- también necesita una política de lectura. La API nunca se conecta con el rol propietario:
-- dentalia_app solo obtiene el id que devuelve la función, y solo con una clínica activa.
CREATE POLICY user_select_owner_lookup ON "User" FOR SELECT TO CURRENT_USER
  USING (true);
