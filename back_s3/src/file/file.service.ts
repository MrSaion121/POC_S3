import { Injectable, InternalServerErrorException } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import { UploadedFileDto } from './dto/uploaded-file.dto';

@Injectable()
export class FileService {
  private s3: S3Client;
  private bucket: string;

  constructor() {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        sessionToken: process.env.AWS_SESSION_TOKEN!,
      },
    });
    this.bucket = process.env.AWS_S3_BUCKET!;
  }

  private async putFile(
    file: Express.Multer.File,
    folder: string,
  ): Promise<UploadedFileDto> {
    const key = `${folder}/${uuidv4()}-${file.originalname}`;

    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });
      const url = await getSignedUrl(this.s3, command, { expiresIn: 3600 });
      return { key, url };

    } catch (error) {
      console.error('Error uploading file to S3:', error);
      throw new InternalServerErrorException('Error uploading file to S3');
    }
  }

  async uploadSingle(
    file: Express.Multer.File,
    folder: string = 'uploads',
  ): Promise<UploadedFileDto> {
    return this.putFile(file, folder);
  }

  async uploadMultiple(
    files: Express.Multer.File[],
    folder: string = 'uploads',
  ) {
    try {
      return await Promise.all(files.map((file) => this.putFile(file, folder)));
    } catch (error) {
      console.error('Error uploading multiple files to S3:', error);
      throw new InternalServerErrorException(
        'Error uploading multiple files to S3',
      );
    }
  }

  async getFileUrl(key: string) {
    const isPublic = key.startsWith('profiles/');

    if (isPublic) {
      return {
        url: `https://${this.bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
      };
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    const url = await getSignedUrl(this.s3, command, { expiresIn: 3600 }); // URL valid for 1 hour
    return { url };
  }
}
