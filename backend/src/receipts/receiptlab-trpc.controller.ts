import { All, Body, Controller, Headers, Param, Query } from '@nestjs/common';
import { ReceiptsService } from './receipts.service';

type TrpcEnvelope = Record<string, any> | undefined;

@Controller('api/trpc')
export class ReceiptLabTrpcController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @All(':procedure')
  async handleProcedure(
    @Param('procedure') procedure: string,
    @Body() body: TrpcEnvelope,
    @Query('input') inputQuery: string | undefined,
    @Query('batch') batch: string | undefined,
    @Headers('authorization') authorization: string | undefined,
  ) {
    const procedures = procedure.split(',').map((item) => item.trim()).filter(Boolean);
    const batched = batch === '1' || procedures.length > 1 || this.isBatchBody(body);
    try {
      const inputs = this.extractInputs(body, inputQuery, procedures.length);
      const token = this.getToken(authorization);
      const user = await this.receiptsService.findReceiptLabUserByToken(token);
      const results = await Promise.all(procedures.map((name, index) => (
        this.dispatch(name, inputs[index] ?? {}, user)
      )));
      return this.formatResults(results, batched);
    } catch (error) {
      return this.formatError(error, batched);
    }
  }

  private async dispatch(procedure: string, input: any, user: any | null) {
    switch (procedure) {
      case 'auth.me': {
        if (!user) return null;
        const license = await this.receiptsService.findReceiptLabLicense(user.id);
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          subscriptionStatus: license ? 'active' : 'inactive',
          licenseExpiresAt: license?.expiresAt ?? null,
        };
      }
      case 'auth.logout':
        return { success: true };
      case 'license.validate':
        return this.receiptsService.validateLicense(input?.key);
      case 'license.activate': {
        if (!user) throw new Error('Sign in before activating a license');
        const license = await this.receiptsService.activateReceiptLabLicense(input?.key, user.id);
        return { success: true, expiresAt: license.expiresAt };
      }
      case 'license.myLicense': {
        if (!user) return null;
        const license = await this.receiptsService.findReceiptLabLicense(user.id);
        return license ? {
          id: license.id,
          key: license.key,
          status: license.status,
          expiresAt: license.expiresAt,
          usedBy: license.usedBy,
          usedAt: license.usedAt,
          createdAt: license.createdAt,
        } : null;
      }
      case 'payment.methods':
      case 'payment.myPayments':
        return [];
      case 'receipt.list':
        return [];
      case 'receipt.create':
        return { success: true };
      default:
        throw new Error(`Unsupported ReceiptLab procedure: ${procedure}`);
    }
  }

  private extractInputs(body: TrpcEnvelope, inputQuery: string | undefined, count: number) {
    const inputs: any[] = [];
    if (body && typeof body === 'object') {
      for (let index = 0; index < count; index += 1) {
        const item = body[String(index)];
        inputs[index] = item?.json ?? item ?? {};
      }
      if (body.json !== undefined) inputs[0] = body.json;
      if (!Object.prototype.hasOwnProperty.call(body, '0') && body.json === undefined) inputs[0] = body;
      return inputs;
    }
    if (!inputQuery) return Array.from({ length: count }, () => ({}));
    try {
      const parsed = JSON.parse(inputQuery);
      for (let index = 0; index < count; index += 1) {
        const item = parsed?.[String(index)];
        inputs[index] = item?.json ?? item ?? {};
      }
      if (parsed?.json !== undefined) inputs[0] = parsed.json;
      if (!parsed?.['0'] && parsed?.json === undefined) inputs[0] = parsed;
      return inputs;
    } catch {
      return Array.from({ length: count }, () => ({}));
    }
  }

  private isBatchBody(body: TrpcEnvelope) {
    return !!body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, '0');
  }

  private getToken(authorization: string | undefined) {
    return String(authorization || '').replace(/^Bearer\s+/i, '').trim();
  }

  private formatResults(data: any[], batched: boolean) {
    const payloads = data.map((item) => ({ result: { data: { json: item } } }));
    return batched ? payloads : payloads[0];
  }

  private formatError(error: any, batched: boolean) {
    const message = error instanceof Error ? error.message : 'ReceiptLab request failed';
    const payload = { error: { message, code: -32000, data: { code: 'BAD_REQUEST', httpStatus: 400 } } };
    return batched ? [payload] : payload;
  }
}
