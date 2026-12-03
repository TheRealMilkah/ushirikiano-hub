import { IsBase64, IsEnum, IsIn, IsString, MaxLength } from 'class-validator';
import { VerificationDocumentType } from '@prisma/client';

export class UploadVerificationDocumentDto {
  @IsEnum(VerificationDocumentType)
  documentType: VerificationDocumentType;

  @IsString()
  @MaxLength(255)
  fileName: string;

  @IsIn(['application/pdf', 'image/jpeg', 'image/png'])
  mimeType: string;

  @IsBase64()
  fileData: string;
}
