export interface ClienteOperativoProps {
  id: string;
  celular: string;
  nombre: string;
  ultimaDireccion: string | null;
  ultimaReferencia: string | null;
  anonimizado: boolean;
  updatedAt: Date;
}

/**
 * Perfil operativo interno de cliente por celular (RN-30, RN-33, RF-40).
 * No representa credenciales ni otorga acceso.
 */
export class ClienteOperativo {
  public readonly id: string;
  public readonly celular: string;
  public readonly nombre: string;
  public readonly ultimaDireccion: string | null;
  public readonly ultimaReferencia: string | null;
  public readonly anonimizado: boolean;
  public readonly updatedAt: Date;

  constructor(props: ClienteOperativoProps) {
    this.id = props.id;
    this.celular = props.celular;
    this.nombre = props.nombre;
    this.ultimaDireccion = props.ultimaDireccion;
    this.ultimaReferencia = props.ultimaReferencia;
    this.anonimizado = props.anonimizado;
    this.updatedAt = props.updatedAt;
  }
}
