import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FormSubmission } from '../entities/form-submission.entity';
import { FormsController } from './forms.controller';
import { FormsService } from './forms.service';
import { CareersController } from './careers.controller';
import { CareersService } from './careers.service';
import { SiteContentService } from './site-content.service';
import { SiteContentController } from './site-content.controller';

@Module({
  imports: [TypeOrmModule.forFeature([FormSubmission])],
  controllers: [FormsController, CareersController, SiteContentController],
  providers: [FormsService, CareersService, SiteContentService],
})
export class FormsModule {}
