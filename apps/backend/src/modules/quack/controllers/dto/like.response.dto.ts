import { ApiProperty } from '@nestjs/swagger';

export class LikeResponseDto {
  @ApiProperty()
  likeCount!: number;

  @ApiProperty()
  likedByMe!: boolean;
}
