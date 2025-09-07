import { ApiProperty } from '@nestjs/swagger';

export class UploadedFileDto {
  @ApiProperty({ example: 'profiles/user123.png' })
  key: string;

  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/profiles/user123.png', required: false })
  url?: string;

  @ApiProperty({ example: 'https://bucket.s3.amazonaws.com/...signed-url...', required: false })
  signedUrl?: string;
}
