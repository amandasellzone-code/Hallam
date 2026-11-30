import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

type PublicUploadOptions = {
  folder: string;
  prefix: string;
  allowedMimeTypes: Record<string, string>;
  maxBytes?: number;
};

@Injectable()
export class StorageService {
  private readonly supabase: SupabaseClient | null;

  constructor(private configService: ConfigService) {
    const url = this.configService.get<string>('SUPABASE_URL');
    const serviceRoleKey = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    this.supabase = url && serviceRoleKey
      ? createClient(url, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  }

  async savePublicUpload(file: any, options: PublicUploadOptions) {
    if (!file?.buffer) {
      throw new BadRequestException('File is required');
    }

    if (options.maxBytes && file.size && file.size > options.maxBytes) {
      throw new BadRequestException(`File must be smaller than ${Math.round(options.maxBytes / 1024)} KB`);
    }

    const extension = options.allowedMimeTypes[file.mimetype];
    if (!extension) {
      throw new BadRequestException('Unsupported file type');
    }

    const safeFolder = options.folder.replace(/[^a-z0-9-_]/gi, '').toLowerCase();
    const safePrefix = options.prefix.replace(/[^a-z0-9-_]/gi, '').toLowerCase();
    const uploadDir = join(process.cwd(), 'uploads', safeFolder);
    await mkdir(uploadDir, { recursive: true });

    const filename = `${safePrefix}-${Date.now()}-${randomBytes(6).toString('hex')}${extension}`;
    await writeFile(join(uploadDir, filename), file.buffer);

    return {
      filename,
      relativePath: `/uploads/${safeFolder}/${filename}`,
      url: `${this.publicBaseUrl}/uploads/${safeFolder}/${filename}`,
    };
  }

  async savePrivateUpload(file: any, options: PublicUploadOptions & { bucket: string }) {
    if (!file?.buffer) {
      throw new BadRequestException('File is required');
    }
    if (!this.supabase) {
      throw new BadRequestException('Private file storage is not configured');
    }
    if (options.maxBytes && file.size && file.size > options.maxBytes) {
      throw new BadRequestException(`File must be smaller than ${Math.round(options.maxBytes / 1024)} KB`);
    }

    const extension = options.allowedMimeTypes[file.mimetype];
    if (!extension) {
      throw new BadRequestException('Unsupported file type');
    }

    const bucket = options.bucket.replace(/[^a-z0-9-_]/gi, '').toLowerCase();
    const safeFolder = options.folder.replace(/[^a-z0-9-_]/gi, '').toLowerCase();
    const safePrefix = options.prefix.replace(/[^a-z0-9-_]/gi, '').toLowerCase();
    const filename = `${safePrefix}-${Date.now()}-${randomBytes(6).toString('hex')}${extension}`;
    const objectPath = `${safeFolder}/${filename}`;

    const { error: bucketError } = await this.supabase.storage.getBucket(bucket);
    if (bucketError) {
      const { error: createError } = await this.supabase.storage.createBucket(bucket, {
        public: false,
        fileSizeLimit: options.maxBytes,
        allowedMimeTypes: Object.keys(options.allowedMimeTypes),
      });
      if (createError && !/already exists|duplicate/i.test(createError.message)) {
        throw new BadRequestException(`Unable to initialize private storage: ${createError.message}`);
      }
    }

    const { error } = await this.supabase.storage
      .from(bucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new BadRequestException(`Unable to store file: ${error.message}`);
    }

    return {
      filename,
      objectPath,
      reference: `supabase-private://${bucket}/${objectPath}`,
    };
  }

  async resolvePrivateUpload(reference: string, expiresIn = 3600) {
    if (!reference?.startsWith('supabase-private://')) return reference;
    if (!this.supabase) return '';

    const location = reference.slice('supabase-private://'.length);
    const slashIndex = location.indexOf('/');
    if (slashIndex <= 0) return '';
    const bucket = location.slice(0, slashIndex);
    const objectPath = location.slice(slashIndex + 1);
    const { data, error } = await this.supabase.storage
      .from(bucket)
      .createSignedUrl(objectPath, expiresIn);
    if (error) return '';
    return data.signedUrl;
  }

  private get publicBaseUrl() {
    // Vérifie plusieurs noms de variables d'environnement possibles
    const configured =
      this.configService.get<string>('API_PUBLIC_URL') ||
      this.configService.get<string>('BACKEND_URL') ||
      this.configService.get<string>('RENDER_EXTERNAL_URL');
    const fallback = `http://localhost:${this.configService.get<string>('PORT') || 3001}`;
    return (configured || fallback).replace(/\/+$/, '');
  }
}
