import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KycDoc } from '../entities/kyc.entity';
import { User } from '../entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { StorageService } from '../storage/storage.service';

const KYC_DOCUMENT_MAX_BYTES = 2 * 1024 * 1024;
const KYC_DOCUMENT_KINDS = ['doc1', 'doc2', 'selfie'];
const KYC_DOCUMENT_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@Injectable()
export class KycService {
  constructor(
    @InjectRepository(KycDoc) private kycRepo: Repository<KycDoc>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private notificationsService: NotificationsService,
    private storageService?: StorageService,
  ) {}

  async submit(userId: string, dto: any) {
    const legalName = dto.legalName
    || dto.personal?.fullName
    || dto.personal?.name
    || [dto.personal?.firstName, dto.personal?.lastName].filter(Boolean).join(' ')
    || '';
    const kyc = this.kycRepo.create({
      userId,
      status: 'pending',
      docType: dto.docType,
      personal: JSON.stringify(dto.personal || {}),
      address: JSON.stringify(dto.address || {}),
      frontUrl: dto.frontUrl || '',
      backUrl: dto.backUrl || '',
      selfieUrl: dto.selfieUrl || '',
    });
    await this.kycRepo.save(kyc);

    await this.userRepo.update(userId, {
      kycStatus: 'pending',
      kycVerified: false,
      legalName,
      name: legalName,
    });
    return this.serializeKyc(kyc);
  }

  /**
   * Stores a KYC document outside the database payload: the reference is stored
   * in the KYC row and resolved to a short-lived signed URL when read.
   */
  async uploadDocument(userId: string, file: any, kind: string) {
    if (!file?.buffer) {
      throw new BadRequestException('File is required');
    }
    const label = KYC_DOCUMENT_KINDS.includes(kind) ? kind : 'doc';

    if (!this.storageService) {
      return { url: this.encodeDocumentDataUrl(file) };
    }

    try {
      const stored = await this.storageService.savePrivateUpload(file, {
        bucket: 'kyc-documents',
        folder: userId,
        prefix: label,
        maxBytes: KYC_DOCUMENT_MAX_BYTES,
        allowedMimeTypes: KYC_DOCUMENT_MIME_TYPES,
      });
      return { url: stored.reference };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/private file storage is not configured|kyc document storage is unavailable/i.test(message)) {
        return { url: this.encodeDocumentDataUrl(file) };
      }
      throw error;
    }
  }

  async findByUser(userId: string) {
    const kyc = await this.kycRepo.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });
    return kyc ? await this.serializeKyc(kyc) : null;
  }

  /**
   * Lists the requests without their documents. Embedding the base64 images
   * here made the response grow past several megabytes, which broke the admin
   * panel as soon as a handful of submissions existed.
   */
  async findAll() {
    const requests = await this.kycRepo.find({ order: { createdAt: 'DESC' }, relations: ['user'] });
    return requests.map((kyc) => this.serializeKycSummary(kyc));
  }

  /** Resolves the documents of a single request, on demand. */
  async findDocuments(kycId: string) {
    const kyc = await this.kycRepo.findOne({ where: { id: kycId } });
    if (!kyc) throw new NotFoundException('KYC not found');

    const [frontUrl, backUrl, selfieUrl] = await Promise.all([
      this.resolveDocumentUrl(kyc.frontUrl),
      this.resolveDocumentUrl(kyc.backUrl),
      this.resolveDocumentUrl(kyc.selfieUrl),
    ]);

    return {
      id: kyc.id,
      uploads: {
        doc1: frontUrl || '',
        doc2: backUrl || '',
        selfie: selfieUrl || '',
      },
    };
  }

  async approve(kycId: string) {
    const kyc = await this.kycRepo.findOne({ where: { id: kycId }, relations: ['user'] });
    if (!kyc) throw new NotFoundException('KYC not found');

    kyc.status = 'approved';
    await this.kycRepo.save(kyc);

    await this.userRepo.update(kyc.userId, {
      kycStatus: 'approved',
      kycVerified: true,
    });
    await this.notificationsService.create({
      userId: kyc.userId,
      type: 'success',
      title: 'KYC approved',
      message: 'Your KYC verification is complete. You can now execute trades, upgrade VIP, and request withdrawals.',
      metadata: { action: 'kyc_approved', kycStatus: 'approved', kycVerified: true },
    });
    return this.serializeKyc(kyc);
  }

  async reject(kycId: string, notes?: string) {
    const kyc = await this.kycRepo.findOne({ where: { id: kycId }, relations: ['user'] });
    if (!kyc) throw new NotFoundException('KYC not found');

    kyc.status = 'rejected';
    kyc.adminNotes = notes || '';
    await this.kycRepo.save(kyc);

    await this.userRepo.update(kyc.userId, {
      kycStatus: 'rejected',
      kycVerified: false,
    });
    await this.notificationsService.create({
      userId: kyc.userId,
      type: 'warning',
      title: 'KYC rejected',
      message: notes || 'Your KYC verification was rejected. Please review and submit again.',
      metadata: { action: 'kyc_rejected', kycStatus: 'rejected', kycVerified: false },
    });
    return this.serializeKyc(kyc);
  }

  async revoke(kycId: string) {
    const kyc = await this.kycRepo.findOne({ where: { id: kycId }, relations: ['user'] });
    if (!kyc) throw new NotFoundException('KYC not found');

    kyc.status = 'revoked';
    await this.kycRepo.save(kyc);

    await this.userRepo.update(kyc.userId, {
      kycStatus: 'not_submitted',
      kycVerified: false,
    });
    await this.notificationsService.create({
      userId: kyc.userId,
      type: 'warning',
      title: 'KYC revoked',
      message: 'Your KYC verification was revoked. Please submit verification again.',
      metadata: { action: 'kyc_revoked', kycStatus: 'not_submitted', kycVerified: false },
    });
    return this.serializeKyc(kyc);
  }

  private serializeKycSummary(kyc: KycDoc) {
    const personal = this.safeJson(kyc.personal);
    const address = this.safeJson(kyc.address);

    // The list stays light: the documents are fetched per request on demand.
    return {
      id: kyc.id,
      userId: kyc.userId,
      userName: kyc.user?.username || kyc.user?.name || personal.fullName || `${personal.firstName || ''} ${personal.lastName || ''}`.trim(),
      email: kyc.user?.email || '',
      status: kyc.status,
      docType: kyc.docType,
      personal,
      address,
      uploads: { doc1: '', doc2: '', selfie: '' },
      hasDocuments: {
        doc1: Boolean(kyc.frontUrl),
        doc2: Boolean(kyc.backUrl),
        selfie: Boolean(kyc.selfieUrl),
      },
      adminNotes: kyc.adminNotes,
      submittedAt: kyc.submittedAt,
      createdAt: kyc.createdAt,
    };
  }

  private async serializeKyc(kyc: KycDoc) {
    const personal = this.safeJson(kyc.personal);
    const address = this.safeJson(kyc.address);
    const [frontUrl, backUrl, selfieUrl] = await Promise.all([
      this.resolveDocumentUrl(kyc.frontUrl),
      this.resolveDocumentUrl(kyc.backUrl),
      this.resolveDocumentUrl(kyc.selfieUrl),
    ]);
    const uploads = {
      doc1: frontUrl || '',
      doc2: backUrl || '',
      selfie: selfieUrl || '',
    };

    return {
      id: kyc.id,
      userId: kyc.userId,
      userName: kyc.user?.username || kyc.user?.name || personal.fullName || `${personal.firstName || ''} ${personal.lastName || ''}`.trim(),
      email: kyc.user?.email || '',
      status: kyc.status,
      docType: kyc.docType,
      personal,
      address,
      uploads,
      frontUrl,
      backUrl,
      selfieUrl,
      hasDocuments: {
        doc1: Boolean(kyc.frontUrl),
        doc2: Boolean(kyc.backUrl),
        selfie: Boolean(kyc.selfieUrl),
      },
      adminNotes: kyc.adminNotes,
      submittedAt: kyc.submittedAt,
      createdAt: kyc.createdAt,
    };
  }

  private async resolveDocumentUrl(value: string) {
    if (!value?.startsWith('supabase-private://')) return value;
    return this.storageService?.resolvePrivateUpload(value) || '';
  }

  private encodeDocumentDataUrl(file: any) {
    const mimetype = String(file.mimetype || '').toLowerCase();
    if (!KYC_DOCUMENT_MIME_TYPES[mimetype]) {
      throw new BadRequestException('Unsupported file type');
    }
    if (file.size && file.size > KYC_DOCUMENT_MAX_BYTES) {
      throw new BadRequestException('File must be smaller than 2048 KB');
    }
    const buffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
    return `data:${mimetype};base64,${buffer.toString('base64')}`;
  }

  private safeJson(value: string) {
    try {
      return value ? JSON.parse(value) : {};
    } catch {
      return {};
    }
  }
}
