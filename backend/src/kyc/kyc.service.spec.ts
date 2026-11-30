import { KycService } from './kyc.service';

const buildService = (overrides: Record<string, any> = {}) => {
  const kycRepo = {
    create: jest.fn((payload: any) => ({ ...payload })),
    save: jest.fn(async (doc: any) => doc),
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn().mockResolvedValue(null),
  };
  const userRepo = { update: jest.fn().mockResolvedValue(undefined) };
  const notificationsService = { create: jest.fn().mockResolvedValue(undefined) };
  const storageService = {
    savePrivateUpload: jest.fn(async () => ({ reference: 'supabase-private://kyc-documents/user-1/doc1.jpg' })),
    resolvePrivateUpload: jest.fn(async () => 'https://signed.example/kyc/doc1.jpg'),
  };

  const service = new KycService(
    kycRepo as any,
    userRepo as any,
    notificationsService as any,
    (overrides.storageService === null ? undefined : (overrides.storageService ?? storageService)) as any,
  );

  return { service, kycRepo, userRepo, notificationsService, storageService };
};

describe('KycService document storage', () => {
  it('stores an uploaded document as a private reference', async () => {
    const { service, storageService } = buildService();
    const file = { buffer: Buffer.from('image-bytes'), mimetype: 'image/jpeg', size: 11 };

    const result = await service.uploadDocument('user-1', file, 'doc1');

    expect(result.url).toBe('supabase-private://kyc-documents/user-1/doc1.jpg');
    expect(storageService.savePrivateUpload).toHaveBeenCalledWith(file, expect.objectContaining({
      bucket: 'kyc-documents',
      folder: 'user-1',
      prefix: 'doc1',
    }));
  });

  it('falls back to a data URL when private storage is not configured', async () => {
    const { service, storageService } = buildService();
    storageService.savePrivateUpload.mockRejectedValueOnce(new Error('Private file storage is not configured'));

    const result = await service.uploadDocument('user-1', { buffer: Buffer.from('bytes'), mimetype: 'image/jpeg', size: 5 }, 'doc1');

    expect(result.url).toMatch(/^data:image\/jpeg;base64,/);
  });

  it('rejects an unsupported document type', async () => {
    const { service } = buildService({ storageService: null });

    await expect(
      service.uploadDocument('user-1', { buffer: Buffer.from('bytes'), mimetype: 'application/pdf', size: 5 }, 'doc1'),
    ).rejects.toThrow('Unsupported file type');
  });

  it('resolves private references to signed URLs when reading a request', async () => {
    const { service, kycRepo, storageService } = buildService();
    kycRepo.findOne.mockResolvedValue({
      id: 'kyc-1',
      userId: 'user-1',
      status: 'pending',
      docType: 'passport',
      personal: JSON.stringify({ firstName: 'Ada', lastName: 'Lovelace' }),
      address: JSON.stringify({ country: 'Guyane' }),
      frontUrl: 'supabase-private://kyc-documents/user-1/doc1.jpg',
      backUrl: 'supabase-private://kyc-documents/user-1/doc2.jpg',
      selfieUrl: 'supabase-private://kyc-documents/user-1/selfie.jpg',
      adminNotes: '',
      submittedAt: new Date(),
      createdAt: new Date(),
      user: { email: 'user@example.com', username: 'ada', name: 'Ada' },
    });

    const result = await service.findByUser('user-1');

    expect(result.uploads.doc1).toBe('https://signed.example/kyc/doc1.jpg');
    expect(result.uploads.selfie).toBe('https://signed.example/kyc/doc1.jpg');
    expect(storageService.resolvePrivateUpload).toHaveBeenCalledTimes(3);
  });

  it('keeps plain data URLs untouched when reading a request', async () => {
    const { service, kycRepo } = buildService();
    const dataUrl = 'data:image/jpeg;base64,AAAA';
    kycRepo.findOne.mockResolvedValue({
      id: 'kyc-1',
      userId: 'user-1',
      status: 'pending',
      docType: 'passport',
      personal: '{}',
      address: '{}',
      frontUrl: dataUrl,
      backUrl: '',
      selfieUrl: '',
      adminNotes: '',
      submittedAt: new Date(),
      createdAt: new Date(),
      user: { email: 'user@example.com' },
    });

    const result = await service.findByUser('user-1');

    expect(result.uploads.doc1).toBe(dataUrl);
  });
});

describe('KycService list payload', () => {
  const buildRow = (id: string, frontUrl: string) => ({
    id,
    userId: 'user-1',
    status: 'pending',
    docType: 'passport',
    personal: JSON.stringify({ firstName: 'Ada', lastName: 'Lovelace' }),
    address: JSON.stringify({ country: 'Guyane' }),
    frontUrl,
    backUrl: 'data:image/jpeg;base64,BBBB',
    selfieUrl: 'data:image/jpeg;base64,CCCC',
    adminNotes: '',
    submittedAt: new Date(),
    createdAt: new Date(),
    user: { email: 'user@example.com', username: 'ada' },
  });

  it('omits the document payloads from the list', async () => {
    const { service, kycRepo, storageService } = buildService();
    kycRepo.find.mockResolvedValue([buildRow('kyc-1', 'data:image/jpeg;base64,AAAA')]);

    const result = await service.findAll();

    expect(result[0].uploads).toEqual({ doc1: '', doc2: '', selfie: '' });
    expect(JSON.stringify(result).length).toBeLessThan(2000);
    expect(storageService.resolvePrivateUpload).not.toHaveBeenCalled();
  });

  it('still reports which documents exist', async () => {
    const { service, kycRepo } = buildService();
    kycRepo.find.mockResolvedValue([buildRow('kyc-1', 'data:image/jpeg;base64,AAAA')]);

    const result = await service.findAll();
    expect(result[0].hasDocuments).toEqual({ doc1: true, doc2: true, selfie: true });
  });

  it('returns the documents of a single request on demand', async () => {
    const { service, kycRepo } = buildService();
    kycRepo.findOne.mockResolvedValue(buildRow('kyc-1', 'supabase-private://kyc-documents/user-1/doc1.jpg'));

    const result = await service.findDocuments('kyc-1');

    expect(result.uploads.doc1).toBe('https://signed.example/kyc/doc1.jpg');
  });
});
