import { LikesService } from '@/modules/quack/services/likes.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { LikeResponseDto } from './dto/like.response.dto';

@ApiTags('quacks')
@Controller('quacks/:quackId/like')
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Put()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Like a quack' })
  @ApiResponse({ status: 200, type: LikeResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 404, description: 'Quack not found' })
  async like(
    @User() user: Identity,
    @Param('quackId') quackId: string,
  ): Promise<LikeResponseDto> {
    return this.likesService.like(user.id, quackId);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unlike a quack' })
  @ApiResponse({ status: 200, type: LikeResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  async unlike(
    @User() user: Identity,
    @Param('quackId') quackId: string,
  ): Promise<LikeResponseDto> {
    return this.likesService.unlike(user.id, quackId);
  }
}
