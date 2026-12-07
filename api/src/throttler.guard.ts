import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Detras de CloudFront todas las peticiones llegan desde las IP del propio CloudFront,
 * asi que el limite se cuenta por la direccion real del visitante, que CloudFront
 * envia en "CloudFront-Viewer-Address" (ip:puerto).
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    const viewer = req.headers?.['cloudfront-viewer-address'];
    if (typeof viewer === 'string' && viewer) {
      return viewer.replace(/:\d+$/, '');
    }
    return req.ip;
  }
}
