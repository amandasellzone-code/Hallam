import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { FormsService } from './forms.service';
import { CandidateTrainingAccessDto } from './candidate-training.dto';

@Controller('forms')
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  @Post(':formType')
  create(@Param('formType') formType: string, @Body() body: Record<string, any>) {
    return this.formsService.create(formType, body);
  }

  @Post('candidate-rater/status')
  checkCandidateStatus(@Body() body: { code: string }) {
    return this.formsService.checkCandidateStatus(body.code);
  }

  @Post('candidate-rater/training-access')
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  candidateTrainingAccess(@Body() body: CandidateTrainingAccessDto) {
    return this.formsService.candidateTrainingAccess(body.code);
  }

  @Get(':formType/config')
  getPublicConfig(@Param('formType') formType: string) {
    return this.formsService.getPublicConfig(formType);
  }

  @Get('admin/pending-count')
  @Header('Cache-Control', 'no-store')
  @UseGuards(JwtAuthGuard, AdminGuard)
  pendingCount() { return this.formsService.pendingCount(); }

  @Get('admin/submissions')
  @UseGuards(JwtAuthGuard, AdminGuard)
  findAll(@Query('formType') formType?: string, @Query('status') status?: string) {
    return this.formsService.findAll({ formType, status });
  }

  @Patch('admin/submissions/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  update(@Param('id') id: string, @Body() body: { status?: string; adminNotes?: string; trainingGroupId?: string }) {
    return this.formsService.update(id, body);
  }

  @Get('admin/payslip-cars/config')
  @UseGuards(JwtAuthGuard, AdminGuard)
  getPayslipAdminConfig() {
    return this.formsService.getPayslipAdminConfig();
  }

  @Put('admin/payslip-cars/settings')
  @UseGuards(JwtAuthGuard, AdminGuard)
  updatePayslipSettings(@Body() body: Record<string, any>) {
    return this.formsService.updatePayslipSettings(body);
  }

  @Post('admin/payslip-cars/resources/:resourceType')
  @UseGuards(JwtAuthGuard, AdminGuard)
  createResource(@Param('resourceType') resourceType: string, @Body() body: Record<string, any>) {
    return this.formsService.createResource(resourceType, body);
  }

  @Patch('admin/payslip-cars/resources/:resourceType/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  updateResource(@Param('resourceType') resourceType: string, @Param('id') id: string, @Body() body: Record<string, any>) {
    return this.formsService.updateResource(resourceType, id, body);
  }

  @Delete('admin/payslip-cars/resources/:resourceType/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  deleteResource(@Param('resourceType') resourceType: string, @Param('id') id: string) {
    return this.formsService.deleteResource(resourceType, id);
  }

  @Get('admin/candidate-rater/config')
  @UseGuards(JwtAuthGuard, AdminGuard)
  getCandidateAdminConfig() {
    return this.formsService.getCandidateAdminConfig();
  }

  @Post('admin/candidate-rater/training-groups')
  @UseGuards(JwtAuthGuard, AdminGuard)
  createCandidateTrainingGroup(@Body() body: Record<string, any>) {
    return this.formsService.createCandidateTrainingGroup(body);
  }

  @Patch('admin/candidate-rater/training-groups/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  updateCandidateTrainingGroup(@Param('id') id: string, @Body() body: Record<string, any>) {
    return this.formsService.updateCandidateTrainingGroup(id, body);
  }

  @Delete('admin/candidate-rater/training-groups/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  deleteCandidateTrainingGroup(@Param('id') id: string) {
    return this.formsService.deleteCandidateTrainingGroup(id);
  }
}
