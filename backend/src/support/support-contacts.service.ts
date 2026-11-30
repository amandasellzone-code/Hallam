import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SupportContactSettings } from '../entities/support-contact.entity';

type SupportContactsPayload = Partial<Pick<
  SupportContactSettings,
  | 'email'
  | 'emailEnabled'
  | 'emailResponse'
  | 'liveChat'
  | 'liveChatEnabled'
  | 'liveChatResponse'
  | 'phone'
  | 'phoneHours'
  | 'whatsappLabel'
  | 'whatsappEnabled'
  | 'whatsappUrl'
  | 'telegramLabel'
  | 'telegramEnabled'
  | 'telegramUrl'
  | 'faqEnabled'
>>;

const DEFAULT_ID = 'default';

@Injectable()
export class SupportContactsService {
  constructor(
    @InjectRepository(SupportContactSettings)
    private contactsRepo: Repository<SupportContactSettings>,
  ) {}

  async getContacts() {
    return this.ensureContacts();
  }

  async updateContacts(data: SupportContactsPayload) {
    const contacts = await this.ensureContacts();
    Object.assign(contacts, this.cleanPayload(data));
    return this.contactsRepo.save(contacts);
  }

  private async ensureContacts() {
    await this.ensureSchema();
    let contacts = await this.contactsRepo.findOne({ where: { id: DEFAULT_ID } });
    if (!contacts) {
      contacts = this.contactsRepo.create({ id: DEFAULT_ID });
      await this.contactsRepo.save(contacts);
    }
    return contacts;
  }

  private cleanPayload(data: SupportContactsPayload) {
    const allowedKeys: Array<keyof SupportContactsPayload> = [
      'email',
      'emailEnabled',
      'emailResponse',
      'liveChat',
      'liveChatEnabled',
      'liveChatResponse',
      'phone',
      'phoneHours',
      'whatsappLabel',
      'whatsappEnabled',
      'whatsappUrl',
      'telegramLabel',
      'telegramEnabled',
      'telegramUrl',
      'faqEnabled',
    ];

    return allowedKeys.reduce<SupportContactsPayload>((acc, key) => {
      const value = data[key];
      if (typeof value === 'string') {
        (acc as Record<string, unknown>)[key] = value.trim();
      } else if (typeof value === 'boolean') {
        (acc as Record<string, unknown>)[key] = value;
      }
      return acc;
    }, {});
  }

  private schemaEnsured: Promise<void> | null = null;

  private ensureSchema() {
    if (!this.schemaEnsured) {
      this.schemaEnsured = this.contactsRepo.query(`
        alter table if exists support_contacts
          add column if not exists "emailEnabled" boolean not null default false,
          add column if not exists "liveChatEnabled" boolean not null default false,
          add column if not exists "whatsappEnabled" boolean not null default false,
          add column if not exists "telegramEnabled" boolean not null default false,
          add column if not exists "faqEnabled" boolean not null default false
      `).then(() => undefined).catch((err) => {
        this.schemaEnsured = null;
        throw err;
      });
    }
    return this.schemaEnsured;
  }
}
