import { Hogar, MiembroHogar, RolMiembro } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import { prisma } from '../lib/prisma';
import {
  ejecutarConContextoSeguridad,
  type AuthUserPrincipal,
} from '../lib/requestContext';
import { AppError } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUserPrincipal;
      hogarId?: string;
      hogar?: Hogar;
      miembro?: MiembroHogar | null;
    }
  }
}

let cachedJwksUrl: string | null = null;
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function obtenerJwksRemoto(supabaseUrl: string) {
  const jwksUrl = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`;
  if (cachedJwks && cachedJwksUrl === jwksUrl) {
    return cachedJwks;
  }
  cachedJwksUrl = jwksUrl;
  cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
  return cachedJwks;
}

function esModoInvitadoPermitido(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  return process.env.ALLOW_GUEST_AUTH === 'true';
}

async function verificarJwtSupabase(token: string): Promise<AuthUserPrincipal> {
  const jwtSecret = process.env.SUPABASE_JWT_SECRET?.trim();
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  let payload: JWTPayload | null = null;

  // 1. Verificación criptográfica local con SUPABASE_JWT_SECRET (HS256)
  if (jwtSecret) {
    try {
      const secretBytes = new TextEncoder().encode(jwtSecret);
      const { payload: verificado } = await jwtVerify(token, secretBytes, {
        algorithms: ['HS256'],
      });
      payload = verificado;
    } catch {
      throw new AppError(401, 'Token de sesión inválido o expirado.');
    }
  } else if (supabaseUrl) {
    // 2. Verificación con JWKS público de Supabase (ES256 / RS256) o endpoint /auth/v1/user
    try {
      const jwks = obtenerJwksRemoto(supabaseUrl);
      const { payload: verificado } = await jwtVerify(token, jwks);
      payload = verificado;
    } catch {
      if (!supabaseKey) {
        throw new AppError(
          401,
          'No se pudo validar el token de sesión con Supabase.',
        );
      }
      const res = await fetch(
        `${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            apikey: supabaseKey,
          },
        },
      );
      if (!res.ok) {
        throw new AppError(401, 'Token de sesión inválido o expirado.');
      }
      const userData = (await res.json()) as {
        id?: string;
        email?: string;
        role?: string;
      };
      if (!userData?.id) {
        throw new AppError(401, 'Token de sesión sin identidad de usuario.');
      }
      return {
        id: userData.id,
        email: userData.email ?? null,
        role: userData.role ?? 'authenticated',
        isGuest: false,
      };
    }
  } else {
    throw new AppError(
      401,
      'Autenticación JWT no configurada en el servidor.',
    );
  }

  if (!payload?.sub || typeof payload.sub !== 'string') {
    throw new AppError(401, 'El token JWT no contiene un identificador válido.');
  }

  return {
    id: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    role: typeof payload.role === 'string' ? payload.role : 'authenticated',
    isGuest: false,
  };
}

/**
 * Middleware obligatorio de autenticación:
 * Valida criptográficamente el JWT Bearer de Supabase.
 * En producción jamás acepta peticiones anónimas; en desarrollo local solo
 * permite modo invitado si ALLOW_GUEST_AUTH="true" y no se envió un token inválido.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.trim().length > 0) {
      const partes = authHeader.trim().split(/\s+/);
      if (partes.length !== 2 || partes[0].toLowerCase() !== 'bearer') {
        throw new AppError(
          401,
          'Formato de encabezado Authorization inválido. Use Bearer <token>.',
        );
      }
      req.authUser = await verificarJwtSupabase(partes[1]);
      next();
      return;
    }

    if (esModoInvitadoPermitido()) {
      req.authUser = {
        id: 'local-dev-guest',
        email: null,
        role: 'guest',
        isGuest: true,
      };
      next();
      return;
    }

    throw new AppError(
      401,
      'No autorizado. Inicia sesión para acceder a tu hogar.',
    );
  } catch (err) {
    next(err);
  }
}

function extraerHogarIdSolicitado(req: Request): string | null {
  const candidatos = [
    req.headers['x-hogar-id'],
    req.params?.hogarId,
    req.query?.hogarId,
    req.body && typeof req.body === 'object' ? req.body.hogarId : undefined,
  ];

  for (const c of candidatos) {
    if (typeof c === 'string' && c.trim().length > 0) {
      return c.trim();
    }
  }
  return null;
}

async function validarPertenenciaMiembroIds(
  req: Request,
  hogarIdVerificado: string,
): Promise<void> {
  const idsRevisar = new Set<string>();
  const headerMiembro = req.headers['x-miembro-id'];
  if (typeof headerMiembro === 'string' && headerMiembro.trim()) {
    idsRevisar.add(headerMiembro.trim());
  }

  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    for (const campo of ['miembroId', 'reportadoPorId', 'pagadoPorId']) {
      const val = req.body[campo];
      if (typeof val === 'string' && val.trim().length > 0) {
        idsRevisar.add(val.trim());
      }
    }
  }

  if (idsRevisar.size === 0) return;

  const lista = Array.from(idsRevisar);
  const encontrados = await prisma.miembroHogar.count({
    where: {
      id: { in: lista },
      hogarId: hogarIdVerificado,
    },
  });

  if (encontrados !== lista.length) {
    throw new AppError(
      403,
      'Acceso denegado: el miembro familiar indicado no pertenece a tu hogar.',
    );
  }
}

/**
 * Middleware obligatorio de aislamiento multi-hogar (tenant isolation):
 * Verifica en base de datos que el usuario autenticado realmente pertenece al
 * hogar solicitado y sobreescribe cualquier hogarId enviado por el cliente.
 */
export async function requireHogarAccess(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authUser = req.authUser;
    if (!authUser) {
      throw new AppError(401, 'Sesión requerida.');
    }

    const hogarIdSolicitado = extraerHogarIdSolicitado(req);
    let hogarVerificado: Hogar | null = null;
    let miembroVerificado: MiembroHogar | null = null;

    if (!authUser.isGuest) {
      // 1. Buscar membresía real en base de datos por authUserId
      const membresiaPorId = await prisma.miembroHogar.findFirst({
        where: {
          authUserId: authUser.id,
          ...(hogarIdSolicitado ? { hogarId: hogarIdSolicitado } : {}),
        },
        include: { hogar: true },
        orderBy: { createdAt: 'asc' },
      });

      if (membresiaPorId) {
        hogarVerificado = membresiaPorId.hogar;
        miembroVerificado = membresiaPorId;
      } else if (authUser.email) {
        // 2. Vincular si ya fue invitado con su correo verificado
        const membresiaPorEmail = await prisma.miembroHogar.findFirst({
          where: {
            email: authUser.email.toLowerCase(),
            authUserId: null,
            ...(hogarIdSolicitado ? { hogarId: hogarIdSolicitado } : {}),
          },
          include: { hogar: true },
        });

        if (membresiaPorEmail) {
          miembroVerificado = await prisma.miembroHogar.update({
            where: { id: membresiaPorEmail.id },
            data: { authUserId: authUser.id },
          });
          hogarVerificado = membresiaPorEmail.hogar;
        }
      }

      // Si el cliente pidió explícitamente un hogarId al que NO pertenece -> 403
      if (!hogarVerificado && hogarIdSolicitado) {
        throw new AppError(
          403,
          'Acceso denegado: no perteneces al hogar solicitado.',
        );
      }

      // 3. Primer ingreso de un usuario autenticado nuevo -> crear su hogar aislado
      if (!hogarVerificado) {
        const nombreBase = authUser.email
          ? authUser.email.split('@')[0]
          : 'Principal';
        const creado = await prisma.$transaction(async (tx) => {
          const nuevoHogar = await tx.hogar.create({
            data: {
              nombre: `Hogar de ${nombreBase}`,
              cantidadPersonasBase: 1,
              activarAseo: true,
              activarMascotas: false,
              monedaPrincipal: 'USD',
              tasaCambioReferencia: 1,
            },
          });
          const nuevoMiembro = await tx.miembroHogar.create({
            data: {
              hogarId: nuevoHogar.id,
              authUserId: authUser.id,
              email: authUser.email,
              nombre: nombreBase,
              avatarEmoji: '👑',
              rol: RolMiembro.PRINCIPAL,
            },
          });
          return { nuevoHogar, nuevoMiembro };
        });
        hogarVerificado = creado.nuevoHogar;
        miembroVerificado = creado.nuevoMiembro;
      }
    } else {
      // Modo invitado local (solo desarrollo con ALLOW_GUEST_AUTH=true)
      const hogarLocal = await prisma.hogar.findFirst({
        orderBy: { createdAt: 'asc' },
      });

      if (!hogarLocal) {
        hogarVerificado = await prisma.hogar.create({
          data: {
            nombre: 'Mi Hogar',
            cantidadPersonasBase: 1,
            activarAseo: true,
            activarMascotas: false,
            monedaPrincipal: 'USD',
            tasaCambioReferencia: 1,
          },
        });
      } else {
        hogarVerificado = hogarLocal;
      }

      if (hogarIdSolicitado && hogarIdSolicitado !== hogarVerificado.id) {
        throw new AppError(
          403,
          'Acceso denegado: no perteneces al hogar solicitado.',
        );
      }

      const headerMiembro = req.headers['x-miembro-id'];
      if (typeof headerMiembro === 'string' && headerMiembro.trim()) {
        miembroVerificado = await prisma.miembroHogar.findFirst({
          where: { id: headerMiembro.trim(), hogarId: hogarVerificado.id },
        });
      }
    }

    await validarPertenenciaMiembroIds(req, hogarVerificado.id);

    // Nunca confiar en un hogarId enviado en body: forzar el hogarId verificado
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      if ('hogarId' in req.body) {
        req.body.hogarId = hogarVerificado.id;
      }
    }

    req.hogar = hogarVerificado;
    req.hogarId = hogarVerificado.id;
    req.miembro = miembroVerificado;

    ejecutarConContextoSeguridad(
      {
        authUser,
        hogar: hogarVerificado,
        miembro: miembroVerificado,
      },
      () => next(),
    );
  } catch (err) {
    next(err);
  }
}
