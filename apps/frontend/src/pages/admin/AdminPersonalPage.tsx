import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, UserPlus } from 'lucide-react';
import { usersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { RolUsuario, StaffUser } from '../../types/domain';

export default function AdminPersonalPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [rol, setRol] = useState<RolUsuario>('CAJERO');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await usersApi.list();
      setUsers(res.items);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await usersApi.create({
        nombre: nombre.trim(),
        username: username.trim().toLowerCase(),
        tempPassword,
        rol,
      });
      setNombre('');
      setUsername('');
      setTempPassword('');
      setMsg('Cuenta creada con cambio obligatorio de contraseña.');
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error creando cuenta.');
    }
  };

  const resetPwd = async (id: string) => {
    const pwd = window.prompt('Nueva clave temporal (mínimo 8 caracteres):');
    if (!pwd || pwd.length < 8) return;
    try {
      await usersApi.resetPassword(id, pwd);
      setMsg('Contraseña temporal restablecida.');
      await load();
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error al restablecer.');
    }
  };

  return (
    <StaffShell title="Administración — Gestión de Personal">
      <div className="space-y-5">
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-3xl border border-[#E6DFD5] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre completo"
            className="input-warm text-xs"
          />
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Usuario"
            className="input-warm text-xs"
          />
          <input
            required
            minLength={8}
            type="password"
            value={tempPassword}
            onChange={(e) => setTempPassword(e.target.value)}
            placeholder="Clave temporal (8+)"
            className="input-warm text-xs"
          />
          <select
            value={rol}
            onChange={(e) => setRol(e.target.value as RolUsuario)}
            className="input-warm text-xs"
          >
            <option value="CAJERO">CAJERO</option>
            <option value="COCINA">COCINA</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <button
            type="submit"
            className="touch-target rounded-xl btn-julita text-xs inline-flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" /> Crear Personal
          </button>
        </form>

        {msg && (
          <div className="rounded-xl bg-[#1C1613] text-white px-4 py-2.5 text-xs font-semibold">
            {msg}
          </div>
        )}

        <div className="bg-white rounded-3xl border border-[#E6DFD5] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] border-b border-[#E6DFD5] text-[#6E6057]">
              <tr>
                <th className="p-3.5">Nombre</th>
                <th className="p-3.5">Usuario</th>
                <th className="p-3.5">Rol</th>
                <th className="p-3.5">Estado</th>
                <th className="p-3.5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3.5 font-bold">{u.nombre}</td>
                  <td className="p-3.5 font-semibold">{u.username}</td>
                  <td className="p-3.5">
                    <select
                      value={u.rol}
                      onChange={(e) =>
                        void usersApi
                          .update(u.id, { rol: e.target.value as RolUsuario })
                          .then(() => load())
                          .catch((err) =>
                            setMsg(err instanceof ApiError ? err.message : 'Error'),
                          )
                      }
                      className="input-warm py-1 text-xs w-28"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="CAJERO">CAJERO</option>
                      <option value="COCINA">COCINA</option>
                    </select>
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        void usersApi
                          .toggleStatus(u.id, !u.activo)
                          .then(() => load())
                          .catch((err) =>
                            setMsg(err instanceof ApiError ? err.message : 'Error'),
                          )
                      }
                      className={`px-3 py-1 rounded-full font-bold ${
                        u.activo
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </button>
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => void resetPwd(u.id)}
                      className="px-3 py-1.5 rounded-lg border border-[#E6DFD5] font-bold inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset clave
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StaffShell>
  );
}
