import { Prisma } from '@prisma/client';
import { NextFunction, Request, RequestHandler, Response } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const esProduccion = process.env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      // En producción jamás exponer detalles internos en errores 5xx
      ...(!esProduccion && err.details !== undefined
        ? { details: err.details }
        : {}),
    });
    return;
  }

  // Errores de Prisma: mensajes genéricos seguros, sin exponer err.meta ni nombres de tablas/columnas
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        error: 'Ya existe un registro con los mismos datos.',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: 'El registro solicitado no existe.',
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({
        error: 'Referencia inválida a un registro relacionado.',
      });
      return;
    }
  }

  if (
    err instanceof Prisma.PrismaClientValidationError ||
    err instanceof Prisma.PrismaClientInitializationError
  ) {
    if (!esProduccion) {
      console.error('Error de validación/conexión Prisma:', err.message);
    }
    res.status(400).json({
      error: 'No se pudo procesar la operación solicitada.',
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'El cuerpo de la solicitud no es un JSON válido.',
    });
    return;
  }

  // Payload demasiado grande (express.json limit)
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.too.large'
  ) {
    res.status(413).json({
      error: 'El tamaño de la solicitud excede el límite permitido.',
    });
    return;
  }

  // Registrar internamente sin devolver stack traces al cliente
  if (esProduccion) {
    console.error(
      'Error interno del servidor:',
      err instanceof Error ? err.message : 'Error desconocido',
    );
  } else {
    console.error('Error no controlado:', err);
  }

  res.status(500).json({
    error: 'Error interno del servidor.',
  });
}
