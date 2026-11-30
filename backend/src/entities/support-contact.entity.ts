import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('support_contacts')
export class SupportContactSettings {
  @PrimaryColumn({ default: 'default' })
  id: string;

  @Column({ default: 'support@hallam.services' })
  email: string;

  @Column({ default: false })
  emailEnabled: boolean;

  @Column({ default: '1-24 hours' })
  emailResponse: string;

  @Column({ default: 'Open live chat' })
  liveChat: string;

  @Column({ default: false })
  liveChatEnabled: boolean;

  @Column({ default: 'Avg. 15 min' })
  liveChatResponse: string;

  @Column({ default: '' })
  phone: string;

  @Column({ default: '' })
  phoneHours: string;

  @Column({ default: 'WhatsApp Support' })
  whatsappLabel: string;

  @Column({ default: false })
  whatsappEnabled: boolean;

  @Column({ default: '' })
  whatsappUrl: string;

  @Column({ default: 'Telegram Support' })
  telegramLabel: string;

  @Column({ default: false })
  telegramEnabled: boolean;

  @Column({ default: '' })
  telegramUrl: string;

  @Column({ default: false })
  faqEnabled: boolean;

  @UpdateDateColumn()
  updatedAt: Date;
}
