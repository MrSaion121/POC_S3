import { 
    Controller,
    Get,
    Post,
    Query,
    UploadedFile,
    UploadedFiles,
    UseInterceptors
} from '@nestjs/common';

import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { FileService } from './file.service';
import { UploadedFileDto } from './dto/uploaded-file.dto';



@Controller('files')
export class FileController {
    constructor(private readonly fileService: FileService) {}

    @Post('upload')
    @UseInterceptors(FileInterceptor('file'))
    async uploadFile(@UploadedFile() file: Express.Multer.File, @Query('type') type?: string): Promise<UploadedFileDto> {
        return this.fileService.uploadSingle(file, type);
    }

    @Post('uploads')
    @UseInterceptors(FilesInterceptor('files'))
    async uploadFiles(@UploadedFiles() files: Express.Multer.File[], @Query('type') type?: string): Promise<UploadedFileDto[]> {
        return this.fileService.uploadMultiple(files, type);
    }

    @Get('url')
    async getFileUrl(@Query('key') key: string) {
        return await this.fileService.getFileUrl(key);
    }
}
