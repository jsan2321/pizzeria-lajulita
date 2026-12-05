import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { usersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { RolUsuario, StaffUser } from '../../types/domain';
import { normalizeSearchText } from '../../utils/format';

export default function AdminPersonalPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal Crear
  const [createOpen, setCreateOpen] = useState(false);
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rol, setRol] = useState<RolUsuario>('CAJERO');

  // Modal Editar
  const [editUser, setEditUser] = useState<StaffUser | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editRol, setEditRol] = useState<RolUsuario>('CAJERO');

  // Modal Reset Password
  const [resetUser, setResetUser] = useState<StaffUser | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await usersApi.list();
      setUsers(res.items);
    } catch {
      toast('Error cargando listado de personal', 'error');
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    const q = normalizeSearchText(search);
    return users.filter((u) => {
      if (rolFilter !== 'ALL' && u.rol !== rolFilter) return false;
      if (statusFilter === 'ACTIVE' && !u.activo) return false;
      if (statusFilter === 'INACTIVE' && u.activo) return false;
      if (!q) return true;
      return (
        normalizeSearchText(u.nombre).includes(q) ||
        normalizeSearchText(u.username).includes(q)
      );
    });
  }, [users, search, rolFilter, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setCreateOpen(false);
      toast('Cuenta creada con cambio obligatorio de contraseña', 'success');
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error creando cuenta.', 'error');
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    try {
      await usersApi.update(editUser.id, {
        nombre: editNombre.trim(),
        rol: editRol,
      });
      setEditUser(null);
      toast('Datos de personal actualizados', 'success');
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error actualizando cuenta.', 'error');
    }
  };

  const handleResetPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser || resetPwdValue.length < 8) return;
    try {
      await usersApi.resetPassword(resetUser.id, resetPwdValue);
      setResetUser(null);
      setResetPwdValue('');
      toast(`Clave temporal restablecida para ${resetUser.username}`, 'success');
      await load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error restableciendo clave.', 'error');
    }
  };

  return (
    <StaffShell
      title="Administración — Gestión de Personal"
      headerRight={
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="touch-target px-3.5 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" /> Nuevo Personal
        </button>
      }
    >
      <div className="space-y-4">
        {/* FILTROS */}
        <div className="surface-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o usuario..."
              className="input-warm pl-10 text-xs"
            />
          </div>
          <select
            value={rolFilter}
            onChange={(e) => setRolFilter(e.target.value)}
            className="input-warm text-xs"
          >
            <option value="ALL">Todos los roles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="CAJERO">CAJERO</option>
            <option value="COCINA">COCINA</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-warm text-xs"
          >
            <option value="ALL">Todos los estados</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </select>
        </div>

        {/* TARJETAS MÓVIL */}
        <div className="md:hidden space-y-3">
          {filteredUsers.map((u) => (
            <div key={u.id} className="surface-card p-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display font-extrabold text-sm text-[#1C1613]">
                    {u.nombre}
                  </p>
                  <p className="text-[#6E6057] font-semibold">@{u.username}</p>
                  {u.mustChangePassword && (
                    <span className="inline-block mt-1 text-[10px] font-bold text-[#B45309]">
                      Pendiente cambio de clave
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="badge-status bg-[#FAF7F2] border border-[var(--julita-border)]">
                    {u.rol}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void usersApi
                        .toggleStatus(u.id, !u.activo)
                        .then(() => {
                          toast(
                            `${u.username}: ${!u.activo ? 'Activado' : 'Desactivado'}`,
                            'info',
                          );
                          void load();
                        })
                        .catch((err) =>
                          toast(err instanceof ApiError ? err.message : 'Error', 'error'),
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
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditUser(u);
                    setEditNombre(u.nombre);
                    setEditRol(u.rol);
                  }}
                  className="flex-1 touch-target rounded-xl bg-white border border-[var(--julita-border)] font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetUser(u);
                    setResetPwdValue('');
                  }}
                  className="flex-1 touch-target rounded-xl bg-white border border-[var(--julita-border)] font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" /> Reset clave
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* TABLA DESKTOP */}
        <div className="hidden md:block surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[var(--julita-border)] text-[#6E6057]">
                <tr>
                  <th className="p-3.5">Nombre</th>
                  <th className="p-3.5">Usuario</th>
                  <th className="p-3.5">Rol</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--julita-border)]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="p-3.5">
                      <p className="font-bold text-[#1C1613]">{u.nombre}</p>
                      {u.mustChangePassword && (
                        <span className="text-[10px] font-bold text-[#B45309]">
                          Pendiente cambio de clave
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-semibold text-[#6E6057]">{u.username}</td>
                    <td className="p-3.5">
                      <span className="badge-status bg-[#FAF7F2] border border-[var(--julita-border)]">
                        {u.rol}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void usersApi
                            .toggleStatus(u.id, !u.activo)
                            .then(() => {
                              toast(`${u.username}: ${!u.activo ? 'Activado' : 'Desactivado'}`, 'info');
                              void load();
                            })
                            .catch((err) =>
                              toast(err instanceof ApiError ? err.message : 'Error', 'error'),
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
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditUser(u);
                            setEditNombre(u.nombre);
                            setEditRol(u.rol);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[var(--julita-border)] font-bold inline-flex items-center gap-1 hover:bg-[#FAF7F2]"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetUser(u);
                            setResetPwdValue('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[var(--julita-border)] font-bold inline-flex items-center gap-1 hover:bg-[#FAF7F2]"
                        >
                          <KeyRound className="w-3.5 h-3.5" /> Reset clave
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL CREAR PERSONAL */}
      {createOpen && (
        <div className="sheet-backdrop" onClick={() => setCreateOpen(false)}>
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--julita-border)] pb-3">
              <h3 className="font-display font-extrabold text-lg">
                Crear Cuenta Nominal
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre completo *</label>
                <input
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Usuario *</label>
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej: jgomez"
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">
                  Clave temporal (mín. 8 caracteres) *
                </label>
                <div className="relative">
                  <input
                    required
                    minLength={8}
                    type={showPwd ? 'text' : 'password'}
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    className="input-warm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E6057]"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="font-bold block mb-1">Rol asignado</label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as RolUsuario)}
                  className="input-warm"
                >
                  <option value="CAJERO">CAJERO</option>
                  <option value="COCINA">COCINA</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold">
                Crear Cuenta
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDITAR PERSONAL */}
      {editUser && (
        <div className="sheet-backdrop" onClick={() => setEditUser(null)}>
          <form
            onSubmit={handleUpdate}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 space-y-4"
          >
            <h3 className="font-display font-extrabold text-lg">
              Editar Personal — {editUser.username}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre completo</label>
                <input
                  required
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="input-warm"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Rol</label>
                <select
                  value={editRol}
                  onChange={(e) => setEditRol(e.target.value as RolUsuario)}
                  className="input-warm"
                >
                  <option value="CAJERO">CAJERO</option>
                  <option value="COCINA">COCINA</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold">
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL RESET CONTRASEÑA */}
      {resetUser && (
        <div className="sheet-backdrop" onClick={() => setResetUser(null)}>
          <form
            onSubmit={handleResetPwd}
            onClick={(e) => e.stopPropagation()}
            className="sheet-panel p-6 space-y-4"
          >
            <h3 className="font-display font-extrabold text-lg">
              Restablecer Clave — {resetUser.username}
            </h3>
            <p className="text-xs text-[#6E6057]">
              El colaborador deberá cambiar esta clave temporal en su próximo inicio de sesión.
            </p>
            <input
              required
              minLength={8}
              type="password"
              value={resetPwdValue}
              onChange={(e) => setResetPwdValue(e.target.value)}
              placeholder="Nueva clave temporal (mín. 8 caracteres)"
              className="input-warm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button type="submit" className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold">
                Restablecer Clave
              </button>
            </div>
          </form>
        </div>
      )}
    </StaffShell>
  );
}
